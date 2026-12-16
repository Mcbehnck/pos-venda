import type { ReactNode } from 'react';
import css from './diversos.module.css';

export function Esqueleto({ linhas = 6, altura = 72 }: { linhas?: number; altura?: number }) {
  return (
    <div aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className={css.esqueleto} style={{ height: altura }} />
      ))}
    </div>
  );
}

/** Lista vazia: o que é + como começar. */
export function Vazio({ texto, acao }: { texto: string; acao?: ReactNode }) {
  return (
    <div className={css.vazio}>
      <p>{texto}</p>
      {acao}
    </div>
  );
}
