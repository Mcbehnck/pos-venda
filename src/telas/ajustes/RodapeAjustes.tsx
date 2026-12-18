import { useSessaoAtiva } from '../../app/sessao';
import css from './ajustes.module.css';

/** Rodapé de Ajustes: empresa vinculada, versão do app e direitos. */
export function RodapeAjustes() {
  const { loja } = useSessaoAtiva();
  return (
    <footer className={css.rodape}>
      <p className={css.rodapeLoja}>{loja.nome}</p>
      <p>Versão {__VERSAO__}</p>
      <p>Topus 2026 · Todos os direitos reservados</p>
    </footer>
  );
}
