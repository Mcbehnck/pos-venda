import css from './acesso.module.css';

export function MarcaProduto({ compacta = false }: { compacta?: boolean }) {
  return (
    <div className={compacta ? css.marcaCompacta : css.marca}>
      <img className={css.logotipoTopus} src="/topus-logo.svg" alt="Topus" width={compacta ? 132 : 208} height={compacta ? 32 : 50} />
    </div>
  );
}
