import { useTema } from '../../app/tema';
import css from './acesso.module.css';

export function MarcaProduto({ compacta = false }: { compacta?: boolean }) {
  const { tema } = useTema();
  return (
    <div className={compacta ? css.marcaCompacta : css.marca}>
      <img
        className={css.logotipoTopus}
        src={tema === 'escuro' ? '/topus-logo.svg#escuro' : '/topus-logo.svg'}
        alt="Topus"
        width={compacta ? 132 : 208}
        height={compacta ? 32 : 50}
      />
    </div>
  );
}
