import { useState } from 'react';
import { contarOpcoes, aplicarFiltros, FILTROS_PADRAO, NOME_ORDEM, NOME_PROXIMA, SEM_MONTADOR, type Filtros, type FiltroProxima, type Ordem } from '../../dominio/filtros';
import { NOME_STATUS, ORDEM_STATUS } from '../../dominio/status';
import type { DadosLoja } from '../../dados/consultas/dadosLoja';
import { Janela } from '../../interface/Janela';
import { Botao } from '../../interface/Botao';
import { IconeStatus } from '../../interface/Status';
import { Icone } from '../../interface/Icone';
import css from './obras.module.css';

interface Props {
  dados: DadosLoja;
  filtros: Filtros;
  busca: string;
  hoje: string;
  aplicar: (f: Filtros) => void;
  onFechar: () => void;
}

function Indicador({ marcado }: { marcado: boolean }) {
  return (
    <span className={css.indicador} aria-hidden="true">
      {marcado && (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12l5 5 9-10" />
        </svg>
      )}
    </span>
  );
}

const alternar = <T,>(lista: T[], v: T) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);

/** Filtros: página no celular, painel lateral no computador. Cada opção mostra quantas obras sobram. */
export default function PainelFiltros({ dados, filtros, busca, hoje, aplicar, onFechar }: Props) {
  const [f, setF] = useState<Filtros>(filtros);
  const c = contarOpcoes(dados.resumos, f, busca, hoje);
  const total = aplicarFiltros(dados.resumos, f, busca, hoje).length;
  const cidades = [...c.cidades.keys()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  for (const x of f.cidades) if (!cidades.includes(x)) cidades.push(x);

  const opcao = (papel: 'radio' | 'checkbox', marcado: boolean, rotulo: React.ReactNode, contagem: number | null, aoTocar: () => void, chave: string) => {
    const botao = (
      <button key={chave} type="button" role={papel} aria-checked={marcado} className={css.opcaoFiltro} onClick={aoTocar}>
        {papel === 'checkbox' && <Indicador marcado={marcado} />}
        <span className={css.rotuloFiltro}>{rotulo}</span>
        {contagem !== null && <span className={css.contagemFiltro}>{contagem}</span>}
        {papel === 'radio' && <span className={css.marcaRadio}>{marcado && <Icone nome="feito" tamanho={20} />}</span>}
      </button>
    );
    return papel === 'radio' ? botao : <li key={chave}>{botao}</li>;
  };

  return (
    <Janela
      titulo="Filtros"
      onFechar={onFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={() => setF({ ...FILTROS_PADRAO })}>
            Limpar
          </Botao>
          <Botao
            variante="principal"
            onClick={() => {
              aplicar(f);
              onFechar();
            }}
          >
            {total === 1 ? 'Ver 1 obra' : `Ver ${total} obras`}
          </Botao>
        </>
      }
    >
      <section className={css.secaoFiltro} aria-labelledby="f-ordem">
        <h3 id="f-ordem">Ordenar por</h3>
        <div role="radiogroup" aria-labelledby="f-ordem">
          {(Object.keys(NOME_ORDEM) as Ordem[]).map((o) => opcao('radio', f.ordem === o, NOME_ORDEM[o], null, () => setF({ ...f, ordem: o }), o))}
        </div>
      </section>
      <section className={css.secaoFiltro} aria-labelledby="f-proxima">
        <h3 id="f-proxima">Próxima visita</h3>
        <div role="radiogroup" aria-labelledby="f-proxima">
          {(Object.keys(NOME_PROXIMA) as FiltroProxima[]).map((p) => opcao('radio', f.proxima === p, NOME_PROXIMA[p], c.proxima[p], () => setF({ ...f, proxima: p }), p))}
        </div>
      </section>
      <section className={css.secaoFiltro} aria-labelledby="f-status">
        <h3 id="f-status">Status</h3>
        <ul>
          {ORDEM_STATUS.map((s) =>
            opcao(
              'checkbox',
              f.status.includes(s),
              <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                <IconeStatus status={s} /> {NOME_STATUS[s]}
              </span>,
              c.status[s],
              () => setF({ ...f, status: alternar(f.status, s) }),
              s,
            ),
          )}
        </ul>
      </section>
      <section className={css.secaoFiltro} aria-labelledby="f-montador">
        <h3 id="f-montador">Montador</h3>
        <ul>
          {dados.montadores.map((m) => opcao('checkbox', f.montadores.includes(m.id), m.nome, c.montadores.get(m.id) ?? 0, () => setF({ ...f, montadores: alternar(f.montadores, m.id) }), m.id))}
          {opcao('checkbox', f.montadores.includes(SEM_MONTADOR), 'Sem montador', c.montadores.get(SEM_MONTADOR) ?? 0, () => setF({ ...f, montadores: alternar(f.montadores, SEM_MONTADOR) }), SEM_MONTADOR)}
        </ul>
      </section>
      <section className={css.secaoFiltro} aria-labelledby="f-cidade">
        <h3 id="f-cidade">Cidade</h3>
        <ul>{cidades.map((x) => opcao('checkbox', f.cidades.includes(x), x, c.cidades.get(x) ?? 0, () => setF({ ...f, cidades: alternar(f.cidades, x) }), x))}</ul>
      </section>
    </Janela>
  );
}
