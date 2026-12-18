import { useSyncExternalStore } from 'react';

export type PreferenciaTema = 'claro' | 'escuro' | 'sistema';
export type Tema = 'claro' | 'escuro';

const CHAVE = 'esquadro-tema';
const consulta = () => window.matchMedia('(prefers-color-scheme: dark)');
const ouvintes = new Set<() => void>();

export function preferenciaTema(): PreferenciaTema {
  try {
    const v = localStorage.getItem(CHAVE);
    return v === 'claro' || v === 'escuro' ? v : 'sistema';
  } catch {
    return 'sistema';
  }
}

export function temaAtual(): Tema {
  return document.documentElement.getAttribute('data-tema') === 'escuro' ? 'escuro' : 'claro';
}

function aplicar() {
  const p = preferenciaTema();
  const tema: Tema = p === 'sistema' ? (consulta().matches ? 'escuro' : 'claro') : p;
  document.documentElement.setAttribute('data-tema', tema);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'escuro' ? '#141517' : '#f6f6f4');
  ouvintes.forEach((o) => o());
}

export function definirTema(p: PreferenciaTema) {
  try {
    if (p === 'sistema') localStorage.removeItem(CHAVE);
    else localStorage.setItem(CHAVE, p);
  } catch {
    /* sem armazenamento: vale só nesta sessão */
  }
  aplicar();
}

export function iniciarTema() {
  aplicar();
  consulta().addEventListener('change', aplicar);
}

const assinar = (o: () => void) => {
  ouvintes.add(o);
  return () => ouvintes.delete(o);
};

export function useTema(): { tema: Tema; preferencia: PreferenciaTema } {
  const tema = useSyncExternalStore(assinar, temaAtual);
  const preferencia = useSyncExternalStore(assinar, preferenciaTema);
  return { tema, preferencia };
}
