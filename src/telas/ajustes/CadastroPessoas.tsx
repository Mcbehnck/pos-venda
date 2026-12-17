import { useMemo, useState } from 'react';
import type { Cliente, Id, Montador } from '../../dominio/tipos';
import { mascararTelefone, telefoneCompleto } from '../../dominio/mascaras';
import { combina } from '../../dominio/texto';
import { novoId } from '../../dominio/ids';
import { confirmacaoExcluirMontador, podeExcluirCliente } from '../../dominio/exclusao';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { repo } from '../../app/repositorio';
import { useAvisos } from '../../app/avisos';
import { useSessaoAtiva } from '../../app/sessao';
import { useComputador } from '../../app/tela';
import { Campo } from '../../interface/Campo';
import { Botao } from '../../interface/Botao';
import { Janela } from '../../interface/Janela';
import { Confirmacao } from '../../interface/Confirmacao';
import { Icone } from '../../interface/Icone';
import { Esqueleto, Vazio } from '../../interface/EstadoLista';
import { CamposEndereco, ENDERECO_VAZIO, enderecoDe } from '../CamposEndereco';
import { Pagina } from '../Pagina';
import { useSalvar } from '../salvar';
import css from './ajustes.module.css';
import cssForm from '../formulario.module.css';

type Pessoa = Cliente | Montador;
type Tipo = 'cliente' | 'montador';

const TEXTOS = {
  cliente: { titulo: 'Clientes', um: 'cliente', novo: 'Novo cliente', editar: 'Editar cliente', vazio: 'Nenhum cliente cadastrado. Os clientes também são criados em Nova obra.', salvo: 'Cliente salvo.', excluido: 'Cliente excluído.' },
  montador: { titulo: 'Montadores', um: 'montador', novo: 'Novo montador', editar: 'Editar montador', vazio: 'Nenhum montador cadastrado.', salvo: 'Montador salvo.', excluido: 'Montador excluído.' },
} as const;

function Formulario({ tipo, pessoa, onFechar }: { tipo: Tipo; pessoa: Pessoa; onFechar: () => void }) {
  const dados = useDadosLoja()!;
  const avisar = useAvisos();
  const computador = useComputador();
  const { salvando, erro, salvar } = useSalvar();
  const [p, setP] = useState<Pessoa>(pessoa);
  const [erroNome, setErroNome] = useState<string | null>(null);
  const [excluir, setExcluir] = useState(false);
  const existe = tipo === 'cliente' ? dados.cliente.has(pessoa.id) : dados.montador.has(pessoa.id);
  const t = TEXTOS[tipo];

  async function gravar() {
    if (!p.nome.trim()) {
      setErroNome(`Digite o nome do ${t.um}.`);
      return;
    }
    const final = { ...p, nome: p.nome.trim() };
    const ok = await salvar(() => (tipo === 'cliente' ? repo.salvarCliente(final) : repo.salvarMontador(final)));
    if (ok) {
      avisar(t.salvo);
      onFechar();
    }
  }

  let confirmacao: { pode: boolean; texto: string } = { pode: true, texto: '' };
  if (tipo === 'cliente') {
    const r = podeExcluirCliente(p.nome, dados.obrasDoCliente.get(p.id) ?? 0);
    confirmacao = { pode: r.permitido, texto: r.mensagem };
  } else {
    const ambs = [...dados.ambientesDaObra.values()].flat().filter((a) => a.montador_id === p.id).length;
    const vis = dados.visitas.filter((v) => v.montador_id === p.id).length;
    confirmacao = { pode: true, texto: confirmacaoExcluirMontador(p.nome, ambs, vis) };
  }

  return (
    <Janela
      titulo={existe ? t.editar : t.novo}
      onFechar={onFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={gravar} salvando={salvando}>
            Salvar
          </Botao>
        </>
      }
    >
      <div className={css.formulario}>
        <Campo rotulo="Nome" valor={p.nome} onMudar={(v) => (setP({ ...p, nome: v }), setErroNome(null))} erro={erroNome} {...(computador && !existe ? { 'data-foco-inicial': true } : {})} />
        <div className={cssForm.lado}>
          <Campo rotulo="CPF" mascara="cpf" valor={p.cpf} onMudar={(v) => setP({ ...p, cpf: v })} />
          <Campo rotulo="Telefone" mascara="telefone" type="tel" valor={p.telefone} onMudar={(v) => setP({ ...p, telefone: v })} />
        </div>
        <Campo rotulo="E-mail" type="email" inputMode="email" valor={p.email} onMudar={(v) => setP({ ...p, email: v })} />
        <CamposEndereco valor={enderecoDe(p)} onMudar={(e) => setP({ ...p, ...e })} />
        {erro && (
          <p role="alert" className={cssForm.erroGeral}>
            {erro}
          </p>
        )}
        {existe && (
          <div>
            <Botao variante="perigo" icone="lixeira" onClick={() => setExcluir(true)}>
              Excluir {t.um}
            </Botao>
          </div>
        )}
      </div>
      {excluir &&
        (confirmacao.pode ? (
          <Confirmacao
            titulo={`Excluir ${t.um}`}
            confirmar={`Excluir ${t.um}`}
            perigo
            onFechar={() => setExcluir(false)}
            onConfirmar={async () => {
              await (tipo === 'cliente' ? repo.excluirCliente(p.id) : repo.excluirMontador(p.id));
              avisar(t.excluido);
              onFechar();
            }}
          >
            <p>{confirmacao.texto}</p>
          </Confirmacao>
        ) : (
          <Janela titulo="Não dá para excluir" formato="alerta" onFechar={() => setExcluir(false)} rodape={<Botao variante="principal" onClick={() => setExcluir(false)} data-foco-inicial>Entendi</Botao>}>
            <p>{confirmacao.texto}</p>
          </Janela>
        ))}
    </Janela>
  );
}

