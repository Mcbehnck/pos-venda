import type { SituacaoEtapa } from '../dominio/visitas';
import { ETAPAS, TOTAL_ETAPAS } from '../dominio/etapas';
import { formatarDataHoraRelativa, formatarDataRelativa } from '../dominio/datas';
import { Icone } from './Icone';
import css from './regua.module.css';

const NOME_ESTADO = {
  feita: 'feita',
  hoje: 'hoje',
  atrasada: 'atrasada',
  agendada: 'agendada',
  sem_visita: 'sem visita',
} as const;

/** Etapa em destaque: a da próxima visita; sem próxima, a última feita; sem nada, a 1. */
export function etapaAtual(situacao: readonly SituacaoEtapa[]): number {
  const comVisita = situacao.findIndex((s) => s.estado === 'atrasada' || s.estado === 'hoje' || s.estado === 'agendada');
  if (comVisita >= 0) return comVisita;
  let ultima = -1;
  situacao.forEach((s, i) => {
    if (s.estado === 'feita') ultima = i;
  });
  return Math.max(0, ultima);
}

function quando(s: SituacaoEtapa, hoje: string): string {
  if (!s.visita) return 'sem visita';
  if (s.estado === 'feita') return `feita ${formatarDataRelativa(s.visita.data, hoje).toLowerCase()}`;
  return formatarDataHoraRelativa(s.visita.data, s.visita.hora, hoje).replace(/^Hoje/, 'hoje').replace(/^Amanhã/, 'amanhã').replace(/^Ontem/, 'ontem');
}

interface Props {
  situacao: readonly SituacaoEtapa[];
  hoje: string;
  /** toque numa marca: sem visita agenda aquele tipo; com visita abre a visita */
  onMarca?: (s: SituacaoEtapa) => void;
  completa?: boolean;
}

/** Régua de etapas, a assinatura do produto. Lista ordenada com o estado de cada etapa em texto. */
export function Regua({ situacao, hoje, onMarca, completa }: Props) {
  const atual = etapaAtual(situacao);
  const sAtual = situacao[atual]!;
  return (
    <div className={[css.regua, completa ? css.completa : ''].join(' ')}>
      <ol className={css.marcas}>
        {situacao.map((s, i) => {
          const e = ETAPAS[i]!;
          const rotulo = `Etapa ${e.numero}, ${e.nome}: ${NOME_ESTADO[s.estado]}${s.visita && s.estado !== 'sem_visita' ? `, ${quando(s, hoje)}` : ''}`;
          return (
            <li key={e.tipo} className={css.item} data-estado={s.estado} data-atual={i === atual || undefined}>
              <button type="button" className={css.marca} aria-label={rotulo} onClick={onMarca ? () => onMarca(s) : undefined} disabled={!onMarca}>
                {s.estado === 'feita' ? <Icone nome="feito" tamanho={16} espessura={3} /> : s.estado === 'atrasada' ? <Icone nome="alerta" tamanho={16} /> : e.numero}
              </button>
              <span className={css.nome} aria-hidden="true">
                <span className={css.nomeEtapa}>{e.curto}</span>
                <span className={css.quando}>{s.estado === 'sem_visita' ? '—' : quando(s, hoje)}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className={css.linhaAtual} aria-hidden="true">
        <span className={css.forte}>
          Etapa {atual + 1} de {TOTAL_ETAPAS}
        </span>{' '}
        · {ETAPAS[atual]!.curto} · <span data-estado={sAtual.estado}>{quando(sAtual, hoje)}</span>
      </p>
    </div>
  );
}

/** Régua compacta da lista de obras: 6 traços de 4 px. */
export function ReguaCompacta({ situacao }: { situacao: readonly SituacaoEtapa[] }) {
  const feitas = situacao.filter((s) => s.estado === 'feita').length;
  return (
    <span className={css.compacta} role="img" aria-label={`${feitas} de ${TOTAL_ETAPAS} etapas feitas`}>
      {situacao.map((s) => (
        <span key={s.tipo} className={css.traco} data-estado={s.estado} />
      ))}
    </span>
  );
}
