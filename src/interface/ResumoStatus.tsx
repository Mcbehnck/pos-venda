import { NOME_STATUS, ORDEM_STATUS, type Status } from '../dominio/status';
import css from './resumoStatus.module.css';

export function ResumoStatus({ contagem }: { contagem: Record<Status, number> }) {
  const segmentos = ORDEM_STATUS.filter((s) => contagem[s] > 0);
  const descricao = segmentos.map((s) => `${NOME_STATUS[s]}: ${contagem[s]}`).join(', ');
  return (
    <div className={css.barra} role="img" aria-label={descricao || 'Nenhuma obra'}>
      {segmentos.map((s) => (
        <span key={s} style={{ flexGrow: contagem[s], background: `var(--status-${s})` }} />
      ))}
      {segmentos.length === 0 && <span style={{ flexGrow: 1, background: 'var(--cor-superficie-2)' }} />}
    </div>
  );
}
