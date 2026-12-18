import { useState } from 'react';
import { Link } from 'react-router';
import type { Id, Visita } from '../../dominio/tipos';
import { agendaDoDia } from '../../dominio/agenda';
import { deData, diasDaSemana, formatarData, formatarDiaCurto, nomeDoDia, somarDias, inicioSemana } from '../../dominio/datas';
import { etapa } from '../../dominio/etapas';
import { useDadosLoja, type DadosLoja } from '../../dados/consultas/dadosLoja';
import { useHoje } from '../../app/hoje';
import { useTela } from '../../app/tela';
import { Botao, BotaoIcone } from '../../interface/Botao';
import { Calendario } from '../../interface/Calendario';
import { Escolha } from '../../interface/Escolha';
import { Icone } from '../../interface/Icone';
import { Janela } from '../../interface/Janela';
import { Esqueleto } from '../../interface/EstadoLista';
import { Pagina } from '../Pagina';
import { NomeMontador } from '../../interface/Montador';
import css from './agenda.module.css';
import AgendarVisita from '../paineis/AgendarVisita';
import VisitaFeita from '../paineis/VisitaFeita';

const EQUIPE = 'Equipe da loja';

type Pedido = { montadorId: Id | null; data: string };

function nomeCliente(d: DadosLoja, v: Visita) {
  return d.cliente.get(d.obra.get(v.obra_id)?.cliente_id ?? '')?.nome ?? '';
}

function estado(v: Visita, hoje: string) {
  return v.feita ? 'Realizada' : v.data < hoje ? 'Atrasada' : 'Agendada';
}

function totalVisitas(n: number) {
  return n === 1 ? '1 visita' : `${n} visitas`;
}

function Resumo({ visitas, hoje }: { visitas: Visita[]; hoje: string }) {
  const realizadas = visitas.filter((v) => v.feita).length;
  const atrasadas = visitas.filter((v) => estado(v, hoje) === 'Atrasada').length;
  return (
    <dl className={css.resumo} aria-label="Resumo da semana" aria-live="polite">
      <div><dt>Visitas na semana</dt><dd>{visitas.length}</dd></div>
      <div><dt>Realizadas</dt><dd>{realizadas}</dd></div>
      <div><dt>Agendadas</dt><dd>{visitas.length - realizadas - atrasadas}</dd></div>
      <div data-alerta={atrasadas > 0 || undefined}><dt>Atrasadas</dt><dd>{atrasadas}</dd></div>
    </dl>
  );
}

