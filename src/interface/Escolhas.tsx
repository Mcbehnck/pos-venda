import { useId, type ReactNode } from 'react';
import css from './diversos.module.css';

/** Interruptor liga/desliga (role switch). */
export function Interruptor({ rotulo, ligado, onMudar, detalhe }: { rotulo: string; ligado: boolean; onMudar: (v: boolean) => void; detalhe?: string }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} className={css.interruptor} onClick={() => onMudar(!ligado)}>
      <span className={css.interruptorTextos}>
        <span>{rotulo}</span>
        {detalhe && <span className={css.detalhe}>{detalhe}</span>}
      </span>
      <span className={css.trilho} aria-hidden="true">
        <span className={css.bolinha} />
      </span>
    </button>
  );
}

/** Escolha única em botões lado a lado (ex.: Sim / Não, tema). */
export function Segmentado<T extends string>({ rotulo, opcoes, valor, onMudar }: { rotulo: string; opcoes: readonly { valor: T; rotulo: string }[]; valor: T | null; onMudar: (v: T) => void }) {
  const id = useId();
  return (
    <div className={css.segmentadoCampo}>
      <span id={id} className={css.rotulo}>
        {rotulo}
      </span>
      <div role="radiogroup" aria-labelledby={id} className={css.segmentado}>
        {opcoes.map((o) => (
          <button key={o.valor} type="button" role="radio" aria-checked={o.valor === valor} className={css.segmento} onClick={() => onMudar(o.valor)}>
            {o.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Fichas roláveis na horizontal (filtro por ambiente, tipos sugeridos). */
export function Fichas({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={rotulo} className={[css.fichas, 'rolagem-oculta'].join(' ')}>
      {children}
    </div>
  );
}

export function Ficha({ ativa, onClick, children, contagem }: { ativa?: boolean; onClick: () => void; children: ReactNode; contagem?: number }) {
  return (
    <button type="button" className={css.ficha} aria-pressed={ativa} onClick={onClick}>
      {children}
      {contagem !== undefined && <span className={css.fichaContagem}>{contagem}</span>}
    </button>
  );
}

/** Caixa de marcar própria, 44 px. */
export function Marcar({ rotulo, marcado, onMudar, detalhe }: { rotulo: string; marcado: boolean; onMudar: (v: boolean) => void; detalhe?: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={marcado} className={css.marcar} onClick={() => onMudar(!marcado)}>
      <span className={css.caixinha} aria-hidden="true">
        {marcado && (
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5 9-10" />
          </svg>
        )}
      </span>
      <span className={css.interruptorTextos}>
        <span>{rotulo}</span>
        {detalhe && <span className={css.detalhe}>{detalhe}</span>}
      </span>
    </button>
  );
}
