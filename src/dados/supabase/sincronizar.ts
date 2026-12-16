import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { banco, type ItemSaida } from '../banco';
import { avisarRecusa } from '../eventos';
import {
  COLUNAS, TABELAS_LOJA, desdeCursor, ehFalhaDeRede, linhaDoServidor, maiorCarimbo, mensagemRecusa,
  type ErroServidor, type Linha, type Operacao, type TabelaLoja,
} from './linhas';

const PAGINA = 1000;
const online = () => typeof navigator === 'undefined' || navigator.onLine;
const agora = () => new Date().toISOString();
const chaveCursor = (t: string) => `cursor:${t}`;

let cli: (() => Promise<SupabaseClient>) | null = null;
let lojaAtual: string | null = null;
let canal: RealtimeChannel | null = null;
let rodando = false;
let pendente: { completo: boolean } | null = null;
let temporizador: ReturnType<typeof setTimeout> | undefined;

/** Põe uma operação na fila de saída. Chamar dentro da transação que grava no aparelho (inclua banco.saida). */
export function enfileirar(op: Operacao) {
  return banco.saida.add({ op, criada_em: agora() } satisfies ItemSaida);
}

/** Agenda uma sincronização logo depois (junta pedidos próximos). */
export function agendar(completo = false, atraso = 300) {
  if (!lojaAtual) return;
  if (completo) pendente = { completo: true };
  clearTimeout(temporizador);
  temporizador = setTimeout(() => void sincronizar(), atraso);
}

class FalhaRede extends Error {}

async function executar(sb: SupabaseClient, op: Operacao): Promise<ErroServidor | null> {
  let r: { error: ErroServidor | null; status?: number };
  switch (op.tipo) {
    case 'inserir':
      r = await sb.from(op.tabela).upsert(op.linha, { onConflict: 'id', ignoreDuplicates: true });
      break;
    case 'alterar':
      // registro já excluído: nada a alterar (exclusão vence edição)
      r = await sb.from(op.tabela).update(op.campos).eq('id', op.id);
      break;
    case 'excluir':
      r = await sb.from(op.tabela).delete().eq('id', op.id);
      break;
    case 'rpc':
      r = await sb.rpc(op.nome, op.args);
      break;
  }
  return r.error ? { ...r.error, status: r.status } : null;
}

/** Envia a fila de saída em ordem. Devolve falso se parou por falta de rede. */
async function enviarSaida(sb: SupabaseClient): Promise<boolean> {
  let recusou = false;
  for (;;) {
    const item = await banco.saida.orderBy('seq').first();
    if (!item) break;
    const erro = await executar(sb, item.op).catch((e: unknown) => ({ message: String(e) }) as ErroServidor);
    if (erro && ehFalhaDeRede(erro, online())) return false;
    if (erro) {
      recusou = true;
      avisarRecusa(mensagemRecusa(erro));
    }
    await banco.saida.delete(item.seq!);
  }
  // alteração recusada: o aparelho volta a ficar igual ao servidor
  if (recusou) pendente = { completo: true };
  return true;
}

async function lerTudo(sb: SupabaseClient, tabela: TabelaLoja, desde: string | null): Promise<Linha[]> {
  const linhas: Linha[] = [];
  for (let de = 0; ; de += PAGINA) {
    let q = sb.from(tabela).select(`${COLUNAS[tabela]},atualizado_em`);
    if (desde) q = q.gte('atualizado_em', desdeCursor(desde));
    const { data, error } = await q.order('atualizado_em').order('id').range(de, de + PAGINA - 1);
    if (error) throw new FalhaRede(error.message);
    linhas.push(...(data as unknown as Linha[]));
    if (!data || data.length < PAGINA) return linhas;
  }
}

