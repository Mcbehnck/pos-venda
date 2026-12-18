import type { SupabaseClient } from '@supabase/supabase-js';
import { banco } from '../banco';
import type { DadosNovaObra, DadosVisitaFeita, FotoParaEnviar, VinculoPendencia, NovaVisita, NovoAmbiente, ProblemaRegistrado, Repositorio, Sessao, UsuarioDaLoja } from '../repositorio';
import type { Cliente, Foto, Id, Loja, Montador, Obra, Pendencia, Usuario, Visita } from '../../dominio/tipos';
import { novoId } from '../../dominio/ids';
import { validarAmbientes, mensagemErroAmbientes } from '../../dominio/ambientes';
import { temConflito } from '../../dominio/agenda';
import { montadorParaTipo } from '../../dominio/visitas';
import { configurarEnviador, descartar, reenviar, retomarFila } from '../fotos/fila';
import { ErroDeRegra } from '../erros';
import { SUPABASE_CHAVE, SUPABASE_URL } from '../../app/config';
import { diferenca, linhaDoServidor, TABELAS_LOJA, type Linha, type Operacao } from './linhas';
import { agendar, enfileirar, iniciarSincronizacao, pararSincronizacao, puxarPerfil, sincronizar } from './sincronizar';

const sb = (): Promise<SupabaseClient> => import('./cliente').then((m) => m.cliente());
const agora = () => new Date().toISOString();
const online = () => navigator.onLine;
const CHAVE_USUARIO = 'usuario-local';
const SEM_CONEXAO = 'Sem conexão. Tente de novo quando tiver sinal.';

/** Chama uma Edge Function e traduz a recusa do servidor em mensagem para a pessoa. */
async function chamarFuncao(nome: string, corpo: Record<string, string>) {
  if (!online()) throw new ErroDeRegra(SEM_CONEXAO);
  const { error } = await (await sb()).functions.invoke(nome, { body: corpo });
  if (!error) return;
  const resposta = (error as { context?: unknown }).context;
  if (resposta instanceof Response) {
    const r = (await resposta.json().catch(() => null)) as { erro?: string } | null;
    throw new ErroDeRegra(r?.erro ?? 'O servidor não aceitou o pedido. Tente de novo.');
  }
  console.error(error);
  throw new ErroDeRegra('Não foi possível falar com o servidor. Tente de novo.');
}
const BUCKET = 'fotos';

let atual: Sessao | null = null;

function lojaId(): Id {
  if (!atual) throw new ErroDeRegra('Sessão encerrada. Entre de novo.');
  return atual.loja.id;
}

/**
 * Grava no aparelho e põe na fila de saída, tudo ou nada. As leituras e validações vêm antes: dentro da transação só
 * há gravações disparadas em sequência, sem esperar nada (o Safari fecha a transação se ela fica parada).
 */
async function gravar(tabelas: string[], escrever: () => unknown, ops: Operacao[]) {
  await banco.transaction('rw', [...new Set([...tabelas, 'saida'])].map((t) => banco.table(t)), () => {
    void escrever();
    for (const op of ops) void enfileirar(op);
  });
  agendar();
}

function salvarOuAlterar<T extends { id: Id }>(tabela: 'clientes' | 'montadores' | 'visitas', antes: T | undefined, depois: T): Operacao[] {
  if (!antes) return [{ tipo: 'inserir', tabela, linha: depois as unknown as Linha }];
  const campos = diferenca(antes as unknown as Linha, depois as unknown as Linha);
  return Object.keys(campos).length ? [{ tipo: 'alterar', tabela, id: depois.id, campos }] : [];
}

/** Total e capa da obra sem a foto indicada (ou com uma foto a mais). */
async function capaSem(obraId: Id, semId: Id | null, mais?: Foto): Promise<Pick<Obra, 'total_fotos' | 'capa_foto_id'>> {
  const fotos = (await banco.fotos.where('obra_id').equals(obraId).toArray()).filter((f) => f.id !== semId && f.id !== mais?.id);
  if (mais) fotos.push(mais);
  fotos.sort((a, b) => b.criada_em.localeCompare(a.criada_em));
  return { total_fotos: fotos.length, capa_foto_id: fotos[0]?.id ?? null };
}

