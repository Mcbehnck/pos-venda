/** Registra o service worker em produção: o app abre e funciona sem conexão. */
export function registrarServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js', { type: 'module' }).catch(() => undefined);
  });
}