export default function Agenda() {
  const dados = useDadosLoja();
  const hoje = useHoje();
  const computador = useTela() !== 'celular';
  const [modo, setModo] = useState<'dia' | 'semana'>('semana');
  const semanal = computador && modo === 'semana';
  const [dia, setDia] = useState(hoje);
  const [calendario, setCalendario] = useState(false);
  const [filtro, setFiltro] = useState<Id | null>(null);
  const [filtrando, setFiltrando] = useState(false);
  const [detalhe, setDetalhe] = useState<Id | null>(null);
  const [feita, setFeita] = useState<Id | null>(null);
  const [editar, setEditar] = useState<Visita | null>(null);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [obraEscolhida, setObraEscolhida] = useState<{ obraId: Id; pedido: Pedido } | null>(null);
  if (!dados) return <Pagina titulo="Agenda"><Esqueleto linhas={4} /></Pagina>;

  const semana = diasDaSemana(dia);
  const todos = [...dados.montadores.map(({ id, nome }) => ({ id, nome })), { id: null, nome: EQUIPE }];
  const opcoes = todos.map((g) => ({ valor: g.id ?? 'equipe', rotulo: g.nome }));
  const selecionado = opcoes.find((o) => o.valor === filtro);
  const grupos = todos.filter((g) => !selecionado || (g.id ?? 'equipe') === filtro);
  const visitas = dados.visitas.filter((v) => semana.includes(v.data) && (!selecionado || (v.montador_id ?? 'equipe') === filtro));
  const totais = new Map(semana.map((d) => [d, visitas.filter((v) => v.data === d).length]));
  const porDia = new Map(semana.map((d) => [d, agendaDoDia(visitas, d)]));
  const atual = dados.visitas.find((v) => v.id === detalhe);
  const obra = atual && dados.obra.get(atual.obra_id);
  const dataInicial = semanal && semana.includes(hoje) ? hoje : dia;
  const periodo = semanal
    ? new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).formatRange(deData(semana[0]!), deData(semana[6]!))
    : formatarData(dia);

  const cartoes = (lista: Visita[]) => {
    return (
      <ul className={css.cartoes}>
        {lista.map((v) => {
          const situacao = estado(v, hoje);
          return (
            <li key={v.id}>
              <button type="button" className={css.visita} data-estado={situacao} onClick={() => setDetalhe(v.id)}>
                <strong className={css.hora}>
                  {v.hora}
                  {situacao !== 'Agendada' && <Icone nome={v.feita ? 'feito' : 'alerta'} tamanho={16} />}
                  <span className="so-leitor"> {situacao}</span>
                </strong>
                <strong>{nomeCliente(dados, v)}</strong>
                <span>{etapa(v.tipo).nome}</span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  };

  const renderGrade = (linhas: typeof grupos, legenda: string) => (
    <div className={css.rolagem}>
      <table className={css.grade}>
        <caption className="so-leitor">{legenda}</caption>
        <thead>
          <tr>
            <th scope="col">Responsável</th>
            {semana.map((d) => (
              <th key={d} scope="col" aria-current={d === hoje ? 'date' : undefined}>
                <button type="button" className={css.diaSemana} onClick={() => { setDia(d); setModo('dia'); }}>
                  <strong>{nomeDoDia(d).slice(0, 3)} {formatarData(d).slice(0, 5)}</strong>
                  <span>{totalVisitas(totais.get(d)!)}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((g) => (
            <tr key={g.id ?? 'equipe'}>
              <th scope="row">{g.id ? <NomeMontador nome={g.nome} /> : g.nome}</th>
              {semana.map((d) => {
                const vs = porDia.get(d)!.get(g.id) ?? [];
                return (
                  <td key={d}>
                    {vs.length > 0 && cartoes(vs.slice(0, 2))}
                    {vs.length > 2 && (
                      <details className={css.outras}>
                        <summary>
                          <span className="so-leitor">Mais visitas às </span>
                          {vs.slice(2).map((v) => v.hora).join(' · ')}
                        </summary>
                        {cartoes(vs.slice(2))}
                      </details>
                    )}
                    <button type="button" className={css.agendar} onClick={() => setPedido({ montadorId: g.id, data: d })}
                      aria-label={`Agendar para ${g.nome} em ${formatarData(d)}`}>
                      {vs.length === 0 && <span>Livre</span>}
                      <Icone nome="mais" tamanho={16} />
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <Pagina titulo="Agenda" largura={computador ? 'ampla' : 'normal'}>
      <div className={css.barra}>
        <div className={css.navegacao}>
          <BotaoIcone icone="voltar" rotulo={semanal ? 'Semana anterior' : 'Dia anterior'} onClick={() => setDia(somarDias(dia, semanal ? -7 : -1))} />
          <button type="button" className={css.periodo} onClick={() => setCalendario(true)}>
            {periodo}<span className="so-leitor">, escolher {semanal ? 'semana' : 'dia'}</span>
          </button>
          <BotaoIcone icone="avancar" rotulo={semanal ? 'Próxima semana' : 'Próximo dia'} onClick={() => setDia(somarDias(dia, semanal ? 7 : 1))} />
          <Botao compacto onClick={() => setDia(hoje)} disabled={semanal ? inicioSemana(dia) === inicioSemana(hoje) : dia === hoje}>Hoje</Botao>
        </div>
        {computador && (
          <div className={css.modo} role="group" aria-label="Visualização">
            <button type="button" aria-pressed={!semanal} onClick={() => setModo('dia')}>Dia</button>
            <button type="button" aria-pressed={semanal} onClick={() => setModo('semana')}>Semana</button>
          </div>
        )}
        <Botao compacto className={css.filtro} onClick={() => setFiltrando(true)} aria-label={`Filtrar por montador, ${selecionado?.rotulo ?? 'Todos'}`}>
          <span className={css.rotuloFiltro}><Icone nome="montador" tamanho={16} /><span>{selecionado?.rotulo ?? 'Todos'}</span></span>
        </Botao>
        <Botao compacto variante="principal" icone="mais" onClick={() => setPedido({ montadorId: grupos.length === 1 ? grupos[0]!.id : null, data: dataInicial })}>Agendar visita</Botao>
      </div>
      <Resumo visitas={visitas} hoje={hoje} />
      {semanal ? (
        <>
          {renderGrade(grupos.filter((g) => g.id !== null), 'Visitas da semana por montador')}
          {renderGrade(grupos.filter((g) => g.id === null), 'Visitas da semana da equipe da loja')}
        </>
      ) : (
        <>
          <ul className={css.faixa} aria-label="Dias da semana">
            {semana.map((d) => {
              const n = totais.get(d)!;
              return (
                <li key={d}>
                  <button type="button" aria-pressed={d === dia} aria-current={d === hoje ? 'date' : undefined} onClick={() => setDia(d)}>
                    {nomeDoDia(d).slice(0, 3)}<strong>{deData(d).getDate()}</strong>
                    <span>{n}<span className="so-leitor"> {n === 1 ? 'visita' : 'visitas'}</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
          <h2 className={css.titulo}>
            {formatarDiaCurto(dia)}
            <span>{totalVisitas(totais.get(dia)!)}</span>
          </h2>
          {grupos.map((g) => {
            const vs = porDia.get(dia)!.get(g.id) ?? [];
            return (
              <section className={css.grupo} key={g.id ?? 'equipe'}>
                <div className={css.topo}>
                  <h3>{g.id ? <NomeMontador nome={g.nome} /> : g.nome}</h3>
                  {!vs.length && <span>Livre</span>}
                  <BotaoIcone icone="mais" rotulo={`Agendar para ${g.nome}`} onClick={() => setPedido({ montadorId: g.id, data: dia })} />
                </div>
                {vs.length > 0 && cartoes(vs)}
              </section>
            );
          })}
        </>
      )}
      {filtrando && (
        <Escolha titulo="Filtrar por montador" valor={selecionado?.valor ?? null} opcaoVazia="Todos"
          opcoes={opcoes} onEscolher={setFiltro} onFechar={() => setFiltrando(false)} />
      )}
      {atual && (
        <Janela titulo={nomeCliente(dados, atual)} sobretitulo={estado(atual, hoje)} onFechar={() => setDetalhe(null)}>
          <div className={css.detalhe}>
            <strong>{formatarData(atual.data)} · {atual.hora}</strong>
            <p>{etapa(atual.tipo).nome} · {dados.montador.get(atual.montador_id ?? '')?.nome ?? EQUIPE}</p>
            {obra && <p>{[obra.rua, obra.numero, obra.complemento, obra.bairro, obra.cidade].filter(Boolean).join(', ')}</p>}
            {atual.observacao && <p>{atual.observacao}</p>}
            <Link to={`/obras/${atual.obra_id}`}>Abrir obra</Link>
            {!atual.feita && (
              <>
                <Botao onClick={() => { setDetalhe(null); setEditar(atual); }}>Reagendar</Botao>
                <Botao variante="principal" onClick={() => { setDetalhe(null); setFeita(atual.id); }}>Visita feita</Botao>
              </>
            )}
          </div>
        </Janela>
      )}
      {calendario && (
        <Calendario titulo={semanal ? 'Escolher semana' : 'Escolher dia'} modo={semanal ? 'semana' : 'dia'} valor={dia} permitirLimpar={false} onEscolher={(d) => d && setDia(d)} onFechar={() => setCalendario(false)} />
      )}
      {pedido && dados && (
        <Escolha
          titulo={`Agendar em ${formatarData(pedido.data)}: escolha a obra`}
          busca
          opcoes={[...dados.resumos]
            .filter((o) => pedido.montadorId === null || o.montadores.some((m) => m.id === pedido.montadorId))
            .concat(pedido.montadorId === null ? [] : dados.resumos.filter((o) => !o.montadores.some((m) => m.id === pedido.montadorId)))
            .map((o) => ({ valor: o.id, rotulo: o.cliente, detalhe: [o.bairro, o.montadores.map((m) => m.nome).join(', ')].filter(Boolean).join(' · ') }))}
          valor={null}
          vazio="Nenhuma obra cadastrada."
          onEscolher={(id) => id && setObraEscolhida({ obraId: id, pedido })}
          onFechar={() => setPedido(null)}
        />
      )}
      {editar && <AgendarVisita obraId={editar.obra_id} visitaId={editar.id} onFechar={() => setEditar(null)} />}
      {feita && <VisitaFeita visitaId={feita} onFechar={() => setFeita(null)} />}
      {obraEscolhida && (
        <AgendarVisita
          obraId={obraEscolhida.obraId}
          doMontador={obraEscolhida.pedido.montadorId ? obraEscolhida.pedido : undefined}
          data={obraEscolhida.pedido.data}
          onFechar={() => setObraEscolhida(null)}
        />
      )}
    </Pagina>
  );
}
