import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/atkinson-hyperlegible-next/latin-400.css';
import '@fontsource/atkinson-hyperlegible-next/latin-600.css';
import '@fontsource/atkinson-hyperlegible-next/latin-700.css';
import './estilos/base.css';
import { iniciarTema } from './app/tema';
import { App } from './app/App';
import { registrarServiceWorker } from './app/pwa';

iniciarTema();
createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
registrarServiceWorker();
