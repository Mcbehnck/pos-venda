import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { BotaoIcone } from '../interface/Botao';
import { Icone } from '../interface/Icone';
import { BarraConexao } from '../interface/BarraConexao';
import { useAcoes } from './acoes';
import css from './pagina.module.css';

let primeiraTela = true;

interface Props {
  titulo: string;
  selo?: ReactNode;
  abertura?: { data: string; saudacao: string };
  voltar?: string | (() => void);
  acoes?: ReactNode;
  /** barra de ações: [Filtrar] só ícone, só onde precisa */
  /** pesquisa da própria página (filtra a lista); sem isso, abre a busca global */
  buscaLocal?: { valor: string; onMudar: (v: string) => void; placeholder: string; rotulo: string };
  filtrar?: { rotulo: string; onClick: () => void; ativo?: boolean };
  /** barra de ações: [Adicionar] só ícone; `para` navega, `onClick` abre painel */
  adicionar?: { rotulo: string; para?: string; onClick?: () => void };
  children: ReactNode;
  /** ampla: como larga no celular; no computador ocupa toda a largura, com margens. */
  largura?: 'normal' | 'larga' | 'ampla' | 'total' | 'coluna';
  semBusca?: boolean;
}

/** Página dentro da moldura: topo com título e Buscar (celular), título grande (computador). Foco no título ao trocar de tela. */
export function Pagina({ titulo, selo, abertura, voltar, acoes, buscaLocal, filtrar, adicionar, children, largura = 'normal', semBusca }: Props) {
  const navigate = useNavigate();
  const { abrirBusca } = useAcoes();
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = `${titulo} · Topus`;
    if (primeiraTela) {
      primeiraTela = false;
      return;
    }
    h1.current?.focus({ preventScroll: true });
  }, [titulo]);
  const aoVoltar = typeof voltar === 'string' ? () => navigate(voltar) : voltar;

  const temBarra = !semBusca || !!buscaLocal || !!filtrar || !!adicionar;

  return (
    <div className={css.pagina} data-largura={largura}>
      <header className={css.topo} data-abertura={abertura ? true : undefined} data-titulo={abertura || aoVoltar || selo ? 'visivel' : undefined}>
        {aoVoltar && <BotaoIcone icone="voltar" rotulo="Voltar" onClick={aoVoltar} className={css.voltar} />}
        <div className={css.titulos} data-selo={selo ? true : undefined}>
          <h1 ref={h1} tabIndex={-1} className={css.titulo}>
            {abertura?.saudacao ?? titulo}
          </h1>
          {abertura && <p className={css.data}>{abertura.data}</p>}
          {selo}
        </div>
        {!temBarra && acoes && <div className={css.acoes}>{acoes}</div>}
      </header>
      {temBarra && (
        <div className={css.barra}>
          {buscaLocal && (
            <label className={css.busca} data-campo>
              <Icone nome="buscar" tamanho={20} />
              <input type="search" value={buscaLocal.valor} onChange={(e) => buscaLocal.onMudar(e.target.value)} placeholder={buscaLocal.placeholder} aria-label={buscaLocal.rotulo} />
            </label>
          )}
          {!semBusca && !buscaLocal && (
            <button type="button" className={css.busca} onClick={abrirBusca} title="Buscar (Ctrl K)">
              <Icone nome="buscar" tamanho={20} />
              <span>Buscar obra, cliente ou montador</span>
            </button>
          )}
          <div className={css.acoes}>
            {acoes}
            {filtrar && (
              <button type="button" className={css.icone} onClick={filtrar.onClick} aria-label={filtrar.rotulo} title={filtrar.rotulo} data-ativo={filtrar.ativo || undefined}>
                <Icone nome="filtro" tamanho={20} />
              </button>
            )}
            {adicionar &&
              (adicionar.para ? (
                <Link to={adicionar.para} className={css.adicionar} aria-label={adicionar.rotulo} title={adicionar.rotulo}>
                  <Icone nome="mais" tamanho={20} />
                </Link>
              ) : (
                <button type="button" className={css.adicionar} onClick={adicionar.onClick} aria-label={adicionar.rotulo} title={adicionar.rotulo}>
                  <Icone nome="mais" tamanho={20} />
                </button>
              ))}
          </div>
        </div>
      )}
      <div className={css.conexao}>
        <BarraConexao />
      </div>
      <div className={css.corpo}>{children}</div>
    </div>
  );
}

/** Seção com título e ação opcional. */
export function Secao({ titulo, acao, children, id, contagem }: { titulo: string; acao?: ReactNode; children: ReactNode; id?: string; contagem?: number }) {
  return (
    <section className={css.secao} aria-labelledby={id ? `${id}-titulo` : undefined} id={id}>
      <div className={css.secaoTopo}>
        <h2 id={id ? `${id}-titulo` : undefined} className={css.secaoTitulo}>
          {titulo}
          {contagem !== undefined && <span className={css.secaoContagem}> {contagem}</span>}
        </h2>
        {acao}
      </div>
      {children}
    </section>
  );
}
