/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope;

// O app inteiro fica no aparelho: abre sem conexão.
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')));

self.addEventListener('message', (e) => {
  if (e.data !== 'atualizar') return;
  // A ativação remove o cache anterior, que outra aba pode estar usando.
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (abas) => {
    if (abas.length > 1) e.source?.postMessage('outras-abas');
    else await self.skipWaiting();
  }));
});
