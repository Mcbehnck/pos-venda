import { useRef, type KeyboardEvent } from 'react';
import { definirTema, useTema, type PreferenciaTema } from '../app/tema';
import { Icone, type NomeIcone } from './Icone';
import css from './seletorTema.module.css';

const OPCOES: { valor: PreferenciaTema; rotulo: string; icone: NomeIcone }[] = [
  { valor: 'sistema', rotulo: 'Sistema', icone: 'monitor' },
  { valor: 'claro', rotulo: 'Claro', icone: 'sol' },
  { valor: 'escuro', rotulo: 'Escuro', icone: 'lua' },
];

/** Tema em três ícones (Sistema, Claro, Escuro). Grupo de opções: setas mudam a escolha. */
export function SeletorTema() {
  const { preferencia } = useTema();
  const grupo = useRef<HTMLDivElement>(null);

  function tecla(e: KeyboardEvent<HTMLDivElement>) {
    const passo = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!passo) return;
    e.preventDefault();
    const atual = OPCOES.findIndex((o) => o.valor === preferencia);
    const prox = (atual + passo + OPCOES.length) % OPCOES.length;
    definirTema(OPCOES[prox]!.valor);
    grupo.current?.querySelectorAll<HTMLButtonElement>('button')[prox]?.focus();
  }

  return (
    <div ref={grupo} className={css.grupo} role="radiogroup" aria-label="Tema" onKeyDown={tecla}>
      {OPCOES.map((o) => {
        const ativo = o.valor === preferencia;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={ativo}
            aria-label={o.rotulo}
            title={o.rotulo}
            tabIndex={ativo ? 0 : -1}
            className={css.opcao}
            onClick={() => definirTema(o.valor)}
          >
            <Icone nome={o.icone} tamanho={18} />
          </button>
        );
      })}
    </div>
  );
}
