import { useEffect, useState } from 'react';
import { MarcaProduto } from './MarcaProduto';
import css from './abertura.module.css';

// Consultado uma vez na entrada, fora das renderizações do StrictMode.
export function primeiraAbertura() {
  const chave = 'topus-abertura';
  try {
    if (sessionStorage.getItem(chave)) return false;
    sessionStorage.setItem(chave, '1');
  } catch {
    // Sem armazenamento, evite repetir a animação em recargas.
    const [entrada] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (entrada?.type !== 'navigate') return false;
  }
  return !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden;
}

export function Abertura() {
  const [visivel, definirVisivel] = useState(true);
  useEffect(() => {
    if (!visivel) return;
    const fechar = () => definirVisivel(false);
    document.addEventListener('visibilitychange', fechar);
    document.addEventListener('keydown', fechar);
    return () => {
      document.removeEventListener('visibilitychange', fechar);
      document.removeEventListener('keydown', fechar);
    };
  }, [visivel]);

  if (!visivel) return null;
  return (
    <div
      className={css.abertura}
      aria-hidden="true"
      onAnimationEnd={(evento) => {
        if (evento.target === evento.currentTarget) definirVisivel(false);
      }}
    >
      <div className={css.conjunto}>
        <svg width="52" height="46" viewBox="270 340 710 628" aria-hidden="true">
          <path fill="var(--marca-acao)" d="M302 362.5H948Q968 362.5 968 383V445C968 482 942 510 908 510H302Q282 510 282 489V383Q282 362.5 302 362.5Z" />
          <path fill="currentColor" d="M694 536Q697 536 697 539V928Q697 945.5 679 945.5H519Q501.5 945.5 501.5 928V707C501.5 614 582 536 675 536Z" />
        </svg>
        <div className={css.recorte}>
          <div className={css.nome}><MarcaProduto /></div>
        </div>
      </div>
    </div>
  );
}
