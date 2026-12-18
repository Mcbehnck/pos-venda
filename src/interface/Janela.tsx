import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BotaoIcone } from './Botao';
import css from './janela.module.css';

export type FormatoJanela = 'painel' | 'folha' | 'central' | 'alerta' | 'tela';

interface Props {
  titulo: string;
  /** texto acima do título (ex.: "Passo 2 de 5") */
  sobretitulo?: string;
  formato?: FormatoJanela;
  onFechar: () => void;
  rodape?: ReactNode;
  children: ReactNode;
  /** alerta: role alertdialog e foco no elemento marcado com data-foco-inicial */
  rotuloFechar?: string;
  semCabecalho?: boolean;
  classeCorpo?: string;
}

const SELETOR_FOCAVEL =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let abertas = 0;

/**
 * Janela modal. Celular: "painel" e "folha" ocupam a tela; computador: painel no meio da tela (600 px),
 * folha e central no meio. Foco vai para o título, fica preso, Esc fecha e o foco volta para quem abriu.
 */
export function Janela({ titulo, sobretitulo, formato = 'painel', onFechar, rodape, children, rotuloFechar = 'Fechar', semCabecalho, classeCorpo }: Props) {
  const idTitulo = useId();
  const caixa = useRef<HTMLDivElement>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const [saindo, setSaindo] = useState(false);
  const pedido = useRef(onFechar);
  pedido.current = onFechar;
  const timer = useRef<number>(0);
  /** fecha com a saída animada (150 ms); com movimento reduzido fecha na hora */
  const fechar = useRef(() => {
    if (timer.current) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return pedido.current();
    setSaindo(true);
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      pedido.current();
      setSaindo(false);
    }, 150);
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    abertas++;
    document.documentElement.classList.add('janela-aberta');
    const inicial = caixa.current?.querySelector<HTMLElement>('[data-foco-inicial]');
    (inicial ?? tituloRef.current ?? caixa.current)?.focus({ preventScroll: true });
    return () => {
      abertas--;
      if (abertas === 0) document.documentElement.classList.remove('janela-aberta');
      if (anterior && document.contains(anterior)) anterior.focus({ preventScroll: true });
    };
  }, []);

  function teclas(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      fechar.current();
      return;
    }
    if (e.key !== 'Tab' || !caixa.current) return;
    const focaveis = [...caixa.current.querySelectorAll<HTMLElement>(SELETOR_FOCAVEL)].filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (focaveis.length === 0) return;
    const primeiro = focaveis[0]!;
    const ultimo = focaveis[focaveis.length - 1]!;
    if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === tituloRef.current)) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primeiro.focus();
    }
  }

  return createPortal(
    <div className={css.fundo} data-formato={formato} data-saindo={saindo || undefined} onKeyDown={teclas}>
      <div className={css.veu} onClick={() => fechar.current()} aria-hidden="true" />
      <div
        ref={caixa}
        className={css.caixa}
        role={formato === 'alerta' ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
      >
        {semCabecalho ? (
          <h2 id={idTitulo} ref={tituloRef} tabIndex={-1} className="so-leitor">
            {titulo}
          </h2>
        ) : (
          <header className={css.cabecalho}>
            <div className={css.titulos}>
              {sobretitulo && <p className={css.sobretitulo}>{sobretitulo}</p>}
              <h2 id={idTitulo} ref={tituloRef} tabIndex={-1} className={css.titulo}>
                {titulo}
              </h2>
            </div>
            {formato !== 'alerta' && <BotaoIcone icone="fechar" rotulo={rotuloFechar} onClick={() => fechar.current()} />}
          </header>
        )}
        <div className={[css.corpo, classeCorpo ?? ''].join(' ')}>{children}</div>
        {rodape && <footer className={css.rodape}>{rodape}</footer>}
      </div>
    </div>,
    document.body,
  );
}
