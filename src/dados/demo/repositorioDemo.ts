import { banco } from '../banco';
import type { DadosNovaObra, DadosVisitaFeita, FotoParaEnviar, VinculoPendencia, NovaVisita, NovoAmbiente, ProblemaRegistrado, Repositorio, Sessao } from '../repositorio';
import type { Cliente, Foto, Id, Montador, Obra, Visita } from '../../dominio/tipos';
import { novoId } from '../../dominio/ids';
import { validarAmbientes, mensagemErroAmbientes } from '../../dominio/ambientes';
import { temConflito } from '../../dominio/agenda';
import { montadorParaTipo } from '../../dominio/visitas';
import { gerarExemplo, LOJA_ID } from './exemplo';
import { gerarFotoExemplo } from './gerarFotos';
import { configurarEnviador, descartar, reenviar, retomarFila } from '../fotos/fila';
import { ErroDeRegra } from '../erros';

const esperar = () => new Promise((ok) => setTimeout(ok, 300 + Math.random() * 300));
const agora = () => new Date().toISOString();
const CHAVE_SESSAO = 'sessao-demo';

async function sessao(): Promise<Sessao> {
  const pref = await banco.preferencias.get(CHAVE_SESSAO);
  const usuarioId = pref?.valor as string | undefined;
  const usuario = usuarioId ? await banco.usuarios.get(usuarioId) : undefined;
  const loja = await banco.lojas.get(LOJA_ID);
  if (!usuario || !loja) throw new ErroDeRegra('Sessão encerrada. Entre de novo.');
  return { usuario, loja };
}

async function atualizarCapa(obraId: Id) {
  const fotos = await banco.fotos.where('obra_id').equals(obraId).toArray();
  fotos.sort((a, b) => b.criada_em.localeCompare(a.criada_em));
  await banco.obras.update(obraId, { total_fotos: fotos.length, capa_foto_id: fotos[0]?.id ?? null });
}

async function validarConflito(v: Pick<Visita, 'id' | 'montador_id' | 'data' | 'hora'>) {
  if (!v.montador_id) return;
  const doDia = await banco.visitas.where('data').equals(v.data).toArray();
  const c = temConflito(doDia, v);
  if (c) {
    const m = await banco.montadores.get(v.montador_id);
    throw new ErroDeRegra(`${m?.nome ?? 'O montador'} já tem visita às ${v.hora} neste dia. Escolha outro horário.`);
  }
}

function novaVisitaRegistro(obraId: Id, v: NovaVisita, id: Id = novoId()): Visita {
  return {
    id, loja_id: LOJA_ID, obra_id: obraId, tipo: v.tipo, data: v.data, hora: v.hora,
    montador_id: montadorParaTipo(v.tipo, v.montador_id), observacao: v.observacao, feita: false, feita_em: null,
  };
}

const TABELAS = () => [banco.lojas, banco.usuarios, banco.clientes, banco.montadores, banco.obras, banco.ambientes, banco.visitas, banco.pendencias, banco.fotos, banco.arquivos, banco.filaFotos];

async function carregarExemplo() {
  const ex = gerarExemplo();
  const geradas = await Promise.all(ex.fotos.map((f) => gerarFotoExemplo(f.rotulo, f.tom)));
  await banco.transaction('rw', TABELAS(), async () => {
    await Promise.all(TABELAS().map((t) => t.clear()));
    await banco.lojas.put(ex.loja);
    const atual = await banco.usuarios.get(ex.usuario.id);
    await banco.usuarios.put(atual ?? ex.usuario);
    await banco.clientes.bulkPut(ex.clientes);
    await banco.montadores.bulkPut(ex.montadores);
    await banco.obras.bulkPut(ex.obras);
    await banco.ambientes.bulkPut(ex.ambientes);
    await banco.visitas.bulkPut(ex.visitas);
    await banco.pendencias.bulkPut(ex.pendencias);
    await banco.fotos.bulkPut(ex.fotos.map((f) => f.foto));
    await banco.arquivos.bulkPut(
      ex.fotos.flatMap((f, i) => [
        { caminho: f.foto.caminho, blob: geradas[i]!.foto },
        { caminho: f.foto.caminho_mini, blob: geradas[i]!.miniatura },
      ]),
    );
  });
}

