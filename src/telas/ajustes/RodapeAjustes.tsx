import css from './ajustes.module.css';

/** Rodapé de Ajustes: autor, versão do app e direitos. */
export function RodapeAjustes() {
  return (
    <footer className={css.rodape}>
      <p className={css.rodapeLoja}>Mateus Behnck</p>
      <p>Versão {__VERSAO__}</p>
      <p>Topus 2026 · Todos os direitos reservados</p>
    </footer>
  );
}
