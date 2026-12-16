import type { SupabaseClient } from '@supabase/supabase-js';
import { banco } from '../banco';
import type { DadosNovaObra, DadosVisitaFeita, FotoParaEnviar, NovaVisita, NovoAmbiente, ProblemaRegistrado, Repositorio, Sessao } from '../repositorio';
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
const BUCKET = 'fotos';

let atual: Sessao | null = null;

function lojaId(): Id {
  if (!atual) throw new ErroDeRegra('Sessão encerrada. Entre de novo.');
  return atual.loja.id;
}

/** Grava no aparelho e põe na fila de saída, tudo ou nada. */
async function gravar(tabelas: string[], acao: (fila: (op: Operacao) => Promise<unknown>) => Promise<void>) {
  await banco.transaction('rw', [...new Set([...tabelas, 'saida'])].map((t) => banco.table(t)), () => acao(enfileirar));
  agendar();
}

async function atualizarCapa(obraId: Id) {
  const fotos = await banco.fotos.where('obra_id').equals(obraId).toArray();
  fotos.sort((a, b) => b.criada_em.localeCompare(a.criada_em));
  await banco.obras.update(obraId, { total_fotos: fotos.length, capa_foto_id: fotos[0]?.id ?? null });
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
  return { usuario: linhaDoServidor<Usuario>(perfil), loja: linhaDoServidor<Loja>(loja) };
}

