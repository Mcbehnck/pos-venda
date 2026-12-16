import css from './acesso.module.css';

/** Marca neutra do produto (antes do login): o canto em L do esquadro. */
export function MarcaEsquadro() {
  return (
    <div className={css.marca}>
      <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="var(--cor-esquadro)" />
        <path d="M18 14h9v27h23v9H18z" fill="var(--cor-sobre-esquadro)" />
        <path d="M27 20h3M27 26h5M27 32h3" stroke="var(--cor-esquadro)" strokeWidth="2" />
      </svg>
      <span className={css.nomeProduto}>Esquadro</span>
    </div>
  );
}
