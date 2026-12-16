import { Icone } from './Icone';
import css from './montador.module.css';

/** Nome do montador com a chave inglesa, para não confundir com o nome do cliente. */
export function NomeMontador({ nome, selo }: { nome: string; selo?: boolean }) {
  return (
    <span className={[css.montador, selo ? css.selo : ''].join(' ')}>
      <Icone nome="montador" tamanho={14} className={css.icone} />
      <span className="so-leitor">Montador </span>
      {nome}
    </span>
  );
}