async function validarConflito(v: Pick<Visita, 'id' | 'montador_id' | 'data' | 'hora'>) {
  if (!v.montador_id) return;
  const doDia = await banco.visitas.where('data').equals(v.data).toArray();
  if (temConflito(doDia, v)) {
    const m = await banco.montadores.get(v.montador_id);
    throw new ErroDeRegra(`${m?.nome ?? 'O montador'} já tem visita às ${v.hora} neste dia. Escolha outro horário.`);
  }
}

function novaVisitaRegistro(obraId: Id, v: NovaVisita, id: Id = novoId()): Visita {
  return {
    id, loja_id: lojaId(), obra_id: obraId, tipo: v.tipo, data: v.data, hora: v.hora,
    montador_id: montadorParaTipo(v.tipo, v.montador_id), observacao: v.observacao, feita: false, feita_em: null,
  };
}

const visitaParaServidor = (v: Visita) => ({ id: v.id, tipo: v.tipo, data: v.data, hora: v.hora, montador_id: v.montador_id, observacao: v.observacao });

/** Tabelas da loja guardadas no aparelho (apagadas ao trocar de pessoa ou sair). */
const TABELAS_LOCAIS = () => [banco.lojas, banco.usuarios, ...TABELAS_LOJA.map((t) => banco.table(t)), banco.arquivos, banco.filaFotos, banco.saida, banco.preferencias];

async function limparAparelho() {
  await banco.transaction('rw', TABELAS_LOCAIS(), () => Promise.all(TABELAS_LOCAIS().map((t) => t.clear())));
}

/** Confere perfil e loja; guarda no aparelho para abrir sem sinal. */
function validarPerfil(perfil: Linha & { papel: string; ativo: unknown }, loja: Linha | null): Sessao {
  if (perfil.papel === 'admin') throw new ErroDeRegra('Esta conta é de administrador do sistema.');
  if (!perfil.ativo) throw new ErroDeRegra('Este acesso foi desativado. Fale com o administrador do sistema.');
  if (!loja) throw new ErroDeRegra('Esta conta não está ligada a nenhuma loja. Fale com o administrador do sistema.');
  if (!loja.ativa) throw new ErroDeRegra('Esta loja está desativada. Fale com o administrador do sistema.');
  return { usuario: { ...linhaDoServidor<Usuario>(perfil), responsavel: perfil.papel === 'responsavel' }, loja: linhaDoServidor<Loja>(loja) };
}

async function abrirSessao(s: Sessao) {
  await banco.transaction('rw', [banco.usuarios, banco.lojas, banco.preferencias], () => {
    void banco.usuarios.put(s.usuario);
    void banco.lojas.put(s.loja);
    void banco.preferencias.put({ chave: CHAVE_USUARIO, valor: s.usuario.id });
  });
  atual = s;
  await iniciarSincronizacao(sb, s.loja.id);
  void retomarFila();
}

function erroDeAcesso(e: { code?: string; message?: string; status?: number } | null): ErroDeRegra {
  if (!online() || !e || e.status === 0) return new ErroDeRegra(SEM_CONEXAO);
  if (e.code === 'invalid_credentials') return new ErroDeRegra('E-mail ou senha incorretos.');
  if (e.code === 'weak_password') return new ErroDeRegra('Senha fraca. Use uma senha mais longa, com letras e números.');
  if (e.code === 'same_password') return new ErroDeRegra('A nova senha precisa ser diferente da atual.');
  if (e.code === 'over_request_rate_limit' || e.code === 'over_email_send_rate_limit') return new ErroDeRegra('Muitas tentativas. Espere alguns minutos e tente de novo.');
  return new ErroDeRegra('Não foi possível concluir. Tente de novo.');
}

// ───── envio de fotos: arquivo no Storage com progresso, depois o registro ─────

