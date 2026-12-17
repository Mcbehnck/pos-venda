import { useEffect, useState } from 'react';
import { MarcaProduto, SimboloTopus } from './MarcaProduto';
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
        <SimboloTopus />
        <div className={css.recorte}>
          <div className={css.nome}><MarcaProduto variante="abertura" /></div>
        </div>
      </div>
    </div>
  );
}
