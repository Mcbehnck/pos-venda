import { definirTema, useTema } from '../app/tema';
import { Icone } from './Icone';
import css from './botaoTema.module.css';

/** Alterna entre claro e escuro. Só ícone: mostra o tema para o qual vai trocar. */
export function BotaoTema() {
  const { tema } = useTema();
  const destino = tema === 'escuro' ? 'claro' : 'escuro';
  const rotulo = `Mudar para o tema ${destino}`;
  return (
    <button type="button" className={css.botao} aria-label={rotulo} title={rotulo} onClick={() => definirTema(destino)}>
      <Icone nome={tema === 'escuro' ? 'sol' : 'lua'} tamanho={20} />
    </button>
  );
}