function subir(caminho: string, arquivo: Blob, token: string, progresso: (p: number) => void): Promise<void> {
  return new Promise((ok, falha) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${caminho}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('apikey', SUPABASE_CHAVE);
    xhr.setRequestHeader('Content-Type', 'image/jpeg');
    xhr.setRequestHeader('x-upsert', 'true');
    xhr.setRequestHeader('cache-control', 'max-age=31536000');
    xhr.upload.onprogress = (e) => e.lengthComputable && progresso(e.loaded / e.total);
    xhr.onload = () => (xhr.status < 300 ? ok() : falha(new Error(xhr.status === 413 ? 'Foto grande demais.' : 'O servidor não aceitou a foto.')));
    xhr.onerror = () => falha(new Error(SEM_CONEXAO));
    xhr.send(arquivo);
  });
}

// URLs assinadas: pedidas em lote e guardadas na memória
const urls = new Map<string, { url: string; vence: number }>();
let loteUrls: { caminho: string; ok: (u: string | null) => void }[] = [];
const VALIDADE_S = 7 * 24 * 3600;

function pedirUrl(caminho: string): Promise<string | null> {
  const pronta = urls.get(caminho);
  if (pronta && pronta.vence > Date.now()) return Promise.resolve(pronta.url);
  return new Promise((ok) => {
    loteUrls.push({ caminho, ok });
    if (loteUrls.length === 1) {
      setTimeout(async () => {
        const lote = loteUrls;
        loteUrls = [];
        try {
          const { data } = await (await sb()).storage.from(BUCKET).createSignedUrls([...new Set(lote.map((l) => l.caminho))], VALIDADE_S);
          const vence = Date.now() + (VALIDADE_S - 3600) * 1000;
          for (const d of data ?? []) if (d.signedUrl && d.path) urls.set(d.path, { url: d.signedUrl, vence });
        } catch {
          /* sem sinal: a miniatura fica vazia */
        }
        for (const l of lote) l.ok(urls.get(l.caminho)?.url ?? null);
      }, 30);
    }
  });
}

