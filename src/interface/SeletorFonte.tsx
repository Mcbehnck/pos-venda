import { definirFonte, FONTES, useFonte, type PreferenciaFonte } from '../app/fonte';
import css from './seletorTema.module.css';

export function SeletorFonte() {
  const atual = useFonte();
  return (
    <div className={css.grupo} role="radiogroup" aria-label="Fonte">
      {FONTES.map((fonte) => (
        <button key={fonte.valor} type="button" role="radio" aria-checked={atual === fonte.valor}
          onClick={() => definirFonte(fonte.valor as PreferenciaFonte)} title={fonte.rotulo}>
          {fonte.rotulo.split(' / ')[0]}
        </button>
      ))}
    </div>
  );
}
