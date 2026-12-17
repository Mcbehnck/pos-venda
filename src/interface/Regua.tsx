import type { SituacaoEtapa } from '../dominio/visitas';
import { etapa, TOTAL_ETAPAS } from '../dominio/etapas';
import { dataDoCarimbo, formatarData, formatarDataHoraRelativa } from '../dominio/datas';
import { Icone } from './Icone';
import css from './regua.module.css';

function quando(s: SituacaoEtapa, hoje: string) {
  if (!s.visita) return null;
  if (s.estado === 'feita') {
    const data = s.visita.feita_em ? dataDoCarimbo(s.visita.feita_em) : s.visita.data;
    return `Realizada em ${formatarData(data)}`;
  }
  const data = formatarDataHoraRelativa(s.visita.data, s.visita.hora, hoje);
  return s.estado === 'atrasada' ? `Atrasada · ${data}` : `Agendada · ${data}`;
}

interface Props {
  situacao: readonly SituacaoEtapa[];
  hoje: string;
  atual: SituacaoEtapa['tipo'];
  onMarca: (s: SituacaoEtapa) => void;
}

export function Regua({ situacao, hoje, atual, onMarca }: Props) {
  return (
    <ol className={css.marcas}>
      {situacao.map((s) => {
        const e = etapa(s.tipo);
        const data = quando(s, hoje);
        return (
          <li key={s.tipo} className={css.item} data-estado={s.estado}>
            <button type="button" className={css.etapa} onClick={() => onMarca(s)}
              aria-current={s.tipo === atual && s.estado !== 'feita' ? 'step' : undefined}>
              <span className={css.marca} aria-hidden="true">
                {s.estado === 'feita' ? <Icone nome="feito" tamanho={16} espessura={3} /> : e.numero}
              </span>
              <span>
                <span className="so-leitor">Etapa {e.numero}. </span>
                {e.nome}
                {data ? <span className={css.quando}>{data}</span> : <span className="so-leitor">, sem visita. Agendar</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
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
