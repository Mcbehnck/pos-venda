import { NavLink, Outlet } from 'react-router';
import { useComputador } from '../../app/tela';
import { useContagensGerais } from '../../dados/consultas/dadosLoja';
import { Icone, type NomeIcone } from '../../interface/Icone';
import { useSair } from './Ajustes';
import { repo } from '../../app/repositorio';
import { useSessao } from '../../app/sessao';
import { RodapeAjustes } from './RodapeAjustes';
import css from './ajustes.module.css';

function ItemMenu({ para, icone, nome, contagem }: { para: string; icone: NomeIcone; nome: string; contagem?: number }) {
  return (
    <li>
      <NavLink to={para} end className={css.itemMenu}>
        <Icone nome={icone} />
        <span className={css.itemMenuNome}>{nome}</span>
        {contagem !== undefined && <span className={css.itemMenuContagem}>{contagem}</span>}
      </NavLink>
    </li>
  );
}

/**
 * Ajustes. Celular: cada parte é uma página, aberta pela lista de Ajustes.
 * Computador: navegação agrupada no topo e conteúdo abaixo, com toda a largura disponível.
 */
export default function AjustesMoldura() {
  const computador = useComputador();
  const contagens = useContagensGerais();
  const sair = useSair();
  const { sessao } = useSessao();
  const mostrarUsuarios = !!sessao?.usuario.responsavel && !!repo.usuariosDaLoja;
  if (!computador) return <div className={css.escopo}><Outlet /></div>;
  return (
    <div className={[css.escopo, css.dividido].join(' ')}>
      <nav className={css.menu} aria-label="Ajustes">
        <p className={css.menuTitulo}>Ajustes</p>
        <div className={css.menuGrupos}>
        {repo.modo === 'demonstracao' && (
          <div>
            <p className={css.menuGrupo}>Geral</p>
            <ul>
              <ItemMenu para="/ajustes" icone="ajustes" nome="Demonstração" />
            </ul>
          </div>
        )}
        <div><p className={css.menuGrupo}>Cadastros</p>
        <ul>
          <ItemMenu para="/ajustes/clientes" icone="obras" nome="Clientes" contagem={contagens?.clientes} />
          <ItemMenu para="/ajustes/montadores" icone="montador" nome="Montadores" contagem={contagens?.montadores} />
          {mostrarUsuarios && <ItemMenu para="/ajustes/usuarios" icone="montador" nome="Usuários" />}
        </ul></div>
        <div><p className={css.menuGrupo}>Você</p>
        <ul>
          <ItemMenu para="/ajustes/conta" icone="cadeado" nome="Conta" />
          <ItemMenu para="/ajustes/sobre" icone="marca" nome="Sobre o app" />
        </ul></div>
        </div>
        <button type="button" className={[css.itemMenu, css.sairMenu].join(' ')} onClick={() => void sair()}>
          <Icone nome="sair" /><span>Sair</span>
        </button>
      </nav>
      <div className={css.painelAjustes}>
        <Outlet />
        <RodapeAjustes />
      </div>
    </div>
  );
}
