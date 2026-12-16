import { iniciais } from '../dominio/texto';
import css from './diversos.module.css';

export function Avatar({ nome, cor, tamanho = 36 }: { nome: string; cor: number; tamanho?: number }) {
  return (
    <span className={css.avatar} style={{ width: tamanho, height: tamanho, background: `var(--avatar-${cor % 8})` }} aria-hidden="true">
      {iniciais(nome)}
    </span>
  );
}