export function CadastroPessoas({ tipo }: { tipo: Tipo }) {
  const computador = useComputador();
  const dados = useDadosLoja();
  const { loja } = useSessaoAtiva();
  const [busca, setBusca] = useState('');
  const [editando, setEditando] = useState<Pessoa | null>(null);
  const t = TEXTOS[tipo];

  const obrasPorMontador = useMemo(() => {
    const m = new Map<Id, number>();
    if (!dados) return m;
    for (const [obraId, ambs] of dados.ambientesDaObra) {
      void obraId;
      for (const id of new Set(ambs.map((a) => a.montador_id).filter(Boolean))) m.set(id!, (m.get(id!) ?? 0) + 1);
    }
    return m;
  }, [dados]);

  const pessoas: Pessoa[] = dados ? (tipo === 'cliente' ? dados.clientes : dados.montadores) : [];
  const lista = pessoas.filter((p) => combina(busca, [p.nome, p.telefone, p.cpf, p.email]));
  const novo = (): Pessoa => ({ id: novoId(), loja_id: loja.id, nome: '', cpf: '', telefone: '', email: '', ...ENDERECO_VAZIO });
  const qtd = (p: Pessoa) => (tipo === 'cliente' ? dados?.obrasDoCliente.get(p.id) ?? 0 : obrasPorMontador.get(p.id) ?? 0);

  return (
    <Pagina
      titulo={t.titulo}
      voltar={computador ? undefined : '/ajustes'}
      largura={computador ? 'ampla' : 'normal'}
      acoes={
        <Botao variante="principal" compacto icone="mais" onClick={() => setEditando(novo())}>
          {computador ? t.novo : 'Novo'}
        </Botao>
      }
    >
      <Campo rotulo={`Buscar ${t.um}`} rotuloOculto icone="buscar" type="search" placeholder="Nome, telefone, CPF ou e-mail" valor={busca} onMudar={setBusca} />
      <p className={css.resultado} aria-live="polite">
        {dados && busca.trim() && `${lista.length} de ${pessoas.length} ${pessoas.length === 1 ? t.um : t.titulo.toLowerCase()}`}
      </p>
      {!dados ? (
        <Esqueleto linhas={5} altura={64} />
      ) : pessoas.length === 0 ? (
        <Vazio texto={t.vazio} />
      ) : lista.length === 0 ? (
        <Vazio texto={`Nada encontrado para "${busca}".`} />
      ) : (
        <div className={css.listaPessoas}>
          <div className={css.colunas} aria-hidden="true">
            <span>Nome</span><span>Telefone</span><span>E-mail</span><span>Obras</span>
          </div>
          <ul className={css.lista}>
            {lista.map((p) => (
              <li key={p.id}>
                <button type="button" className={css.linhaCadastro} onClick={() => setEditando(p)}>
                  <span className={css.textos}>
                    <span className={css.nome}>{p.nome}</span>
                    <span className={css.detalhe}>{telefoneCompleto(p.telefone) ? mascararTelefone(p.telefone) : p.telefone || 'Sem telefone'}</span>
                    <span className={css.emailPessoa}>{p.email || 'Sem e-mail'}</span>
                  </span>
                  <span className={css.contagem}>{qtd(p) === 1 ? '1 obra' : `${qtd(p)} obras`}</span>
                  <Icone nome="avancar" tamanho={20} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {editando && <Formulario tipo={tipo} pessoa={editando} onFechar={() => setEditando(null)} />}
    </Pagina>
  );
}
