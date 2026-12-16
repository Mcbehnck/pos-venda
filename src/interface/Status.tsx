import type { Status } from '../dominio/status';
import { NOME_STATUS } from '../dominio/status';
import { Icone, type NomeIcone } from './Icone';
import css from './status.module.css';

export const ICONE_STATUS: Record<Status, NomeIcone> = {
  aguardando_vistoria: 'relogio',
  em_producao: 'fabrica',
  obra_com_pendencia: 'alerta',
  liberada: 'cadeado',
  em_montagem: 'chave',
  assistencia: 'ferramenta',
  concluida: 'marca',
};

/** Selo de status: ícone + nome, cor só no ícone e no filete (texto sempre em --cor-texto). */
export function SeloStatus({ status, compacto }: { status: Status; compacto?: boolean }) {
  return (
    <span className={[css.selo, compacto ? css.compacto : ''].join(' ')} style={{ '--cor-status': `var(--status-${status})` } as React.CSSProperties}>
      <Icone nome={ICONE_STATUS[status]} tamanho={compacto ? 14 : 16} className={css.icone} />
      {NOME_STATUS[status]}
    </span>
  );
}

export function IconeStatus({ status, tamanho = 18 }: { status: Status; tamanho?: number }) {
  return <Icone nome={ICONE_STATUS[status]} tamanho={tamanho} style={{ color: `var(--status-${status})` }} />;
}
