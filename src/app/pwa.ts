import { useSyncExternalStore } from 'react';

type Estado = 'inicial' | 'verificando' | 'atual' | 'pronta' | 'ativando' | 'abas' | 'erro' | 'indisponivel';
let estado: Estado = 'inicial';
const ouvintes = new Set<() => void>();
function definir(valor: Estado) {
  estado = valor;
  ouvintes.forEach((ouvir) => ouvir());
}
const lerEstado = () => estado;
function assinar(ouvir: () => void) {
  ouvintes.add(ouvir);
  return () => { ouvintes.delete(ouvir); };
}
export function useAtualizacao() {
  return useSyncExternalStore(assinar, lerEstado);
}

let registro: ServiceWorkerRegistration | undefined;
let interagiu = false;
let trocou = false;
let manual = false;
let prazo: number | undefined;

function podeRecarregar() {
  return document.visibilityState === 'visible' && (!interagiu || manual);
}

function concluir() {
  window.clearTimeout(prazo);
  if (podeRecarregar()) location.reload();
  else definir('pronta');
}

export function aplicarAtualizacao(confirmada = true) {
  manual = confirmada;
  if (trocou) return concluir();
  if (!registro?.waiting) return definir('erro');
  definir('ativando');
  prazo = window.setTimeout(() => {
    manual = false;
    definir('erro');
  }, 15000);
  registro.waiting.postMessage('atualizar');
}

function instalada() {
  if (!registro?.waiting || !navigator.serviceWorker.controller) return definir('atual');
  if (podeRecarregar()) aplicarAtualizacao(false);
  else definir('pronta');
}

let acompanhado: ServiceWorker | undefined;
function acompanhar() {
  const worker = registro?.installing;
  if (!worker || worker === acompanhado) return;
  acompanhado = worker;
  definir('verificando');
  worker.addEventListener('statechange', () => {
    if (worker.state === 'installed') instalada();
    if (worker.state === 'redundant' && estado === 'verificando') definir('erro');
  });
}

export async function verificarAtualizacoes() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return definir('indisponivel');
  if (estado === 'verificando' || estado === 'ativando') return;
  if (trocou) return concluir();
  if (registro?.waiting) return instalada();
  definir('verificando');
  try {
    if (!registro) {
      registro = await navigator.serviceWorker.register('/sw.js', { type: 'module', updateViaCache: 'none' });
      registro.addEventListener('updatefound', acompanhar);
      if (registro.installing) return acompanhar();
      if (registro.waiting) return instalada();
    }
    await registro.update();
    if (!registro.installing && lerEstado() === 'verificando') instalada();
  } catch {
    definir('erro');
  }
}

export function registrarServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  // Uma interação pode iniciar um rascunho ou captura que ainda não chegou ao Dexie.
  for (const evento of ['pointerdown', 'keydown', 'input', 'change', 'click']) {
    document.addEventListener(evento, () => { interagiu = true; manual = false; }, true);
  }
  const jaControlada = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!jaControlada || trocou || !navigator.serviceWorker.controller) return;
    trocou = true;
    concluir();
  });
  navigator.serviceWorker.addEventListener('message', ({ data }) => {
    if (data === 'outras-abas' && estado === 'ativando') {
      window.clearTimeout(prazo);
      manual = false;
      definir('abas');
    }
  });
  window.addEventListener('load', verificarAtualizacoes);
  window.addEventListener('online', verificarAtualizacoes);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void verificarAtualizacoes();
  });
}
