import { ResumoStatus } from '../../interface/ResumoStatus';
import { useComputador } from '../../app/tela';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { aplicarFiltros, FILTROS_PADRAO, NOME_ORDEM, NOME_PROXIMA, quantidadeFiltrosAtivos, resumoPorStatus, SEM_MONTADOR, type Filtros, type ResumoObra } from '../../dominio/filtros';
import { NOME_STATUS, type Status } from '../../dominio/status';
import { formatarDataHoraRelativa, formatarDataRelativa } from '../../dominio/datas';
import { iniciais } from '../../dominio/texto';
import { useDadosLoja, type DadosLoja } from '../../dados/consultas/dadosLoja';
import { gravarPreferencia, lerPreferencia } from '../../dados/preferencias';
import { useHoje } from '../../app/hoje';
import { Campo } from '../../interface/Campo';
import { Botao } from '../../interface/Botao';
import { Icone } from '../../interface/Icone';
import { IconeStatus } from '../../interface/Status';
import { Miniatura } from '../../interface/Miniatura';
import { Esqueleto, Vazio } from '../../interface/EstadoLista';
import { Pagina } from '../Pagina';
import { NomeMontador } from '../../interface/Montador';
import css from './obras.module.css';
import PainelFiltros from './PainelFiltros';
import Obra from '../obra/Obra';

const ALTURA_LINHA = 96;
const VIRTUAL_ACIMA_DE = 100;

function Capa({ o, d }: { o: ResumoObra; d: DadosLoja }) {
  const obra = d.obra.get(o.id);
  const foto = obra?.capa_foto_id ? d.fotos.find((f) => f.id === obra.capa_foto_id) : undefined;
  return <span className={css.capa}>{foto ? <Miniatura foto={foto} alt="" /> : <span className={css.iniciais}>{iniciais(o.cliente)}</span>}</span>;
}

function LinhaObra({ computador, o, d, hoje, ativa }: { computador: boolean; o: ResumoObra; d: DadosLoja; hoje: string; ativa: boolean }) {
  const atrasada = o.proxima && o.proxima.data < hoje;
  return (
    <Link to={`/obras/${o.id}`} className={css.linha} aria-current={ativa ? 'page' : undefined}>
      <Capa o={o} d={d} />
      <span className={css.textos}>
        <span className={css.cliente}>{o.cliente}</span>
        <span className={css.segunda}>
          <IconeStatus status={o.status} tamanho={16} />
          <span>{NOME_STATUS[o.status]}</span>
        </span>
        {o.montadores.length > 0 && (
          <span className={css.terceira}>
            <NomeMontador nome={o.montadores.map((m) => m.nome.split(' ')[0]).join(', ')} />
          </span>
        )}
      </span>
      {o.proxima && (
        <span className={[css.proxima, atrasada ? css.atrasada : ''].join(' ')}>
          {atrasada ? <Icone nome="alerta" tamanho={16} /> : computador && <Icone nome="calendario" tamanho={16} />}
          {atrasada ? <span className="so-leitor">Atrasada: </span> : null}
          {computador || o.proxima.data === hoje ? formatarDataHoraRelativa(o.proxima.data, o.proxima.hora, hoje) : formatarDataRelativa(o.proxima.data, hoje)}
        </span>
      )}
      {computador && !o.proxima && <span className={css.proxima}>Sem agendamento</span>}
    </Link>
  );
}

/** Lista com altura de linha fixa; acima de 100 obras, só as linhas visíveis são desenhadas. */
function ListaObras({ obras, d, hoje, ativa }: { obras: ResumoObra[]; d: DadosLoja; hoje: string; ativa?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const [faixa, setFaixa] = useState({ ini: 0, fim: 40 });
  const computador = useComputador();
  const virtual = !computador && obras.length > VIRTUAL_ACIMA_DE;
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
    <ul ref={ref} className={[css.lista, computador ? css.gradeObras : ''].join(' ')} style={virtual ? { height: obras.length * ALTURA_LINHA, position: 'relative' } : undefined} aria-label="Obras">
      {visiveis.map((o, k) => (
        <li
          key={o.id}
          style={virtual ? { position: 'absolute', top: (faixa.ini + k) * ALTURA_LINHA, left: 0, right: 0 } : undefined}
          aria-setsize={virtual ? obras.length : undefined}
          aria-posinset={virtual ? faixa.ini + k + 1 : undefined}
        >
          <LinhaObra computador={computador} o={o} d={d} hoje={hoje} ativa={o.id === ativa} />
        </li>
      ))}
    </ul>
  );
}

