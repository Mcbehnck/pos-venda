import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import css from './obras.module.css';

export const LARGURA_LISTA_PADRAO = 520;
const MINIMA = 340;
const PASSO = 24;

/** Maior largura da lista: deixa pelo menos 520 px para a obra. */
function maxima(container: HTMLElement | null) {
  const total = container?.getBoundingClientRect().width ?? 1440;
  return Math.max(MINIMA, Math.min(900, total - 520));
}

export function limitarLargura(largura: number, container: HTMLElement | null) {
  return Math.round(Math.min(maxima(container), Math.max(MINIMA, largura)));
}

/** Margem entre a lista de obras e a obra: arrastar (ou setas do teclado) muda a largura da lista. */
export function Divisor({ largura, onMudar }: { largura: number; onMudar: (l: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const inicio = useRef<{ x: number; l: number } | null>(null);
  const container = () => ref.current?.parentElement ?? null;

  function descer(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    inicio.current = { x: e.clientX, l: largura };
  }
  function mover(e: PointerEvent<HTMLDivElement>) {
    if (!inicio.current) return;
    onMudar(limitarLargura(inicio.current.l + e.clientX - inicio.current.x, container()));
  }
  function soltar() {
    if (!inicio.current) return;
    inicio.current = null;
  }
  function tecla(e: KeyboardEvent<HTMLDivElement>) {
    const mapa: Record<string, number> = { ArrowLeft: largura - PASSO, ArrowRight: largura + PASSO, Home: MINIMA, End: maxima(container()) };
    if (!(e.key in mapa)) return;
    e.preventDefault();
    onMudar(limitarLargura(mapa[e.key] ?? largura, container()));
  }

  return (
    <div
      ref={ref}
      className={css.divisor}
      role="separator"
      aria-orientation="vertical"
      aria-label="Largura da lista de obras"
      aria-valuemin={MINIMA}
      aria-valuemax={maxima(container())}
      aria-valuenow={largura}
      tabIndex={0}
      title="Arraste para mudar a largura da lista. Toque duplo volta ao padrão."
      onPointerDown={descer}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onKeyDown={tecla}
      onDoubleClick={() => {
        onMudar(limitarLargura(LARGURA_LISTA_PADRAO, container()));
      }}
    />
  );
}
