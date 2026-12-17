import { useEffect, useState } from 'react';
import { MarcaProduto } from './MarcaProduto';
import css from './abertura.module.css';

export function Abertura() {
  const [estado, definirEstado] = useState(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'encerrada';
    return document.hidden ? 'aguardando' : 'visivel';
  });
  useEffect(() => {
    if (estado === 'encerrada') return;
    if (estado === 'aguardando') {
      const iniciar = () => {
        if (!document.hidden) definirEstado('visivel');
      };
      document.addEventListener('visibilitychange', iniciar);
      iniciar();
      return () => document.removeEventListener('visibilitychange', iniciar);
    }
    const fechar = () => definirEstado('encerrada');
    document.addEventListener('visibilitychange', fechar);
    document.addEventListener('keydown', fechar);
    return () => {
      document.removeEventListener('visibilitychange', fechar);
      document.removeEventListener('keydown', fechar);
    };
  }, [estado]);

  if (estado !== 'visivel') return null;
  return (
    <div
      className={css.abertura}
      aria-hidden="true"
      onAnimationEnd={(evento) => {
        if (evento.target === evento.currentTarget) definirEstado('encerrada');
      }}
    >
      <div className={css.conjunto}>
        <svg width="52" height="46" viewBox="270 340 710 628" fill="var(--azul-topus)" aria-hidden="true">
          <path d="M302 362.5H948Q968 362.5 968 383V445C968 482 942 510 908 510H302Q282 510 282 489V383Q282 362.5 302 362.5Z" />
          <path d="M694 536Q697 536 697 539V928Q697 945.5 679 945.5H519Q501.5 945.5 501.5 928V707C501.5 614 582 536 675 536Z" />
        </svg>
        <div className={css.recorte}>
          <div className={css.nome}><MarcaProduto /></div>
        </div>
      </div>
    </div>
  );
}
