import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { aplicarFiltros, FILTROS_PADRAO, NOME_ORDEM, NOME_PROXIMA, quantidadeFiltrosAtivos, resumoPorStatus, SEM_MONTADOR, type Filtros, type ResumoObra } from '../../dominio/filtros';
import { NOME_STATUS, ORDEM_STATUS, type Status } from '../../dominio/status';
import { formatarDataHoraRelativa, formatarDataRelativa } from '../../dominio/datas';
import { iniciais } from '../../dominio/texto';
import { useDadosLoja, type DadosLoja } from '../../dados/consultas/dadosLoja';
import { gravarPreferencia, lerPreferencia } from '../../dados/preferencias';
import { useHoje } from '../../app/hoje';
import { useTela } from '../../app/tela';
import { Campo } from '../../interface/Campo';
import { Botao } from '../../interface/Botao';
import { Icone } from '../../interface/Icone';
import { SeloStatus, IconeStatus } from '../../interface/Status';
import { Miniatura } from '../../interface/Miniatura';
import { Esqueleto, Vazio } from '../../interface/EstadoLista';
import { Ficha, Fichas } from '../../interface/Escolhas';
import { Pagina } from '../Pagina';
import { NomeMontador } from '../../interface/Montador';
import css from './obras.module.css';

const PainelFiltros = lazy(() => import('./PainelFiltros'));
const Obra = lazy(() => import('../obra/Obra'));

const ALTURA_LINHA = 96;
const VIRTUAL_ACIMA_DE = 100;

function Capa({ o, d }: { o: ResumoObra; d: DadosLoja }) {
  const obra = d.obra.get(o.id);
  const foto = obra?.capa_foto_id ? d.fotos.find((f) => f.id === obra.capa_foto_id) : undefined;
  return <span className={css.capa}>{foto ? <Miniatura foto={foto} alt="" /> : <span className={css.iniciais}>{iniciais(o.cliente)}</span>}</span>;
}

function LinhaObra({ o, d, hoje, ativa }: { o: ResumoObra; d: DadosLoja; hoje: string; ativa: boolean }) {
  const atrasada = o.proxima && o.proxima.data < hoje;
  return (
    <Link to={`/obras/${o.id}`} className={css.linha} aria-current={ativa ? 'page' : undefined}>
      <Capa o={o} d={d} />
      <span className={css.textos}>
        <span className={css.primeira}>
          <span className={css.cliente}>{o.cliente}</span>
          {o.proxima && (
            <span className={[css.proxima, atrasada ? css.atrasada : ''].join(' ')}>
              {atrasada && <Icone nome="alerta" tamanho={14} />}
              {atrasada ? <span className="so-leitor">Atrasada: </span> : null}
              {o.proxima.data === hoje ? formatarDataHoraRelativa(o.proxima.data, o.proxima.hora, hoje) : formatarDataRelativa(o.proxima.data, hoje)}
            </span>
          )}
        </span>
        <span className={css.segunda}>
          <SeloStatus status={o.status} compacto />
          {o.montadores.length > 0 && <NomeMontador selo nome={o.montadores.map((m) => m.nome.split(' ')[0]).join(', ')} />}
        </span>
        {o.bairro && <span className={css.terceira}>{o.bairro}</span>}
      </span>
    </Link>
  );
}

/** Lista com altura de linha fixa; acima de 100 obras, só as linhas visíveis são desenhadas. */
function ListaObras({ obras, d, hoje, ativa }: { obras: ResumoObra[]; d: DadosLoja; hoje: string; ativa?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const [faixa, setFaixa] = useState({ ini: 0, fim: 40 });
  const virtual = obras.length > VIRTUAL_ACIMA_DE;
  useEffect(() => {
    if (!virtual) return;
    const calcular = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const ini = Math.max(0, Math.floor(-r.top / ALTURA_LINHA) - 5);
      setFaixa({ ini, fim: ini + Math.ceil(window.innerHeight / ALTURA_LINHA) + 10 });
    };
    calcular();
    window.addEventListener('scroll', calcular, { passive: true, capture: true });
    window.addEventListener('resize', calcular);
    return () => {
      window.removeEventListener('scroll', calcular, { capture: true });
      window.removeEventListener('resize', calcular);
    };
  }, [virtual]);
  const visiveis = virtual ? obras.slice(faixa.ini, faixa.fim) : obras;
  return (
    <ul ref={ref} className={css.lista} style={virtual ? { height: obras.length * ALTURA_LINHA, position: 'relative' } : undefined} aria-label="Obras">
      {visiveis.map((o, k) => (
        <li
          key={o.id}
          style={virtual ? { position: 'absolute', top: (faixa.ini + k) * ALTURA_LINHA, left: 0, right: 0 } : undefined}
          aria-setsize={virtual ? obras.length : undefined}
          aria-posinset={virtual ? faixa.ini + k + 1 : undefined}
        >
          <LinhaObra o={o} d={d} hoje={hoje} ativa={o.id === ativa} />
        </li>
      ))}
    </ul>
  );
}