/** Traz do servidor o que mudou desde a última vez (ou tudo, na primeira vez e depois de uma recusa). */
async function puxar(sb: SupabaseClient, completo: boolean) {
  const prefs = completo ? [] : await banco.preferencias.bulkGet(TABELAS_LOJA.map(chaveCursor));
  const cursores = TABELAS_LOJA.map((_, i) => (prefs[i]?.valor as string | undefined) ?? null);
  const completoDeFato = completo || cursores.some((c) => c === null);
  const lidas = await Promise.all(TABELAS_LOJA.map((t, i) => lerTudo(sb, t, completoDeFato ? null : cursores[i]!)));

  const pExclusoes = completoDeFato ? null : ((await banco.preferencias.get('cursor:exclusoes'))?.valor as string | undefined) ?? null;
  let exclusoes: Linha[] = [];
  if (!completoDeFato && pExclusoes) {
    const { data, error } = await sb.from('exclusoes').select('tabela,registro_id,excluido_em').gte('excluido_em', desdeCursor(pExclusoes)).limit(10000);
    if (error) throw new FalhaRede(error.message);
    exclusoes = data as Linha[];
  }
  const { data: maxEx } = await sb.from('exclusoes').select('excluido_em').order('excluido_em', { ascending: false }).limit(1);
  const cursorEx = maiorCarimbo(pExclusoes, (maxEx ?? []) as Linha[], 'excluido_em') ?? agora();

  // a fila de saída precisa estar vazia: senão o servidor apagaria o que ainda não foi enviado
  if ((await banco.saida.count()) > 0) return;
  const tabelas = TABELAS_LOJA.map((t) => banco.table(t));
  await banco.transaction('rw', [...tabelas, banco.preferencias, banco.saida], async () => {
    if ((await banco.saida.count()) > 0) return;
    for (const [i, t] of TABELAS_LOJA.entries()) {
      const linhas = lidas[i]!;
      const tabela = banco.table(t);
      if (completoDeFato) await tabela.clear();
      await tabela.bulkPut(linhas.map((l) => linhaDoServidor(l)));
      const cursor = maiorCarimbo(completoDeFato ? null : cursores[i]!, linhas, 'atualizado_em') ?? agora();
      await banco.preferencias.put({ chave: chaveCursor(t), valor: cursor });
    }
    for (const e of exclusoes) {
      if ((TABELAS_LOJA as readonly string[]).includes(e.tabela as string)) await banco.table(e.tabela as string).delete(e.registro_id as string);
    }
    await banco.preferencias.put({ chave: 'cursor:exclusoes', valor: cursorEx });
  });
}

/** Perfil e loja (pequenos: sempre inteiros). */
export async function puxarPerfil(sb: SupabaseClient, usuarioId: string) {
  const { data: u, error } = await sb.from('usuarios').select(COLUNAS.usuarios).eq('id', usuarioId).maybeSingle();
  if (error) throw new FalhaRede(error.message);
  if (!u) return null;
  const perfil = u as unknown as Linha & { loja_id: string | null; papel: string; ativo: boolean };
  let loja: Linha | null = null;
  if (perfil.loja_id) {
    const r = await sb.from('lojas').select(COLUNAS.lojas).eq('id', perfil.loja_id).maybeSingle();
    if (r.error) throw new FalhaRede(r.error.message);
    loja = r.data as Linha | null;
  }
  return { usuario: perfil, loja };
}

/** Apaga do Storage os arquivos de fotos e obras excluídas (lista mantida pelo banco). */
async function limparArquivos(sb: SupabaseClient) {
  const { data } = await sb.from('arquivos_a_apagar').select('caminho').limit(100);
  const caminhos = (data ?? []).map((l) => (l as { caminho: string }).caminho);
  if (caminhos.length === 0) return;
  const { error } = await sb.storage.from('fotos').remove(caminhos);
  if (!error) await sb.from('arquivos_a_apagar').delete().in('caminho', caminhos);
}

export async function sincronizar(): Promise<void> {
  if (!cli || !lojaAtual || !online()) return;
  if (rodando) {
    pendente ??= { completo: false };
    return;
  }
  rodando = true;
  const completo = pendente?.completo ?? false;
  pendente = null;
  try {
    const sb = await cli();
    if (await enviarSaida(sb)) {
      const recusou = (pendente as { completo: boolean } | null)?.completo === true;
      pendente = null;
      await puxar(sb, completo || recusou);
      await limparArquivos(sb);
    }
  } catch (e) {
    if (!(e instanceof FalhaRede)) console.error(e);
    if (completo) pendente = { completo: true };
  } finally {
    rodando = false;
    if (pendente) agendar(pendente.completo, 1000);
  }
}

function aoMudarVisibilidade() {
  if (document.visibilityState === 'visible') agendar();
}
const aoVoltarSinal = () => agendar();
let intervalo: ReturnType<typeof setInterval> | undefined;

/** Liga a sincronização da loja: ao abrir, ao voltar o sinal, ao voltar para o app, a cada 5 min e pelo Realtime. */
export async function iniciarSincronizacao(obterCliente: () => Promise<SupabaseClient>, loja: string) {
  if (lojaAtual === loja && cli) return;
  await pararSincronizacao();
  cli = obterCliente;
  lojaAtual = loja;
  window.addEventListener('online', aoVoltarSinal);
  document.addEventListener('visibilitychange', aoMudarVisibilidade);
  intervalo = setInterval(() => agendar(), 5 * 60 * 1000);
  const sb = await obterCliente();
  canal = sb.channel(`loja-${loja}`);
  for (const t of [...TABELAS_LOJA, 'exclusoes']) {
    canal.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: `loja_id=eq.${loja}` }, () => agendar(false, 1000));
  }
  canal.subscribe();
  agendar(false, 0);
}

export async function pararSincronizacao() {
  window.removeEventListener('online', aoVoltarSinal);
  document.removeEventListener('visibilitychange', aoMudarVisibilidade);
  clearInterval(intervalo);
  clearTimeout(temporizador);
  if (canal && cli) await (await cli()).removeChannel(canal);
  canal = null;
  cli = null;
  lojaAtual = null;
}