export function criarRepositorioSupabase(): Repositorio {
  configurarEnviador({
    async enviar(item, progresso) {
      const cliente = await sb();
      const { data } = await cliente.auth.getSession();
      if (!data.session) throw new Error('Sessão encerrada. Entre de novo.');
      const loja = lojaId();
      const base = `lojas/${loja}/obras/${item.obra_id}/${item.id}`;
      const foto: Foto = {
        id: item.id, loja_id: loja, obra_id: item.obra_id, ambiente_id: item.ambiente_id, legenda: item.legenda,
        pendencia_id: item.pendencia_id ?? null, etapa_pendencia: item.etapa_pendencia ?? null,
        autor_id: item.autor_id, autor_nome: item.autor_nome, tirada_em: item.tirada_em ? new Date(item.tirada_em).toISOString() : null,
        caminho: `${base}.jpg`, caminho_mini: `${base}_mini.jpg`, criada_em: agora(),
      };
      // o mesmo id grava por cima no reenvio: nunca duplica
      await subir(foto.caminho, item.comprimida, data.session.access_token, (p) => progresso(p * 0.85));
      await subir(foto.caminho_mini, item.miniatura, data.session.access_token, (p) => progresso(0.85 + p * 0.1));
      const { error } = await cliente.from('fotos').upsert(foto, { onConflict: 'id', ignoreDuplicates: true });
      if (error) throw new Error(error.code === '23503' ? 'A obra ou o ambiente foi excluído.' : 'O servidor não aceitou a foto.');
      urls.set(foto.caminho_mini, { url: URL.createObjectURL(item.miniatura), vence: Number.MAX_SAFE_INTEGER });
      urls.set(foto.caminho, { url: URL.createObjectURL(item.comprimida), vence: Number.MAX_SAFE_INTEGER });
      const ja = await banco.fotos.get(foto.id);
      const capa = await capaSem(foto.obra_id, null, ja ?? foto);
      await banco.transaction('rw', [banco.fotos, banco.obras], () => {
        void banco.fotos.put(ja ?? foto);
        void banco.obras.update(foto.obra_id, capa);
      });
      progresso(1);
      agendar();
    },
  });

  return {
    modo: 'supabase',

    async sessaoAtual() {
      const cliente = await sb();
      const { data } = await cliente.auth.getSession();
      const uid = data.session?.user.id;
      if (!uid) return null;
      try {
        let s: Sessao | null = null;
        if (online()) {
          const p = await puxarPerfil(cliente, uid).catch(() => null);
          if (p) s = validarPerfil(p.usuario, p.loja);
          // nome e cor do avatar alterados aqui e ainda na fila de saída valem sobre o que veio do servidor
          if (s) {
            const pendentes = (await banco.saida.toArray()).map((i) => i.op).filter((o) => o.tipo === 'alterar' && o.tabela === 'usuarios' && o.id === uid);
            for (const o of pendentes) if (o.tipo === 'alterar') s = { ...s, usuario: { ...s.usuario, ...(o.campos as Partial<Usuario>) } };
          }
        }
        if (!s) {
          const usuario = await banco.usuarios.get(uid);
          const loja = usuario ? await banco.lojas.get(usuario.loja_id) : undefined;
          if (!usuario || !loja || !usuario.ativo || !loja.ativa) return null;
          s = { usuario, loja };
        }
        await abrirSessao(s);
        return s;
      } catch {
        return null;
      }
    },
    async entrar(email, senha) {
      if (!online()) throw new ErroDeRegra(SEM_CONEXAO);
      const cliente = await sb();
      const { data, error } = await cliente.auth.signInWithPassword({ email: email.trim(), password: senha });
      if (error || !data.user) throw erroDeAcesso(error);
      try {
        const p = await puxarPerfil(cliente, data.user.id);
        if (!p) throw new ErroDeRegra('Esta conta não está ligada a nenhuma loja. Fale com o administrador do sistema.');
        const s = validarPerfil(p.usuario, p.loja);
        const anterior = (await banco.preferencias.get(CHAVE_USUARIO))?.valor;
        if (anterior !== s.usuario.id) await limparAparelho();
        await abrirSessao(s);
        await sincronizar();
        return s;
      } catch (e) {
        await cliente.auth.signOut({ scope: 'local' });
        throw e instanceof ErroDeRegra ? e : new ErroDeRegra(SEM_CONEXAO);
      }
    },
    async sair() {
      await pararSincronizacao();
      atual = null;
      await (await sb()).auth.signOut({ scope: 'local' });
      // com alterações ou fotos ainda não enviadas, os dados ficam até a mesma pessoa entrar de novo
      if ((await banco.saida.count()) === 0 && (await banco.filaFotos.count()) === 0) await limparAparelho();
    },
    async enviarLinkNovaSenha(email) {
      if (!online()) throw new ErroDeRegra(SEM_CONEXAO);
      const { error } = await (await sb()).auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/nova-senha` });
      if (error && (error.status === 0 || error.code?.startsWith('over_'))) throw erroDeAcesso(error);
    },
    async definirNovaSenha(nova) {
      if (!nova) throw new ErroDeRegra('Digite a nova senha.');
      const { error } = await (await sb()).auth.updateUser({ password: nova });
      if (error) throw error.code === 'session_not_found' || error.status === 401 ? new ErroDeRegra('O link venceu. Peça um novo.') : erroDeAcesso(error);
    },
    async alterarNome(nome) {
      const s = atual!;
      const campos = { nome: nome.trim() };
      await gravar(['usuarios'], () => banco.usuarios.update(s.usuario.id, campos), [{ tipo: 'alterar', tabela: 'usuarios', id: s.usuario.id, campos }]);
      atual = { ...s, usuario: { ...s.usuario, ...campos } };
    },
    async alterarCorAvatar(cor) {
      const s = atual!;
      const campos = { cor_avatar: cor };
      await gravar(['usuarios'], () => banco.usuarios.update(s.usuario.id, campos), [{ tipo: 'alterar', tabela: 'usuarios', id: s.usuario.id, campos }]);
      atual = { ...s, usuario: { ...s.usuario, ...campos } };
    },
    async alterarSenha(senhaAtual, nova) {
      if (!senhaAtual) throw new ErroDeRegra('Digite a senha atual.');
      if (!nova) throw new ErroDeRegra('Digite a senha nova.');
      if (!online()) throw new ErroDeRegra(SEM_CONEXAO);
      const cliente = await sb();
      const conferir = await cliente.auth.signInWithPassword({ email: atual!.usuario.email, password: senhaAtual });
      if (conferir.error) throw conferir.error.code === 'invalid_credentials' ? new ErroDeRegra('Senha atual incorreta.') : erroDeAcesso(conferir.error);
      const { error } = await cliente.auth.updateUser({ password: nova });
      if (error) throw erroDeAcesso(error);
    },

    async usuariosDaLoja() {
      if (!online()) throw new ErroDeRegra(SEM_CONEXAO);
      const { data, error } = await (await sb()).from('usuarios').select('id,nome,email,ativo,papel').order('email');
      if (error) throw erroDeAcesso(error);
      return (data ?? []).map((u): UsuarioDaLoja => ({ id: u.id, nome: u.nome, email: u.email, ativo: u.ativo, responsavel: u.papel === 'responsavel' }));
    },
    async convidarUsuario(email) {
      await chamarFuncao('convidar-usuario', { email });
    },
    async cancelarConvite(id) {
      await chamarFuncao('cancelar-convite', { id });
    },
    async alterarAcessoUsuario(id, ativo) {
      if (!online()) throw new ErroDeRegra(SEM_CONEXAO);
      const { error } = await (await sb()).from('usuarios').update({ ativo }).eq('id', id);
      if (error) throw error.code === '42501' ? new ErroDeRegra('Só o responsável da loja ativa ou desativa a equipe.') : erroDeAcesso(error);
    },

    async salvarCliente(c: Cliente) {
      const antes = await banco.clientes.get(c.id);
      const linha = { ...c, loja_id: lojaId() };
      await gravar(['clientes'], () => banco.clientes.put(linha), salvarOuAlterar('clientes', antes, linha));
    },
    async excluirCliente(id) {
      const n = await banco.obras.where('cliente_id').equals(id).count();
      if (n > 0) throw new ErroDeRegra(`Não dá para excluir: há ${n} ${n === 1 ? 'obra' : 'obras'} deste cliente.`);
      await gravar(['clientes'], () => banco.clientes.delete(id), [{ tipo: 'excluir', tabela: 'clientes', id }]);
    },
    async salvarMontador(m: Montador) {
      const antes = await banco.montadores.get(m.id);
      const linha = { ...m, loja_id: lojaId() };
      await gravar(['montadores'], () => banco.montadores.put(linha), salvarOuAlterar('montadores', antes, linha));
    },
    async excluirMontador(id) {
      await gravar(['montadores', 'ambientes', 'visitas'], () => {
        void banco.ambientes.where('montador_id').equals(id).modify({ montador_id: null });
        void banco.visitas.where('montador_id').equals(id).modify({ montador_id: null });
        void banco.montadores.delete(id);
      }, [{ tipo: 'excluir', tabela: 'montadores', id }]);
    },

    async criarObra(d: DadosNovaObra) {
      const erro = validarAmbientes(d.ambientes);
      if (erro) throw new ErroDeRegra(mensagemErroAmbientes(erro));
      const loja = lojaId();
      const obraId = novoId();
      const visita = d.primeiraVisita ? novaVisitaRegistro(obraId, d.primeiraVisita) : null;
      if (visita) await validarConflito(visita);
      const args: Linha = { id: obraId, data_contrato: d.data_contrato, data_montagem: d.data_montagem, observacao: d.observacao, ...d.endereco };
      let clienteNovo: Cliente | null = null;
      if ('existenteId' in d.cliente) args.cliente_id = d.cliente.existenteId;
      else {
        clienteNovo = { ...d.cliente.novo, id: novoId(), loja_id: loja };
        args.cliente_novo = { ...d.cliente.novo, id: clienteNovo.id };
      }
      const obra: Obra = {
        id: obraId, loja_id: loja, cliente_id: clienteNovo?.id ?? (args.cliente_id as Id), data_contrato: d.data_contrato,
        data_montagem: d.data_montagem, observacao: d.observacao, criada_em: agora(), total_fotos: 0, capa_foto_id: null, ...d.endereco,
      };
      args.criada_em = obra.criada_em;
      args.ambientes = d.ambientes;
      if (visita) args.primeira_visita = visitaParaServidor(visita);
      await gravar(['clientes', 'obras', 'ambientes', 'visitas'], () => {
        if (clienteNovo) void banco.clientes.add(clienteNovo);
        void banco.obras.add(obra);
        void banco.ambientes.bulkAdd(d.ambientes.map((a) => ({ ...a, loja_id: loja, obra_id: obraId })));
        if (visita) void banco.visitas.add(visita);
      }, [{ tipo: 'rpc', nome: 'criar_obra', args: { dados: args } }]);
      return obraId;
    },
    async salvarObra(o) {
      const antes = await banco.obras.get(o.id);
      if (!antes) throw new ErroDeRegra('Esta obra não existe mais.');
      const campos = diferenca(antes as unknown as Linha, o as unknown as Linha);
      await gravar(['obras'], () => banco.obras.put({ ...o, total_fotos: antes.total_fotos, capa_foto_id: antes.capa_foto_id }),
        Object.keys(campos).length ? [{ tipo: 'alterar', tabela: 'obras', id: o.id, campos }] : []);
    },
    async excluirObra(id) {
      await gravar(['obras', 'ambientes', 'visitas', 'pendencias', 'fotos', 'filaFotos'], () => {
        void banco.fotos.where('obra_id').equals(id).delete();
        void banco.filaFotos.where('obra_id').equals(id).delete();
        void banco.pendencias.where('obra_id').equals(id).delete();
        void banco.visitas.where('obra_id').equals(id).delete();
        void banco.ambientes.where('obra_id').equals(id).delete();
        void banco.obras.delete(id);
      }, [{ tipo: 'excluir', tabela: 'obras', id }]);
    },
    async salvarAmbientes(obraId, lista: NovoAmbiente[], destino) {
      const erro = validarAmbientes(lista);
      if (erro) throw new ErroDeRegra(mensagemErroAmbientes(erro));
      const loja = lojaId();
      const ids = new Set(lista.map((a) => a.id));
      const removidos = (await banco.ambientes.where('obra_id').equals(obraId).toArray()).filter((x) => !ids.has(x.id));
      for (const a of removidos) {
        const usados = (await banco.fotos.where('ambiente_id').equals(a.id).count()) + (await banco.pendencias.where('ambiente_id').equals(a.id).count());
        const para = destino[a.id];
        if (usados > 0 && (!para || !ids.has(para))) throw new ErroDeRegra(`Escolha para qual ambiente vão as fotos de ${a.nome}.`);
      }
      await gravar(['ambientes', 'fotos', 'pendencias', 'filaFotos'], () => {
        void banco.ambientes.bulkPut(lista.map((a) => ({ ...a, loja_id: loja, obra_id: obraId })));
        for (const a of removidos) {
          const para = destino[a.id];
          if (para && ids.has(para)) {
            void banco.fotos.where('ambiente_id').equals(a.id).modify({ ambiente_id: para });
            void banco.pendencias.where('ambiente_id').equals(a.id).modify({ ambiente_id: para });
            void banco.filaFotos.where('obra_id').equals(obraId).filter((f) => f.ambiente_id === a.id).modify({ ambiente_id: para });
          }
          void banco.ambientes.delete(a.id);
        }
      }, [{ tipo: 'rpc', nome: 'salvar_ambientes', args: { obra: obraId, lista, destino } }]);
    },

    async agendarVisita(obraId, v, id) {
      const existente = id ? await banco.visitas.get(id) : undefined;
      const registro: Visita = existente
        ? { ...existente, tipo: v.tipo, data: v.data, hora: v.hora, montador_id: montadorParaTipo(v.tipo, v.montador_id), observacao: v.observacao }
        : novaVisitaRegistro(obraId, v, id ?? novoId());
      await validarConflito(registro);
      await gravar(['visitas'], () => banco.visitas.put(registro), salvarOuAlterar('visitas', existente, registro));
      return registro.id;
    },
    async excluirVisita(id) {
      await gravar(['visitas', 'pendencias'], () => {
        void banco.pendencias.filter((p) => p.visita_id === id).modify({ visita_id: null });
        void banco.visitas.delete(id);
      }, [{ tipo: 'excluir', tabela: 'visitas', id }]);
    },
    async registrarVisitaFeita(d: DadosVisitaFeita) {
      const v = await banco.visitas.get(d.visitaId);
      if (!v) throw new ErroDeRegra('Esta visita não existe mais.');
      const nova = d.proxima ? novaVisitaRegistro(v.obra_id, d.proxima) : null;
      if (nova) await validarConflito(nova);
      const feitaEm = agora();
      const problemas = d.problemas.map((p) => ({ id: p.id ?? novoId(), ambiente_id: p.ambiente_id, tipo: p.tipo, tipo_texto: p.tipo_texto ?? '', descricao: p.descricao }));
      await gravar(['visitas', 'pendencias'], () => {
        void banco.visitas.update(v.id, { feita: true, feita_em: feitaEm });
        void banco.pendencias.bulkAdd(
          problemas.map((p): Pendencia => ({ ...p, resolucao: '', loja_id: v.loja_id, obra_id: v.obra_id, visita_id: v.id, aberta_em: feitaEm, resolvida_em: null })),
        );
        if (nova) void banco.visitas.add(nova);
      }, [{ tipo: 'rpc', nome: 'registrar_visita_feita', args: { visita: v.id, feita_em: feitaEm, problemas, proxima: nova ? visitaParaServidor(nova) : null } }]);
    },
    async novaPendencia(obraId, p: ProblemaRegistrado) {
      const linha: Pendencia = {
        id: p.id ?? novoId(), loja_id: lojaId(), obra_id: obraId, ambiente_id: p.ambiente_id, visita_id: null, tipo: p.tipo,
        tipo_texto: p.tipo_texto ?? '', resolucao: '',
        descricao: p.descricao, aberta_em: agora(), resolvida_em: null,
      };
      await gravar(['pendencias'], () => banco.pendencias.add(linha), [{ tipo: 'inserir', tabela: 'pendencias', linha: linha as unknown as Linha }]);
    },
    async resolverPendencia(id, resolucao = '') {
      const campos = { resolvida_em: agora(), resolucao };
      await gravar(['pendencias'], () => banco.pendencias.update(id, campos), [{ tipo: 'alterar', tabela: 'pendencias', id, campos }]);
    },
    async alterarPendencia(id, campos) {
      await gravar(['pendencias'], () => banco.pendencias.update(id, campos), [{ tipo: 'alterar', tabela: 'pendencias', id, campos }]);
    },
    async excluirPendencia(id) {
      await gravar(['pendencias'], () => banco.pendencias.delete(id), [{ tipo: 'excluir', tabela: 'pendencias', id }]);
    },
    async reabrirPendencia(id) {
      const campos = { resolvida_em: null };
      await gravar(['pendencias'], () => banco.pendencias.update(id, campos), [{ tipo: 'alterar', tabela: 'pendencias', id, campos }]);
    },

    async adicionarFotos(obraId, ambienteId, legenda, arquivos: FotoParaEnviar[], vinculo?: VinculoPendencia) {
      const s = atual!;
      const criada = Date.now();
      await banco.filaFotos.bulkAdd(
        arquivos.map((a, i) => ({
          id: novoId(), obra_id: obraId, ambiente_id: ambienteId, legenda, pendencia_id: vinculo?.pendencia_id ?? null, etapa_pendencia: vinculo?.etapa ?? null, autor_id: s.usuario.id,
          autor_nome: s.usuario.nome || s.usuario.email, original: a.arquivo, nome_arquivo: a.nome, comprimida: null,
          miniatura: null, tirada_em: null, estado: 'na_fila' as const, progresso: 0, erro: null,
          criada_em: new Date(criada + i).toISOString(),
        })),
      );
      void retomarFila();
    },
    async alterarFoto(f) {
      const campos = { ambiente_id: f.ambiente_id, legenda: f.legenda };
      await gravar(['fotos'], () => banco.fotos.update(f.id, campos), [{ tipo: 'alterar', tabela: 'fotos', id: f.id, campos }]);
    },
    async excluirFoto(id) {
      const f = await banco.fotos.get(id);
      if (!f) return;
      const capa = await capaSem(f.obra_id, id);
      await gravar(['fotos', 'obras'], () => {
        void banco.fotos.delete(id);
        void banco.obras.update(f.obra_id, capa);
      }, [{ tipo: 'excluir', tabela: 'fotos', id }]);
    },
    async urlDaFoto(f, miniatura) {
      return pedirUrl(miniatura ? f.caminho_mini : f.caminho);
    },
    reenviarFoto: reenviar,
    descartarFoto: descartar,
  };
}
