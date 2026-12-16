import css from './acesso.module.css';

/** Marca neutra do produto (antes do login): o canto em L de um esquadro. */
export function MarcaProduto({ compacta = false }: { compacta?: boolean }) {
  return (
    <div className={compacta ? css.marcaCompacta : css.marca}>
      <svg viewBox="0 0 64 64" width={compacta ? 32 : 56} height={compacta ? 32 : 56} aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="var(--cor-produto)" />
        <path d="M18 14h9v27h23v9H18z" fill="var(--cor-sobre-produto)" />
        <path d="M27 20h3M27 26h5M27 32h3" stroke="var(--cor-produto)" strokeWidth="2" />
      </svg>
      <span className={css.nomeProduto}>Topus</span>
    </div>
  );
}
