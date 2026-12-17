import { useAtualizacao } from './pwa';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, RouterProvider, useLocation, useRouteError } from 'react-router';
import { ehArquivoAntigo, recarregarParaVersaoNova } from './versaoNova';
import { ProvedorSessao, useSessao } from './sessao';
import { ProvedorAvisos, useAvisos } from './avisos';
import { aoRecusar } from '../dados/eventos';
import { Moldura } from '../telas/Moldura';
import { Carregando } from '../telas/Carregando';
// As abas principais ficam prontas antes do primeiro toque, inclusive ao reabrir offline.
import Hoje from '../telas/hoje/Hoje';
import Obras from '../telas/obras/Obras';
import Fotos from '../telas/fotos/Fotos';
import Agenda from '../telas/agenda/Agenda';
import AjustesMoldura from '../telas/ajustes/AjustesMoldura';
import Ajustes from '../telas/ajustes/Ajustes';

const Entrar = lazy(() => import('../telas/acesso/Entrar'));
const NovaSenha = lazy(() => import('../telas/acesso/NovaSenha'));
const SeuNome = lazy(() => import('../telas/acesso/SeuNome'));
const NovaObra = lazy(() => import('../telas/novaObra/NovaObra'));
const Fila = lazy(() => import('../telas/fotos/Fila'));
const Clientes = lazy(() => import('../telas/ajustes/Clientes'));
const Montadores = lazy(() => import('../telas/ajustes/Montadores'));
const Conta = lazy(() => import('../telas/ajustes/Conta'));
const Sobre = lazy(() => import('../telas/ajustes/Sobre'));

export const PEDIU_NOME_ADIADO = 'esquadro-nome-adiado';

function Protegida({ children }: { children: ReactNode }) {
  const { sessao, carregando } = useSessao();
  const local = useLocation();
  if (carregando) return <Carregando />;
  if (!sessao) return <Navigate to="/entrar" replace state={{ de: local.pathname }} />;
  if (!sessao.usuario.nome && !sessionStorage.getItem(PEDIU_NOME_ADIADO)) return <Navigate to="/seu-nome" replace />;
  return <>{children}</>;
}

/** Erro ao abrir uma tela: se for arquivo da versão anterior, recarrega; senão, mostra o erro. */
function ErroDeTela(): ReactNode {
  const erro = useRouteError();
  if (ehArquivoAntigo(erro) && recarregarParaVersaoNova()) return <Carregando />;
  throw erro;
}

const s = (el: ReactNode) => <Suspense fallback={<Carregando />}>{el}</Suspense>;

const rotas = createBrowserRouter([
  { path: '/entrar', element: s(<Entrar />), errorElement: <ErroDeTela /> },
  { path: '/nova-senha', element: s(<NovaSenha />), errorElement: <ErroDeTela /> },
  { path: '/seu-nome', element: s(<SeuNome />), errorElement: <ErroDeTela /> },
  {
    path: '/',
    errorElement: <ErroDeTela />,
    element: (
      <Protegida>
        <Moldura />
      </Protegida>
    ),
    children: [
      { index: true, element: <Hoje /> },
      { path: 'obras', element: <Obras /> },
      { path: 'obras/nova', element: s(<NovaObra />) },
      { path: 'obras/:id', element: <Obras /> },
      { path: 'agenda', element: <Agenda /> },
      { path: 'fotos', element: <Fotos /> },
      { path: 'fila', element: s(<Fila />) },
      {
        path: 'ajustes',
        element: <AjustesMoldura />,
        children: [
          { index: true, element: <Ajustes /> },
          { path: 'clientes', element: s(<Clientes />) },
          { path: 'montadores', element: s(<Montadores />) },
          { path: 'conta', element: s(<Conta />) },
          { path: 'sobre', element: s(<Sobre />) },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

/** Alteração feita sem sinal e recusada depois pelo servidor: avisa e o aparelho volta ao que está salvo. */
function AvisoDeRecusas() {
  const mostrar = useAvisos();
  useEffect(() => aoRecusar((m) => mostrar(m, { tipo: 'erro' })), [mostrar]);
  return null;
}

function AvisoDeAtualizacao() {
  const estado = useAtualizacao();
  const mostrar = useAvisos();
  useEffect(() => {
    if (estado === 'pronta') mostrar('Nova versão disponível em Ajustes → Sobre o app.');
    if (estado === 'abas') mostrar('Para atualizar, feche as outras abas do Topus.');
  }, [estado, mostrar]);
  return null;
}

export function App() {
  return (
    <ProvedorSessao>
      <ProvedorAvisos>
        <AvisoDeRecusas />
        <AvisoDeAtualizacao />
        <RouterProvider router={rotas} />
      </ProvedorAvisos>
    </ProvedorSessao>
  );
}
