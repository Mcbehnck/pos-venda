import { useEffect, useMemo, useRef, useState } from 'react';
import { BotaoTema } from '../interface/BotaoTema';
import { NavLink, Outlet, useLocation, useMatch, useNavigate } from 'react-router';
import { useSessaoAtiva } from '../app/sessao';
import { useHoje } from '../app/hoje';
import { ProvedorDadosLoja, useFilaFotos } from '../dados/consultas/dadosLoja';
import { Icone, type NomeIcone } from '../interface/Icone';
import { Avatar } from '../interface/Avatar';
import { BarraConexao, resumoFila } from '../interface/BarraConexao';
import { ContextoAcoes, type AcoesGlobais } from './acoes';
import { MarcaProduto, SimboloTopus } from './acesso/MarcaProduto';
import css from './moldura.module.css';
import BuscaGlobal from './busca/BuscaGlobal';
import EnviarFotos from './paineis/EnviarFotos';

const ITENS: { para: string; nome: string; icone: NomeIcone; fim?: boolean }[] = [
  { para: '/', nome: 'Hoje', icone: 'hoje', fim: true },
  { para: '/obras', nome: 'Obras', icone: 'obras' },
  { para: '/fotos', nome: 'Fotos', icone: 'camera' },
  { para: '/agenda', nome: 'Agenda', icone: 'agenda' },
  { para: '/ajustes', nome: 'Ajustes', icone: 'ajustes' },
];

function tituloDaTela(caminho: string): string {
  const [, secao, sub] = caminho.split('/');
  if (!secao) return 'Hoje';
  if (secao === 'obras') return sub === 'nova' ? 'Nova obra' : sub ? 'Obra' : 'Obras';
  if (secao === 'fila') return 'Fila de fotos';
  return ITENS.find((i) => i.para === '/' + secao)?.nome ?? 'Topus';
}

function SeloFila() {
  const fila = useFilaFotos() ?? [];
  const { total, falhas } = resumoFila(fila);
  if (total === 0) return null;
  return (
    <span className={css.selo} data-falhou={falhas > 0 || undefined}>
      {total}
      <span className="so-leitor">{falhas > 0 ? ` fotos na fila, ${falhas} com falha` : ' fotos na fila'}</span>
    </span>
  );
}

/** Moldura do app: barra inferior no celular, cabeçalho no computador. */
export function Moldura() {
  const { usuario, loja } = useSessaoAtiva();
  const hoje = useHoje();
  const navegar = useNavegarFotos();
  const [busca, setBusca] = useState(false);
  const perfil = useRef<HTMLDivElement>(null);
  const [envio, setEnvio] = useState<{ obraId?: string; ambienteId?: string } | null>(null);
  const local = useLocation();

  useEffect(() => {
    perfil.current?.hidePopover?.();
  }, [local.pathname]);

  const acoes = useMemo<AcoesGlobais>(
    () => ({ abrirBusca: () => setBusca(true), abrirEnviarFotos: (obraId, ambienteId) => setEnvio({ obraId, ambienteId }) }),
    [],
  );

  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        perfil.current?.hidePopover?.();
        setBusca(true);
      }
    };
    window.addEventListener('keydown', atalho);
    return () => window.removeEventListener('keydown', atalho);
  }, []);

  const obraAberta = useMatch('/obras/:id');
  const obraId = obraAberta && obraAberta.params.id !== 'nova' ? obraAberta.params.id : undefined;
  const fotos = (e: React.MouseEvent) => {
    e.preventDefault();
    navegar(obraId, acoes);
  };

  return (
    <ProvedorDadosLoja hoje={hoje}>
      <ContextoAcoes.Provider value={acoes}>
        <div className={css.app}>
          <a href="#conteudo" className={css.pular}>
            Pular para o conteúdo
          </a>
          <header className={css.topo}>
            <div className={css.topoLogo}>
              <span className={css.logoCelular}><SimboloTopus compacto /></span>
              <span className={css.logoComputador}><MarcaProduto variante="cabecalho" /></span>
            </div>
            <p className={css.topoTitulo} aria-hidden="true">{tituloDaTela(local.pathname)}</p>
            <nav aria-label="Principal" className={css.abas}>
              <ul className={css.abasLista}>
                {ITENS.map((i) => (
                  <li key={i.para}>
                    <NavLink to={i.para} end={i.fim} className={css.aba} onClick={i.para === '/fotos' ? fotos : undefined}>
                      <span>{i.nome}</span>
                      {i.para === '/fotos' && <SeloFila />}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <div className={css.topoAcoes}>
              <BarraConexao lateral />
              <button type="button" className={css.iconeBotao} onClick={() => setBusca(true)} aria-label="Buscar obra, cliente ou montador" title="Buscar (Ctrl K)">
                <Icone nome="buscar" tamanho={20} />
              </button>
              <NavLink to="/obras/nova" className={css.iconeBotao} aria-label="Nova obra" title="Nova obra" data-destaque>
                <Icone nome="mais" tamanho={20} />
              </NavLink>
              <BotaoTema />
              <button type="button" className={css.avatar} popoverTarget="perfil" aria-label="Minha conta" title="Minha conta">
                <Avatar nome={usuario.nome || usuario.email} cor={usuario.cor_avatar} />
              </button>
              <div id="perfil" ref={perfil} popover="auto" className={css.perfil}>
                <strong>{usuario.nome || usuario.email}</strong>
                <p>{loja.nome}</p>
                <NavLink to="/ajustes/conta" onClick={() => perfil.current?.hidePopover()}>
                  <Icone nome="ajustes" tamanho={20} /> Minha conta
                </NavLink>
                <NavLink to="/fila" onClick={() => perfil.current?.hidePopover()}>
                  <Icone nome="camera" tamanho={20} /> Fila de fotos
                </NavLink>
              </div>
            </div>
          </header>


          <main id="conteudo" className={css.conteudo} data-secao={obraId ? 'obra' : local.pathname.split('/')[1]} key={local.pathname.startsWith('/obras') ? 'obras' : local.pathname}>
            <Outlet />
          </main>

          <nav className={css.inferior} aria-label="Principal">
            <ul className={css.inferiorLista}>
              {ITENS.map((i) => (
                <li key={i.para}>
                  <NavLink
                    to={i.para}
                    end={i.fim}
                    className={[css.inferiorItem, i.para === '/fotos' ? css.inferiorFotos : ''].join(' ')}
                    onClick={i.para === '/fotos' ? fotos : undefined}
                  >
                    <span className={css.inferiorIcone}>
                      <Icone nome={i.icone} />
                      {i.para === '/fotos' && <SeloFila />}
                    </span>
                    <span className="so-leitor">{i.nome}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        {busca && <BuscaGlobal onFechar={() => setBusca(false)} />}
        {envio && <EnviarFotos obraId={envio.obraId} ambienteId={envio.ambienteId} onFechar={() => setEnvio(null)} />}
      </ContextoAcoes.Provider>
    </ProvedorDadosLoja>
  );
}

/** Fotos: dentro de uma obra vai direto ao envio dela; fora, abre a tela de escolher a obra. */
function useNavegarFotos() {
  const navigate = useNavigate();
  return (obraId: string | undefined, acoes: AcoesGlobais) => {
    if (obraId) acoes.abrirEnviarFotos(obraId);
    else navigate('/fotos');
  };
}
