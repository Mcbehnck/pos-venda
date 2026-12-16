import { useSyncExternalStore } from 'react';

export type Tela = 'celular' | 'computador' | 'largo';

const mqComputador = () => window.matchMedia('(min-width: 900px)');
const mqLargo = () => window.matchMedia('(min-width: 1280px)');

function atual(): Tela {
  if (mqLargo().matches) return 'largo';
  return mqComputador().matches ? 'computador' : 'celular';
}

function assinar(o: () => void) {
  const a = mqComputador();
  const b = mqLargo();
  a.addEventListener('change', o);
  b.addEventListener('change', o);
  return () => {
    a.removeEventListener('change', o);
    b.removeEventListener('change', o);
  };
}

/** Faixa de tela atual: celular (< 900 px), computador (900–1279 px), largo (≥ 1280 px). */
export const useTela = (): Tela => useSyncExternalStore(assinar, atual);
export const useComputador = () => useTela() !== 'celular';

const mqMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)');
export const movimentoReduzido = () => mqMovimento().matches;
