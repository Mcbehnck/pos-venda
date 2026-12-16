import type { Visita } from '../dominio/tipos';
import { HORARIOS, ocupacao } from '../dominio/agenda';
import css from './ocupacao.module.css';

/** Ocupação 07h–19h: uma casa por horário de 30 min; ocupada em --cor-texto-2 (não é status). */
export function Ocupacao({ visitas }: { visitas: readonly Visita[] }) {
  const casas = ocupacao(visitas);
  const n = casas.filter(Boolean).length;
  return (
    <span className={css.faixa} role="img" aria-label={n === 0 ? 'Livre o dia todo' : `${n} de ${HORARIOS.length} horários ocupados`}>
      {casas.map((o, i) => (
        <span key={HORARIOS[i]} className={css.casa} data-ocupada={o || undefined} data-hora-cheia={HORARIOS[i]!.endsWith(':00') || undefined} />
      ))}
    </span>
  );
}