async function abrirSessao(s: Sessao) {
  await banco.transaction('rw', [banco.usuarios, banco.lojas, banco.preferencias], async () => {
    await banco.usuarios.put(s.usuario);
    await banco.lojas.put(s.loja);
    await banco.preferencias.put({ chave: CHAVE_USUARIO, valor: s.usuario.id });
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
      await banco.transaction('rw', [banco.fotos, banco.obras], async () => {
        const ja = await banco.fotos.get(foto.id);
        await banco.fotos.put(ja ?? foto);
        await atualizarCapa(foto.obra_id);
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
      await gravar(['usuarios'], async (fila) => {
        await banco.usuarios.update(s.usuario.id, campos);
        await fila({ tipo: 'alterar', tabela: 'usuarios', id: s.usuario.id, campos });
      });
      atual = { ...s, usuario: { ...s.usuario, ...campos } };
    },
    async alterarCorAvatar(cor) {
      const s = atual!;
      await gravar(['usuarios'], async (fila) => {
        await banco.usuarios.update(s.usuario.id, { cor_avatar: cor });
        await fila({ tipo: 'alterar', tabela: 'usuarios', id: s.usuario.id, campos: { cor_avatar: cor } });
      });
      atual = { ...s, usuario: { ...s.usuario, cor_avatar: cor } };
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

    async salvarCliente(c: Cliente) {
      await gravar(['clientes'], async (fila) => {
        const antes = await banco.clientes.get(c.id);
        const linha = { ...c, loja_id: lojaId() };
        await banco.clientes.put(linha);
        if (!antes) await fila({ tipo: 'inserir', tabela: 'clientes', linha });
        else {
          const campos = diferenca(antes as unknown as Linha, linha as unknown as Linha);
          if (Object.keys(campos).length) await fila({ tipo: 'alterar', tabela: 'clientes', id: c.id, campos });
        }
      });
    },
    async excluirCliente(id) {
      const n = await banco.obras.where('cliente_id').equals(id).count();
      if (n > 0) throw new ErroDeRegra(`Não dá para excluir: há ${n} ${n === 1 ? 'obra' : 'obras'} deste cliente.`);
      await gravar(['clientes'], async (fila) => {
        await banco.clientes.delete(id);
        await fila({ tipo: 'excluir', tabela: 'clientes', id });
      });
    },
    async salvarMontador(m: Montador) {
      await gravar(['montadores'], async (fila) => {
        const antes = await banco.montadores.get(m.id);
        const linha = { ...m, loja_id: lojaId() };
        await banco.montadores.put(linha);
        if (!antes) await fila({ tipo: 'inserir', tabela: 'montadores', linha });
        else {
          const campos = diferenca(antes as unknown as Linha, linha as unknown as Linha);
          if (Object.keys(campos).length) await fila({ tipo: 'alterar', tabela: 'montadores', id: m.id, campos });
        }
      });
    },
    async excluirMontador(id) {
      await gravar(['montadores', 'ambientes', 'visitas'], async (fila) => {
        await banco.ambientes.where('montador_id').equals(id).modify({ montador_id: null });
        await banco.visitas.where('montador_id').equals(id).modify({ montador_id: null });
        await banco.montadores.delete(id);
        await fila({ tipo: 'excluir', tabela: 'montadores', id });
      });
    },

    async criarObra(d: DadosNovaObra) {
      const erro = validarAmbientes(d.ambientes);
      if (erro) throw new ErroDeRegra(mensagemErroAmbientes(erro));
      const loja = lojaId();
      const obraId = novoId();
      await gravar(['clientes', 'obras', 'ambientes', 'visitas'], async (fila) => {
        const args: Linha = {
          id: obraId, data_contrato: d.data_contrato, data_montagem: d.data_montagem, observacao: d.observacao, ...d.endereco,
        };
        let clienteId: Id;
        if ('existenteId' in d.cliente) {
          clienteId = d.cliente.existenteId;
          args.cliente_id = clienteId;
        } else {
          clienteId = novoId();
          const novo = { ...d.cliente.novo, id: clienteId };
          await banco.clientes.add({ ...novo, loja_id: loja });
          args.cliente_novo = novo;
        }
        const obra: Obra = {
          id: obraId, loja_id: loja, cliente_id: clienteId, data_contrato: d.data_contrato, data_montagem: d.data_montagem,
          observacao: d.observacao, criada_em: agora(), total_fotos: 0, capa_foto_id: null, ...d.endereco,
        };
        args.criada_em = obra.criada_em;
        await banco.obras.add(obra);
        await banco.ambientes.bulkAdd(d.ambientes.map((a) => ({ ...a, loja_id: loja, obra_id: obraId })));
        args.ambientes = d.ambientes;
        if (d.primeiraVisita) {
          const v = novaVisitaRegistro(obraId, d.primeiraVisita);
          await validarConflito(v);
          await banco.visitas.add(v);
          args.primeira_visita = visitaParaServidor(v);
        }
        await fila({ tipo: 'rpc', nome: 'criar_obra', args: { dados: args } });
      });
      return obraId;
    },
    async salvarObra(o) {
      await gravar(['obras'], async (fila) => {
        const antes = await banco.obras.get(o.id);
        if (!antes) throw new ErroDeRegra('Esta obra não existe mais.');
        const campos = diferenca(antes as unknown as Linha, o as unknown as Linha);
        await banco.obras.put({ ...o, total_fotos: antes.total_fotos, capa_foto_id: antes.capa_foto_id });
        if (Object.keys(campos).length) await fila({ tipo: 'alterar', tabela: 'obras', id: o.id, campos });
      });
    },
    async excluirObra(id) {
      await gravar(['obras', 'ambientes', 'visitas', 'pendencias', 'fotos', 'filaFotos'], async (fila) => {
        await banco.fotos.where('obra_id').equals(id).delete();
        await banco.filaFotos.where('obra_id').equals(id).delete();
        await banco.pendencias.where('obra_id').equals(id).delete();
        await banco.visitas.where('obra_id').equals(id).delete();
        await banco.ambientes.where('obra_id').equals(id).delete();
        await banco.obras.delete(id);
        await fila({ tipo: 'excluir', tabela: 'obras', id });
      });
    },
    async salvarAmbientes(obraId, lista: NovoAmbiente[], destino) {
      const erro = validarAmbientes(lista);
      if (erro) throw new ErroDeRegra(mensagemErroAmbientes(erro));
      const loja = lojaId();
      await gravar(['ambientes', 'fotos', 'pendencias', 'filaFotos'], async (fila) => {
        const atuais = await banco.ambientes.where('obra_id').equals(obraId).toArray();
        const ids = new Set(lista.map((a) => a.id));
        for (const a of atuais.filter((x) => !ids.has(x.id))) {
          const qtdFotos = await banco.fotos.where('ambiente_id').equals(a.id).count();
          const qtdPend = await banco.pendencias.where('ambiente_id').equals(a.id).count();
          const para = destino[a.id];
          if ((qtdFotos > 0 || qtdPend > 0) && (!para || !ids.has(para))) throw new ErroDeRegra(`Escolha para qual ambiente vão as fotos de ${a.nome}.`);
          if (para) {
            await banco.fotos.where('ambiente_id').equals(a.id).modify({ ambiente_id: para });
            await banco.pendencias.where('ambiente_id').equals(a.id).modify({ ambiente_id: para });
            await banco.filaFotos.where('obra_id').equals(obraId).filter((f) => f.ambiente_id === a.id).modify({ ambiente_id: para });
          }
          await banco.ambientes.delete(a.id);
        }
        await banco.ambientes.bulkPut(lista.map((a) => ({ ...a, loja_id: loja, obra_id: obraId })));
        await fila({ tipo: 'rpc', nome: 'salvar_ambientes', args: { obra: obraId, lista, destino } });
      });
    },

    async agendarVisita(obraId, v, id) {
      let registroId = id ?? novoId();
      await gravar(['visitas', 'montadores'], async (fila) => {
        const existente = id ? await banco.visitas.get(id) : undefined;
        const registro = existente
          ? { ...existente, tipo: v.tipo, data: v.data, hora: v.hora, montador_id: montadorParaTipo(v.tipo, v.montador_id), observacao: v.observacao }
          : novaVisitaRegistro(obraId, v, registroId);
        registroId = registro.id;
        await validarConflito(registro);
        await banco.visitas.put(registro);
        if (!existente) await fila({ tipo: 'inserir', tabela: 'visitas', linha: registro as unknown as Linha });
        else {
          const campos = diferenca(existente as unknown as Linha, registro as unknown as Linha);
          if (Object.keys(campos).length) await fila({ tipo: 'alterar', tabela: 'visitas', id: registro.id, campos });
        }
      });
      return registroId;
    },
    async excluirVisita(id) {
      await gravar(['visitas', 'pendencias'], async (fila) => {
        await banco.pendencias.filter((p) => p.visita_id === id).modify({ visita_id: null });
        await banco.visitas.delete(id);
        await fila({ tipo: 'excluir', tabela: 'visitas', id });
      });
    },
    async registrarVisitaFeita(d: DadosVisitaFeita) {
      await gravar(['visitas', 'pendencias', 'montadores'], async (fila) => {
        const v = await banco.visitas.get(d.visitaId);
        if (!v) throw new ErroDeRegra('Esta visita não existe mais.');
        const feitaEm = agora();
        await banco.visitas.update(v.id, { feita: true, feita_em: feitaEm });
        const problemas = d.problemas.map((p) => ({ id: novoId(), ambiente_id: p.ambiente_id, tipo: p.tipo, descricao: p.descricao }));
        await banco.pendencias.bulkAdd(
          problemas.map((p): Pendencia => ({ ...p, loja_id: v.loja_id, obra_id: v.obra_id, visita_id: v.id, aberta_em: feitaEm, resolvida_em: null })),
        );
        let proxima: Linha | null = null;
        if (d.proxima) {
          const nova = novaVisitaRegistro(v.obra_id, d.proxima);
          await validarConflito(nova);
          await banco.visitas.add(nova);
          proxima = visitaParaServidor(nova);
        }
        await fila({ tipo: 'rpc', nome: 'registrar_visita_feita', args: { visita: v.id, feita_em: feitaEm, problemas, proxima } });
      });
    },
    async novaPendencia(obraId, p: ProblemaRegistrado) {
      await gravar(['pendencias'], async (fila) => {
        const linha: Pendencia = {
          id: novoId(), loja_id: lojaId(), obra_id: obraId, ambiente_id: p.ambiente_id, visita_id: null, tipo: p.tipo,
          descricao: p.descricao, aberta_em: agora(), resolvida_em: null,
        };
        await banco.pendencias.add(linha);
        await fila({ tipo: 'inserir', tabela: 'pendencias', linha: linha as unknown as Linha });
      });
    },
    async resolverPendencia(id) {
      const campos = { resolvida_em: agora() };
      await gravar(['pendencias'], async (fila) => {
        await banco.pendencias.update(id, campos);
        await fila({ tipo: 'alterar', tabela: 'pendencias', id, campos });
      });
    },
    async reabrirPendencia(id) {
      await gravar(['pendencias'], async (fila) => {
        await banco.pendencias.update(id, { resolvida_em: null });
        await fila({ tipo: 'alterar', tabela: 'pendencias', id, campos: { resolvida_em: null } });
      });
    },

    async adicionarFotos(obraId, ambienteId, legenda, arquivos: FotoParaEnviar[]) {
      const s = atual!;
      const criada = Date.now();
      await banco.filaFotos.bulkAdd(
        arquivos.map((a, i) => ({
          id: novoId(), obra_id: obraId, ambiente_id: ambienteId, legenda, autor_id: s.usuario.id,
          autor_nome: s.usuario.nome || s.usuario.email, original: a.arquivo, nome_arquivo: a.nome, comprimida: null,
          miniatura: null, tirada_em: null, estado: 'na_fila' as const, progresso: 0, erro: null,
          criada_em: new Date(criada + i).toISOString(),
        })),
      );
      void retomarFila();
    },
    async alterarFoto(f) {
      const campos = { ambiente_id: f.ambiente_id, legenda: f.legenda };
      await gravar(['fotos'], async (fila) => {
        await banco.fotos.update(f.id, campos);
        await fila({ tipo: 'alterar', tabela: 'fotos', id: f.id, campos });
      });
    },
    async excluirFoto(id) {
      await gravar(['fotos', 'obras'], async (fila) => {
        const f = await banco.fotos.get(id);
        if (!f) return;
        await banco.fotos.delete(id);
        await atualizarCapa(f.obra_id);
        await fila({ tipo: 'excluir', tabela: 'fotos', id });
      });
    },
    async urlDaFoto(f, miniatura) {
      return pedirUrl(miniatura ? f.caminho_mini : f.caminho);
    },
    reenviarFoto: reenviar,
    descartarFoto: descartar,
  };
}