function ResumoStatus({ contagem, ativos, alternar }: { contagem: Record<Status, number>; ativos: Status[]; alternar: (s: Status) => void }) {
  const total = ORDEM_STATUS.reduce((s, k) => s + contagem[k], 0);
  const [aberto, setAberto] = useState(() => lerPreferencia<boolean>('resumo-aberto', false));
  const alternarAberto = () => {
    setAberto(!aberto);
    gravarPreferencia('resumo-aberto', !aberto);
  };
  return (
    <section className={css.resumo} aria-label="Resumo por status">
      <button type="button" className={css.resumoTopo} aria-expanded={aberto} aria-controls="resumo-status" onClick={alternarAberto}>
        <span className={css.barra} aria-hidden="true">
          {ORDEM_STATUS.filter((s) => contagem[s] > 0).map((s) => (
            <span key={s} style={{ flexGrow: contagem[s], background: `var(--status-${s})` }} />
          ))}
          {total === 0 && <span style={{ flexGrow: 1, background: 'var(--cor-superficie-2)' }} />}
        </span>
        <span className={css.resumoTexto}>Por status</span>
        <Icone nome="avancar" tamanho={18} className={css.resumoSeta} />
      </button>
      <ul className={css.statusLista} id="resumo-status" hidden={!aberto}>
        {ORDEM_STATUS.map((s) => (
          <li key={s}>
            <button type="button" className={css.statusItem} aria-pressed={ativos.includes(s)} onClick={() => alternar(s)}>
              <IconeStatus status={s} />
              <span className={css.statusNome}>{NOME_STATUS[s]}</span>
              <span className={css.statusContagem}>{contagem[s]}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Obras() {
  const { id } = useParams();
  const tela = useTela();
  const dados = useDadosLoja();
  const hoje = useHoje();
  const navigate = useNavigate();
  const [busca, setBusca] = useState('');
  const [filtros, setFiltrosEstado] = useState<Filtros>(() => ({ ...FILTROS_PADRAO, ...lerPreferencia<Partial<Filtros>>('filtros-obras', {}) }));
  const [painel, setPainel] = useState(false);
  const setFiltros = (f: Filtros) => {
    setFiltrosEstado(f);
    gravarPreferencia('filtros-obras', f);
  };

  const lista = useMemo(() => (dados ? aplicarFiltros(dados.resumos, filtros, busca, hoje) : []), [dados, filtros, busca, hoje]);
  const contagem = useMemo(() => (dados ? resumoPorStatus(dados.resumos, filtros, busca, hoje) : null), [dados, filtros, busca, hoje]);

  // celular e computador estreito: a obra abre em página própria
  if (id && tela !== 'largo') {
    return (
      <Suspense fallback={null}>
        <Obra id={id} />
      </Suspense>
    );
  }

  const ativos = quantidadeFiltrosAtivos(filtros);
  const alternarStatus = (s: Status) => setFiltros({ ...filtros, status: filtros.status.includes(s) ? filtros.status.filter((x) => x !== s) : [...filtros.status, s] });
  const alternarMontador = (m: string) => setFiltros({ ...filtros, montadores: filtros.montadores.includes(m) ? filtros.montadores.filter((x) => x !== m) : [...filtros.montadores, m] });
  const fichas: { chave: string; rotulo: string; remover: () => void }[] = dados
    ? [
        ...(filtros.proxima !== 'qualquer' ? [{ chave: 'p', rotulo: NOME_PROXIMA[filtros.proxima], remover: () => setFiltros({ ...filtros, proxima: 'qualquer' }) }] : []),
        ...filtros.status.map((s) => ({ chave: s, rotulo: NOME_STATUS[s], remover: () => alternarStatus(s) })),
        ...filtros.cidades.map((c) => ({ chave: c, rotulo: c, remover: () => setFiltros({ ...filtros, cidades: filtros.cidades.filter((x) => x !== c) }) })),
      ]
    : [];

  const conteudoLista = (
    <>
      <Campo rotulo="Buscar obras" rotuloOculto icone="buscar" type="search" placeholder="Cliente, endereço ou montador" valor={busca} onMudar={setBusca} />
      {contagem && <ResumoStatus contagem={contagem} ativos={filtros.status} alternar={alternarStatus} />}
      {dados && dados.montadores.length > 0 && (
        <div className={css.montadoresFichas}>
          <Fichas rotulo="Obras por montador">
            {[...dados.montadores.map((m) => ({ id: m.id as string, nome: m.nome.split(' ')[0]! })), { id: SEM_MONTADOR as string, nome: 'Sem montador' }].map((m) => (
              <Ficha key={m.id} ativa={filtros.montadores.includes(m.id)} onClick={() => alternarMontador(m.id)}>
                {m.id !== SEM_MONTADOR && <Icone nome="montador" tamanho={14} />}
                {m.nome}
              </Ficha>
            ))}
          </Fichas>
        </div>
      )}
      <div className={css.filtrosLinha}>
        <Botao variante="secundario" compacto icone="filtro" onClick={() => setPainel(true)}>
          {ativos > 0 ? `Filtros · ${ativos}` : 'Filtros'}
        </Botao>
        <span className={css.ordem}>{NOME_ORDEM[filtros.ordem]}</span>
      </div>
      {fichas.length > 0 && (
        <ul className={css.fichas} aria-label="Filtros ativos">
          {fichas.map((f) => (
            <li key={f.chave}>
              <button type="button" className={css.fichaAtiva} aria-label={`Remover filtro ${f.rotulo}`} onClick={f.remover}>
                <Icone nome="fechar" tamanho={16} /> {f.rotulo}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="so-leitor" aria-live="polite">
        {dados ? `${lista.length} ${lista.length === 1 ? 'obra' : 'obras'}` : ''}
      </p>
      {!dados ? (
        <Esqueleto />
      ) : dados.resumos.length === 0 ? (
        <Vazio
          texto="Nenhuma obra cadastrada. Crie a primeira para começar."
          acao={
            <Botao variante="principal" icone="mais" onClick={() => navigate('/obras/nova')}>
              Nova obra
            </Botao>
          }
        />
      ) : lista.length === 0 ? (
        <Vazio
          texto="Nenhuma obra com esses filtros."
          acao={
            <Botao
              variante="secundario"
              onClick={() => {
                setFiltros({ ...FILTROS_PADRAO, ordem: filtros.ordem });
                setBusca('');
              }}
            >
              Limpar filtros
            </Botao>
          }
        />
      ) : (
        <ListaObras obras={lista} d={dados} hoje={hoje} ativa={id} />
      )}
      {painel && dados && (
        <Suspense fallback={null}>
          <PainelFiltros dados={dados} filtros={filtros} busca={busca} hoje={hoje} aplicar={setFiltros} onFechar={() => setPainel(false)} />
        </Suspense>
      )}
    </>
  );

  const novaObra = (
    <Botao variante="principal" compacto icone="mais" onClick={() => navigate('/obras/nova')}>
      Nova obra
    </Botao>
  );

  if (tela === 'largo') {
    return (
      <div className={css.dividido} data-altura-janela>
        <div className={css.colunaLista}>
          <Pagina titulo="Obras" acoes={novaObra} largura="coluna">
            {conteudoLista}
          </Pagina>
        </div>
        <div className={css.colunaObra}>
          {id ? (
            <Suspense fallback={null}>
              <Obra id={id} key={id} embutida />
            </Suspense>
          ) : (
            <p className={css.escolha}>Escolha uma obra na lista.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <Pagina titulo="Obras" acoes={novaObra}>
      {conteudoLista}
    </Pagina>
  );
}
