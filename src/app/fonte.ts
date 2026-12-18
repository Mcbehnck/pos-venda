import { useSyncExternalStore } from 'react';

export type PreferenciaFonte = 'esquadro' | 'inter' | 'source' | 'plex' | 'comic';

const CHAVE = 'topus-fonte';
const evento = new EventTarget();

export const FONTES: { valor: PreferenciaFonte; rotulo: string; css: string }[] = [
  { valor: 'esquadro', rotulo: 'Esquadro / Atkinson', css: "'Esquadro Sans', system-ui, sans-serif" },
  { valor: 'inter', rotulo: 'Inter', css: "'Inter', 'Segoe UI', sans-serif" },
  { valor: 'source', rotulo: 'Source Sans 3', css: "'Source Sans 3', 'Segoe UI', sans-serif" },
  { valor: 'plex', rotulo: 'IBM Plex Sans', css: "'IBM Plex Sans', 'Segoe UI', sans-serif" },
  { valor: 'comic', rotulo: 'Comic Sans', css: "'Comic Sans MS', 'Comic Sans', cursive" },
];

function atual(): PreferenciaFonte {
  const valor = localStorage.getItem(CHAVE);
  return FONTES.some((f) => f.valor === valor) ? valor as PreferenciaFonte : 'esquadro';
}

function aplicar(valor: PreferenciaFonte) {
  document.documentElement.setAttribute('data-fonte', valor);
  const fonte = FONTES.find((f) => f.valor === valor)!.css;
  document.documentElement.style.setProperty('--fonte', fonte, 'important');
}

export function iniciarFonte() { aplicar(atual()); }

export function definirFonte(valor: PreferenciaFonte) {
  localStorage.setItem(CHAVE, valor);
  aplicar(valor);
  evento.dispatchEvent(new Event('mudou'));
}

export function useFonte() {
  return useSyncExternalStore((onChange) => {
    evento.addEventListener('mudou', onChange);
    return () => evento.removeEventListener('mudou', onChange);
  }, atual, atual);
}
