import { lazy, Suspense, useEffect, useRef, useState } from 'react';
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
import { Ocupacao } from '../../interface/Ocupacao';
import { Esqueleto } from '../../interface/EstadoLista';
import { Pagina } from '../Pagina';
import { NomeMontador } from '../../interface/Montador';
import css from './agenda.module.css';

const AgendarVisita = lazy(() => import('../paineis/AgendarVisita'));

const EQUIPE = 'Equipe da loja';

type Pedido = { montadorId: Id | null; data: string };

function nomeCliente(d: DadosLoja, v: Visita) {
  return d.cliente.get(d.obra.get(v.obra_id)?.cliente_id ?? '')?.nome ?? '';
}

/** Agenda: um dia no celular (montadores, Equipe da loja, linha do tempo); semana no computador (montadores × dias). */
export default function Agenda() {
  const dados = useDadosLoja();
  const hoje = useHoje();
  const tela = useTela();
  const [dia, setDia] = useState(hoje);
  const [calendario, setCalendario] = useState(false);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [obraEscolhida, setObraEscolhida] = useState<{ obraId: Id; pedido: Pedido } | null>(null);
  const semana = diasDaSemana(dia);
  const computador = tela !== 'celular';
  const faixa = useRef<HTMLUListElement>(null);
  const temDados = !!dados;

  // na faixa da semana, o dia escolhido fica sempre à vista (a faixa rola de lado em telas estreitas)
  useEffect(() => {
    const ul = faixa.current;
    const botao = ul?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!ul || !botao) return;
    const esq = botao.offsetLeft - ul.offsetLeft;
    if (esq < ul.scrollLeft || esq + botao.offsetWidth > ul.scrollLeft + ul.clientWidth) {
      ul.scrollLeft = esq - (ul.clientWidth - botao.offsetWidth) / 2;
    }
  }, [dia, computador, temDados]);

  const navegacao = (
    <div className={css.navegacao}>
      <BotaoIcone icone="voltar" rotulo={computador ? 'Semana anterior' : 'Dia anterior'} onClick={() => setDia(somarDias(dia, computador ? -7 : -1))} />
      <button type="button" className={css.periodo} onClick={() => setCalendario(true)}>
        {formatarData(semana[0]!).slice(0, 5)} a {formatarData(semana[6]!).slice(0, 5)}
        <span className="so-leitor">, escolher semana</span>
      </button>
      <BotaoIcone icone="avancar" rotulo={computador ? 'Próxima semana' : 'Próximo dia'} onClick={() => setDia(somarDias(dia, computador ? 7 : 1))} />
      <Botao variante="secundario" compacto onClick={() => setDia(hoje)} disabled={computador ? inicioSemana(dia) === inicioSemana(hoje) : dia === hoje}>
        Hoje
      </Botao>
    </div>
  );

  let conteudo: React.ReactNode = <Esqueleto linhas={4} />;
  if (dados) {
    const grupos: { id: Id | null; nome: string }[] = [...dados.montadores.map((m) => ({ id: m.id as Id | null, nome: m.nome })), { id: null, nome: EQUIPE }];
    if (computador) {
      const linhaGrade = (g: { id: Id | null; nome: string }) => (
        <tr key={g.id ?? 'equipe'}>
          <th scope="row" className={css.nomeLinha}>
            {g.id ? <NomeMontador nome={g.nome} /> : g.nome}
          </th>
          {semana.map((d) => {
            const vs = agendaDoDia(dados.visitas, d).get(g.id) ?? [];
            return (
              <td key={d} className={css.celula} data-hoje={d === hoje || undefined}>
                <div className={css.celulaConteudo}>
                  {vs.length > 0 && (
                    <>
                      <Ocupacao visitas={vs} />
                      <ul className={css.visitasCelula}>
                        {vs.map((v) => (
                          <li key={v.id}>
                            <Link to={`/obras/${v.obra_id}`} className={css.visita} data-feita={v.feita || undefined}>
                              <span>
                                <span className={[css.horaVisita, 'tabular'].join(' ')}>{v.hora}</span> {nomeCliente(dados, v)}
                              </span>
                              <span className={css.tipoVisita}>{etapa(v.tipo).curto}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <button
                    type="button"
                    className={css.agendarCelula}
                    onClick={() => setPedido({ montadorId: g.id, data: d })}
                    aria-label={`Agendar para ${g.nome} em ${formatarData(d)}`}
                    title="Agendar"
                  >
                    <Icone nome="mais" tamanho={20} />
                  </button>
                </div>
              </td>
            );
          })}
        </tr>
      );
      const colunas = (
        <colgroup>
          <col className={css.colunaNome} />
          {semana.map((d) => (
            <col key={d} />
          ))}
        </colgroup>
      );
      const cabecalho = (visivel: boolean) => (
        <thead className={visivel ? undefined : 'so-leitor'}>
          <tr>
            <th scope="col" className={css.cantoGrade}>
              {visivel ? 'Montador' : 'Equipe'}
            </th>
            {semana.map((d) => (
              <th key={d} scope="col" className={css.cabecalhoDia} data-hoje={d === hoje || undefined}>
                {formatarDiaCurto(d)}
                {d === hoje && <span className="so-leitor"> (hoje)</span>}
              </th>
            ))}
          </tr>
        </thead>
      );
      conteudo = (
        <div className={css.gradeRolagem}>
          <div className={css.blocoGrade}>
            <table className={css.grade}>
              <caption className="so-leitor">Visitas da semana por montador</caption>
              {colunas}
              {cabecalho(true)}
              <tbody>{grupos.filter((g) => g.id !== null).map(linhaGrade)}</tbody>
            </table>
          </div>
          <div className={css.blocoGrade}>
            <table className={css.grade}>
              <caption className="so-leitor">Visitas da semana da equipe da loja</caption>
              {colunas}
              {cabecalho(false)}
              <tbody>{grupos.filter((g) => g.id === null).map(linhaGrade)}</tbody>
            </table>
          </div>
        </div>
      );
    } else {
      const doDia = agendaDoDia(dados.visitas, dia);
      const linha = dados.visitas.filter((v) => v.data === dia).sort((a, b) => a.hora.localeCompare(b.hora));
      // cada montador (e a Equipe da loja) é uma linha: nome, ocupação e horários; o detalhe fica na linha do tempo
      const linhaGrupo = (g: { id: Id | null; nome: string }) => {
        const vs = doDia.get(g.id) ?? [];
        return (
          <li key={g.id ?? 'equipe'} className={css.grupo}>
            <div className={css.grupoTopo}>
              <span className={css.grupoNome}>{g.id ? <NomeMontador nome={g.nome} /> : g.nome}</span>
              {vs.length === 0 && <span className={css.livre}>Livre</span>}
              <BotaoIcone icone="mais" rotulo={`Agendar para ${g.nome}`} onClick={() => setPedido({ montadorId: g.id, data: dia })} />
            </div>
            {vs.length > 0 && (
              <div className={css.ocupacaoGrupo}>
                <Ocupacao visitas={vs} />
                <p className={css.horasGrupo}>{vs.map((v) => v.hora).join(' · ')}</p>
              </div>
            )}
          </li>
        );
      };
      conteudo = (
        <>
          <ul ref={faixa} className={css.faixaSemana} aria-label="Dias da semana">
            {semana.map((d) => {
              const n = dados.visitas.filter((v) => v.data === d).length;
              return (
                <li key={d}>
                  <button type="button" className={css.diaSemana} aria-pressed={d === dia} aria-current={d === hoje ? 'date' : undefined} data-hoje={d === hoje || undefined} onClick={() => setDia(d)}>
                    <span className={css.nomeDia}>{nomeDoDia(d)}</span>
                    <strong>{deData(d).getDate()}</strong>
                    <span className={css.contagemDia}>
                      {n}
                      <span className="so-leitor"> {n === 1 ? 'visita' : 'visitas'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <h2 className={css.diaTitulo}>{formatarDiaCurto(dia)}</h2>
          <h3 className={css.grupoTitulo}>Montadores</h3>
          <ul className={css.grupos}>{grupos.filter((g) => g.id !== null).map(linhaGrupo)}</ul>
          <ul className={[css.grupos, css.gruposEquipe].join(' ')}>{grupos.filter((g) => g.id === null).map(linhaGrupo)}</ul>
          <h2 className={css.diaTitulo}>Linha do tempo</h2>
          {linha.length === 0 ? (
            <p className={css.vazio}>Nenhuma visita neste dia.</p>
          ) : (
            <ol className={css.linhaTempo}>
              {linha.map((v) => (
                <li key={v.id}>
                  <Link to={`/obras/${v.obra_id}`} className={css.itemTempo} data-feita={v.feita || undefined}>
                    <span className={[css.horaTempo, 'tabular'].join(' ')}>{v.hora}</span>
                    <span className={css.textosTempo}>
                      <strong>{nomeCliente(dados, v)}</strong>
                      <span>
                        {etapa(v.tipo).nome}
                        {v.feita && ' · feita'}
                      </span>
                      <span className={css.quemTempo}>{v.montador_id ? <NomeMontador nome={dados.montador.get(v.montador_id)?.nome ?? ''} /> : EQUIPE}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </>
      );
    }
  }

  return (
    <Pagina titulo="Agenda" largura={computador ? 'total' : 'normal'}>
      {navegacao}
      {conteudo}
      {calendario && (
        <Calendario titulo="Escolher semana" modo={computador ? 'semana' : 'dia'} valor={dia} permitirLimpar={false} onEscolher={(d) => d && setDia(d)} onFechar={() => setCalendario(false)} />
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
      <Suspense fallback={null}>
        {obraEscolhida && (
          <AgendarVisita
            obraId={obraEscolhida.obraId}
            doMontador={obraEscolhida.pedido.montadorId ? obraEscolhida.pedido : undefined}
            data={obraEscolhida.pedido.data}
            onFechar={() => setObraEscolhida(null)}
          />
        )}
      </Suspense>
    </Pagina>
  );
}
