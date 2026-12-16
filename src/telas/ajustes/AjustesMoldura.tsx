import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useComputador } from '../../app/tela';
import { useContagensGerais } from '../../dados/consultas/dadosLoja';
import { Icone, type NomeIcone } from '../../interface/Icone';
import { Carregando } from '../Carregando';
import { useSair } from './Ajustes';
import { repo } from '../../app/repositorio';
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
 * Computador: menu fixo à esquerda (como a lista de Obras) e a parte escolhida ocupando o resto da tela.
 */
export default function AjustesMoldura() {
  const computador = useComputador();
  const contagens = useContagensGerais();
  const sair = useSair();
  if (!computador) return <Outlet />;
  return (
    <div className={css.dividido} data-altura-janela>
      <nav className={css.menu} aria-label="Ajustes">
        <p className={css.menuTitulo} aria-hidden="true">
          Ajustes
        </p>
        {repo.modo === 'demonstracao' && (
          <>
            <p className={css.menuGrupo}>Geral</p>
            <ul>
              <ItemMenu para="/ajustes" icone="ajustes" nome="Dados de demonstração" />
            </ul>
          </>
        )}
        <p className={css.menuGrupo}>Cadastros</p>
        <ul>
          <ItemMenu para="/ajustes/clientes" icone="obras" nome="Clientes" contagem={contagens?.clientes} />
          <ItemMenu para="/ajustes/montadores" icone="montador" nome="Montadores" contagem={contagens?.montadores} />
        </ul>
        <p className={css.menuGrupo}>Você</p>
        <ul>
          <ItemMenu para="/ajustes/conta" icone="cadeado" nome="Conta" />
          <ItemMenu para="/ajustes/sobre" icone="marca" nome="Sobre o app" />
        </ul>
        <button type="button" className={[css.itemMenu, css.sairMenu].join(' ')} onClick={() => void sair()}>
          <Icone nome="sair" />
          <span className={css.itemMenuNome}>Sair</span>
        </button>
      </nav>
      <div className={css.painelAjustes}>
        <Suspense fallback={<Carregando />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}
