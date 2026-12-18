import { useEffect, useRef, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { BotaoIcone } from '../interface/Botao';
import { BarraConexao } from '../interface/BarraConexao';
import { useAcoes } from './acoes';
import css from './pagina.module.css';

let primeiraTela = true;

interface Props {
  titulo: string;
  selo?: ReactNode;
  /** título visível só no computador; no celular o topo mostra outro conteúdo (ex.: logo) */
  topoCelular?: ReactNode;
  abertura?: { data: string; saudacao: string };
  voltar?: string | (() => void);
  acoes?: ReactNode;
  children: ReactNode;
  /** ampla: como larga no celular; no computador ocupa toda a largura, com margens. */
  largura?: 'normal' | 'larga' | 'ampla' | 'total' | 'coluna';
  semBusca?: boolean;
}

/** Página dentro da moldura: topo com título e Buscar (celular), título grande (computador). Foco no título ao trocar de tela. */
export function Pagina({ titulo, selo, topoCelular, abertura, voltar, acoes, children, largura = 'normal', semBusca }: Props) {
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

  return (
    <div className={css.pagina} data-largura={largura}>
      <header className={css.topo} data-abertura={abertura ? true : undefined}>
        {aoVoltar && <BotaoIcone icone="voltar" rotulo="Voltar" onClick={aoVoltar} className={css.voltar} />}
        <div className={css.titulos} data-selo={selo ? true : undefined}>
          {topoCelular && <div className={css.topoCelular}>{topoCelular}</div>}
          <h1 ref={h1} tabIndex={-1} className={[css.titulo, topoCelular ? css.tituloSoComputador : ''].join(' ')}>
            {abertura?.saudacao ?? titulo}
          </h1>
          {abertura && <p className={css.data}>{abertura.data}</p>}
          {selo}
        </div>
        <div className={css.acoes}>
          {acoes}
          {!semBusca && <BotaoIcone icone="buscar" rotulo="Buscar obra" onClick={abrirBusca} className={css.buscar} />}
        </div>
      </header>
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
