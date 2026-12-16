import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icone, type NomeIcone } from './Icone';
import css from './botao.module.css';

export type Variante = 'principal' | 'secundario' | 'fantasma' | 'perigo';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  icone?: NomeIcone;
  salvando?: boolean;
  largo?: boolean;
  compacto?: boolean;
  /** texto enquanto salva (padrão "Salvando…") */
  textoSalvando?: string;
  children: ReactNode;
}

export const Botao = forwardRef<HTMLButtonElement, Props>(function Botao(
  { variante = 'secundario', icone, salvando, largo, compacto, textoSalvando = 'Salvando…', className, disabled, children, onClick, type = 'button', ...resto },
  ref,
) {
  const inativo = disabled || salvando;
  return (
    <button
      ref={ref}
      type={type}
      className={[css.botao, css[variante], largo ? css.largo : '', compacto ? css.compacto : '', className ?? ''].join(' ')}
      aria-disabled={inativo || undefined}
      aria-busy={salvando || undefined}
      onClick={inativo ? (e) => e.preventDefault() : onClick}
      {...resto}
    >
      {salvando ? (
        <>
          <span className={css.girando} aria-hidden="true" />
          <span className={css.oculto}>{children}</span>
          <span className={css.salvando}>{textoSalvando}</span>
        </>
      ) : (
        <>
          {icone && <Icone nome={icone} tamanho={20} />}
          <span>{children}</span>
        </>
      )}
    </button>
  );
});

interface PropsIcone extends ButtonHTMLAttributes<HTMLButtonElement> {
  icone: NomeIcone;
  rotulo: string;
  variante?: 'fantasma' | 'secundario' | 'principal';
}

/** Botão só com ícone: 44 × 44, sempre com aria-label. */
export const BotaoIcone = forwardRef<HTMLButtonElement, PropsIcone>(function BotaoIcone(
  { icone, rotulo, variante = 'fantasma', className, type = 'button', disabled, onClick, ...resto },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={rotulo}
      title={rotulo}
      className={[css.icone, css[variante], className ?? ''].join(' ')}
      aria-disabled={disabled || undefined}
      onClick={disabled ? (e) => e.preventDefault() : onClick}
      {...resto}
    >
      <Icone nome={icone} />
    </button>
  );
});
