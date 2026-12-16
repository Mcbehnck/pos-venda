import { useSyncExternalStore } from 'react';

function assinar(o: () => void) {
  window.addEventListener('online', o);
  window.addEventListener('offline', o);
  return () => {
    window.removeEventListener('online', o);
    window.removeEventListener('offline', o);
  };
}

export const useConectado = () => useSyncExternalStore(assinar, () => navigator.onLine);