const urls = new Map<string, string>();

export function criarRepositorioDemo(): Repositorio {
  // envio simulado: guarda no aparelho com progresso
  configurarEnviador({
    async enviar(item, progresso) {
      for (let p = 0.2; p < 1; p += 0.2) {
        await new Promise((ok) => setTimeout(ok, 150));
        progresso(p);
      }
      const caminho = `lojas/${LOJA_ID}/obras/${item.obra_id}/${item.id}.jpg`;
      const foto: Foto = {
        id: item.id, loja_id: LOJA_ID, obra_id: item.obra_id, ambiente_id: item.ambiente_id, legenda: item.legenda,
        pendencia_id: item.pendencia_id ?? null, etapa_pendencia: item.etapa_pendencia ?? null,
        autor_id: item.autor_id, autor_nome: item.autor_nome, tirada_em: item.tirada_em ? new Date(item.tirada_em).toISOString() : null,
        caminho, caminho_mini: caminho.replace(/\.jpg$/, '_mini.jpg'), criada_em: agora(),
      };
      await banco.transaction('rw', [banco.fotos, banco.arquivos, banco.obras], async () => {
        // idempotente: o mesmo id grava por cima, nunca duplica
        await banco.arquivos.bulkPut([{ caminho, blob: item.comprimida }, { caminho: foto.caminho_mini, blob: item.miniatura }]);
        const jaEnviada = await banco.fotos.get(item.id);
        await banco.fotos.put(jaEnviada ? { ...foto, criada_em: jaEnviada.criada_em } : foto);
        await atualizarCapa(item.obra_id);
      });
      progresso(1);
    },
  });

  return {
    modo: 'demonstracao',

    async sessaoAtual() {
      try {
        return await sessao();
      } catch {
        return null;
      }
    },
    async entrar(email) {
      await esperar();
      if (!(await banco.lojas.get(LOJA_ID))) await carregarExemplo();
      const u = (await banco.usuarios.get('usuario-demo'))!;
      await banco.usuarios.put({ ...u, email: email.trim() || u.email });
      await banco.preferencias.put({ chave: CHAVE_SESSAO, valor: u.id });
      void retomarFila();
      return sessao();
    },
    async sair() {
      await banco.preferencias.delete(CHAVE_SESSAO);
    },
    async enviarLinkNovaSenha() {
      await esperar();
    },
    async definirNovaSenha(nova) {
      await esperar();
      if (!nova) throw new ErroDeRegra('Digite a nova senha.');
    },
    async alterarNome(nome) {
      await esperar();
      const s = await sessao();
      await banco.usuarios.update(s.usuario.id, { nome: nome.trim() });
    },
    async alterarCorAvatar(cor) {
      const s = await sessao();
      await banco.usuarios.update(s.usuario.id, { cor_avatar: cor });
    },
    async alterarSenha(atual, nova) {
      await esperar();
      if (!atual) throw new ErroDeRegra('Digite a senha atual.');
      if (!nova) throw new ErroDeRegra('Digite a senha nova.');
    },

    async salvarCliente(c: Cliente) {
      await esperar();
      await banco.clientes.put({ ...c, loja_id: LOJA_ID });
    },
    async excluirCliente(id) {
      await esperar();
      const n = await banco.obras.where('cliente_id').equals(id).count();
      if (n > 0) throw new ErroDeRegra(`Não dá para excluir: há ${n} ${n === 1 ? 'obra' : 'obras'} deste cliente.`);
      await banco.clientes.delete(id);
    },
    async salvarMontador(m: Montador) {
      await esperar();
      await banco.montadores.put({ ...m, loja_id: LOJA_ID });
    },
    async excluirMontador(id) {
      await esperar();
      await banco.transaction('rw', [banco.montadores, banco.ambientes, banco.visitas], async () => {
        await banco.ambientes.where('montador_id').equals(id).modify({ montador_id: null });
        await banco.visitas.where('montador_id').equals(id).modify({ montador_id: null });
        await banco.montadores.delete(id);
      });
    },

    async criarObra(d: DadosNovaObra) {
      await esperar();
      const erro = validarAmbientes(d.ambientes);
      if (erro) throw new ErroDeRegra(mensagemErroAmbientes(erro));
      const obraId = novoId();
      await banco.transaction('rw', [banco.clientes, banco.obras, banco.ambientes, banco.visitas], async () => {
        let clienteId: Id;
        if ('existenteId' in d.cliente) clienteId = d.cliente.existenteId;
        else {
          clienteId = novoId();
          await banco.clientes.add({ ...d.cliente.novo, id: clienteId, loja_id: LOJA_ID });
        }
        const obra: Obra = {
          id: obraId, loja_id: LOJA_ID, cliente_id: clienteId, data_contrato: d.data_contrato, data_montagem: d.data_montagem,
          observacao: d.observacao, criada_em: agora(), total_fotos: 0, capa_foto_id: null, ...d.endereco,
        };
        await banco.obras.add(obra);
        await banco.ambientes.bulkAdd(d.ambientes.map((a) => ({ ...a, loja_id: LOJA_ID, obra_id: obraId })));
        if (d.primeiraVisita) {
          const v = novaVisitaRegistro(obraId, d.primeiraVisita);
          await validarConflito(v);
          await banco.visitas.add(v);
        }
      });
      return obraId;
    },
    async salvarObra(o) {
      await esperar();
      await banco.obras.put(o);
    },
    async excluirObra(id) {
      await esperar();
      await banco.transaction('rw', [banco.obras, banco.ambientes, banco.visitas, banco.pendencias, banco.fotos, banco.arquivos, banco.filaFotos], async () => {
        const fotos = await banco.fotos.where('obra_id').equals(id).toArray();
        await banco.arquivos.bulkDelete(fotos.flatMap((f) => [f.caminho, f.caminho_mini]));
        await banco.fotos.where('obra_id').equals(id).delete();
        await banco.filaFotos.where('obra_id').equals(id).delete();
        await banco.pendencias.where('obra_id').equals(id).delete();
        await banco.visitas.where('obra_id').equals(id).delete();
        await banco.ambientes.where('obra_id').equals(id).delete();
        await banco.obras.delete(id);
      });
    },
    async salvarAmbientes(obraId, lista: NovoAmbiente[], destino) {
      await esperar();
      const erro = validarAmbientes(lista);
      if (erro) throw new ErroDeRegra(mensagemErroAmbientes(erro));
      await banco.transaction('rw', [banco.ambientes, banco.fotos, banco.pendencias, banco.filaFotos], async () => {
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
        await banco.ambientes.bulkPut(lista.map((a) => ({ ...a, loja_id: LOJA_ID, obra_id: obraId })));
      });
    },

    async agendarVisita(obraId, v, id) {
      await esperar();
      const existente = id ? await banco.visitas.get(id) : undefined;
      const registro = existente
        ? { ...existente, tipo: v.tipo, data: v.data, hora: v.hora, montador_id: montadorParaTipo(v.tipo, v.montador_id), observacao: v.observacao }
        : novaVisitaRegistro(obraId, v, id);
      await validarConflito(registro);
      await banco.visitas.put(registro);
      return registro.id;
    },
    async excluirVisita(id) {
      await esperar();
      await banco.transaction('rw', [banco.visitas, banco.pendencias], async () => {
        await banco.pendencias.filter((p) => p.visita_id === id).modify({ visita_id: null });
        await banco.visitas.delete(id);
      });
    },
    async registrarVisitaFeita(d: DadosVisitaFeita) {
      await esperar();
      await banco.transaction('rw', [banco.visitas, banco.pendencias], async () => {
        const v = await banco.visitas.get(d.visitaId);
        if (!v) throw new ErroDeRegra('Esta visita não existe mais.');
        const feitaEm = agora();
        await banco.visitas.update(v.id, { feita: true, feita_em: feitaEm });
        for (const p of d.problemas) {
          await banco.pendencias.add({
            id: p.id ?? novoId(), loja_id: LOJA_ID, obra_id: v.obra_id, ambiente_id: p.ambiente_id, visita_id: v.id, tipo: p.tipo,
            descricao: p.descricao, tipo_texto: p.tipo_texto ?? '', resolucao: '', aberta_em: feitaEm, resolvida_em: null,
          });
        }
        if (d.proxima) {
          const nova = novaVisitaRegistro(v.obra_id, d.proxima);
          await validarConflito(nova);
          await banco.visitas.add(nova);
        }
      });
    },
    async novaPendencia(obraId, p: ProblemaRegistrado) {
      await esperar();
      await banco.pendencias.add({
        id: p.id ?? novoId(), tipo_texto: p.tipo_texto ?? '', resolucao: '', loja_id: LOJA_ID, obra_id: obraId, ambiente_id: p.ambiente_id, visita_id: null, tipo: p.tipo,
        descricao: p.descricao, aberta_em: agora(), resolvida_em: null,
      });
    },
    async resolverPendencia(id, resolucao = '') {
      await esperar();
      await banco.pendencias.update(id, { resolvida_em: agora(), resolucao });
    },
    async alterarPendencia(id, c) {
      await esperar();
      await banco.pendencias.update(id, c);
    },
    async excluirPendencia(id) {
      await esperar();
      await banco.pendencias.delete(id);
    },
    async reabrirPendencia(id) {
      await esperar();
      await banco.pendencias.update(id, { resolvida_em: null });
    },

    async adicionarFotos(obraId, ambienteId, legenda, arquivos: FotoParaEnviar[], vinculo?: VinculoPendencia) {
      const s = await sessao();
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
      await esperar();
      await banco.fotos.update(f.id, { ambiente_id: f.ambiente_id, legenda: f.legenda });
    },
    async excluirFoto(id) {
      await esperar();
      await banco.transaction('rw', [banco.fotos, banco.arquivos, banco.obras], async () => {
        const f = await banco.fotos.get(id);
        if (!f) return;
        await banco.arquivos.bulkDelete([f.caminho, f.caminho_mini]);
        await banco.fotos.delete(id);
        await atualizarCapa(f.obra_id);
      });
    },
    async urlDaFoto(f, miniatura) {
      const caminho = miniatura ? f.caminho_mini : f.caminho;
      const pronta = urls.get(caminho);
      if (pronta) return pronta;
      const a = await banco.arquivos.get(caminho);
      if (!a) return null;
      const url = URL.createObjectURL(a.blob);
      urls.set(caminho, url);
      return url;
    },
    reenviarFoto: reenviar,
    descartarFoto: descartar,

    async restaurarExemplo() {
      await esperar();
      await carregarExemplo();
    },
    async apagarTudo() {
      await esperar();
      await banco.transaction('rw', [banco.clientes, banco.montadores, banco.obras, banco.ambientes, banco.visitas, banco.pendencias, banco.fotos, banco.arquivos, banco.filaFotos], async () => {
        await Promise.all([banco.clientes, banco.montadores, banco.obras, banco.ambientes, banco.visitas, banco.pendencias, banco.fotos, banco.arquivos, banco.filaFotos].map((t) => t.clear()));
      });
    },
  };
}