export default function Obras() {
  const { id } = useParams();
  const dados = useDadosLoja();
  const hoje = useHoje();
  const navigate = useNavigate();
  const [busca, setBusca] = useState('');
  const [filtros, setFiltrosEstado] = useState<Filtros>(() => ({ ...FILTROS_PADRAO, ...lerPreferencia<Partial<Filtros>>('filtros-obras', {}) }));
  const [painel, setPainel] = useState(false);
  const computador = useComputador();
  const setFiltros = (f: Filtros) => {
    setFiltrosEstado(f);
    gravarPreferencia('filtros-obras', f);
  };

  const lista = useMemo(() => (dados ? aplicarFiltros(dados.resumos, filtros, busca, hoje) : []), [dados, filtros, busca, hoje]);
  const contagem = useMemo(() => (dados ? resumoPorStatus(dados.resumos, filtros, busca, hoje) : null), [dados, filtros, busca, hoje]);

  // celular e computador estreito: a obra abre em página própria
  if (id) {
    return (
      <Obra id={id} />
    );
  }

  const ativos = quantidadeFiltrosAtivos(filtros);
  const alternarStatus = (s: Status) => setFiltros({ ...filtros, status: filtros.status.includes(s) ? filtros.status.filter((x) => x !== s) : [...filtros.status, s] });
  const fichas: { chave: string; rotulo: string; remover: () => void }[] = dados
    ? [
        ...(filtros.proxima !== 'qualquer' ? [{ chave: 'p', rotulo: NOME_PROXIMA[filtros.proxima], remover: () => setFiltros({ ...filtros, proxima: 'qualquer' }) }] : []),
        ...filtros.status.map((s) => ({ chave: s, rotulo: NOME_STATUS[s], remover: () => alternarStatus(s) })),
        ...filtros.montadores.map((m) => ({
          chave: m,
          rotulo: m === SEM_MONTADOR ? 'Sem montador' : dados.montador.get(m)?.nome ?? 'Montador',
          remover: () => setFiltros({ ...filtros, montadores: filtros.montadores.filter((x) => x !== m) }),
        })),
        ...filtros.cidades.map((c) => ({ chave: c, rotulo: c, remover: () => setFiltros({ ...filtros, cidades: filtros.cidades.filter((x) => x !== c) }) })),
      ]
    : [];

  const botaoFiltros = (
    <Botao compacto={!computador} variante="secundario" icone="filtro" onClick={() => setPainel(true)}>
      {ativos > 0 ? `Filtros · ${ativos}` : 'Filtros'}
    </Botao>
  );

  const conteudoLista = (
    <>
      <div className={css.ferramentas}>
        <Campo rotulo="Buscar obras" rotuloOculto icone="buscar" type="search" placeholder="Cliente, endereço ou montador" valor={busca} onMudar={setBusca} />
        {computador && botaoFiltros}
      </div>
      {contagem && <ResumoStatus contagem={contagem} />}
      <div className={css.filtrosLinha}>
        {!computador && botaoFiltros}
        <p aria-live="polite">
          {dados ? `${lista.length} ${lista.length === 1 ? 'obra' : 'obras'}` : ''}
        </p>
        <span className={css.ordem}><span className={css.prefixo}>Ordem · </span>{NOME_ORDEM[filtros.ordem]}</span>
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
      {!dados ? (
        <Esqueleto />
      ) : dados.resumos.length === 0 ? (
        <Vazio texto="Nenhuma obra cadastrada. Use o botão Nova obra para começar." />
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
        <>
          {computador && <div className={css.colunas} aria-hidden="true"><span /><span>Cliente</span><span>Status</span><span>Montador</span><span>Próxima visita</span></div>}
          <ListaObras obras={lista} d={dados} hoje={hoje} ativa={id} />
        </>
      )}
      {painel && dados && (
        <PainelFiltros dados={dados} filtros={filtros} busca={busca} hoje={hoje} aplicar={setFiltros} onFechar={() => setPainel(false)} />
      )}
    </>
  );

  const novaObra = computador ? undefined : (
    <Botao variante="principal" compacto icone="mais" onClick={() => navigate('/obras/nova')}>
      Nova obra
    </Botao>
  );

  return (
    <Pagina titulo="Obras" acoes={novaObra} largura="ampla">
      {conteudoLista}
    </Pagina>
  );
}
