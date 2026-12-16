import { useSessaoAtiva } from '../app/sessao';
import { useTema } from '../app/tema';
import css from './moldura.module.css';

/** Logo da loja conforme o tema; sem logo, o nome da loja. */
export function LogoLoja({ topo }: { topo?: boolean }) {
  const { loja } = useSessaoAtiva();
  const { tema } = useTema();
  const logo = tema === 'escuro' ? loja.logo_escura ?? loja.logo_clara : loja.logo_clara ?? loja.logo_escura;
  return logo ? <img src={logo} alt={loja.nome} className={css.logo} /> : <span className={[css.logoNome, topo ? css.logoNomeTopo : ''].join(' ')}>{loja.nome}</span>;
}
