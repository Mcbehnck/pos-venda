import { Abertura } from './telas/acesso/Abertura';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos/fontes.css';
import './estilos/base.css';
import { iniciarTema } from './app/tema';
import { iniciarFonte } from './app/fonte';
import { App } from './app/App';
import { registrarServiceWorker } from './app/pwa';
import { ouvirArquivosAntigos } from './app/versaoNova';

iniciarTema();
iniciarFonte();
ouvirArquivosAntigos();
createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
    <Abertura />
  </StrictMode>,
);
registrarServiceWorker();
