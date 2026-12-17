import { Acompanhamento, Atividade } from './ResumoHoje';
import { useComputador } from '../../app/tela';
import { useSessaoAtiva } from '../../app/sessao';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { Foto, Id, Visita } from '../../dominio/tipos';
import { etapa } from '../../dominio/etapas';
import { dataDoCarimbo, diferencaDias, formatarData, formatarDataRelativa, deData, nomeDoDia, somarDias } from '../../dominio/datas';
import { estaAberta, nomeDoTipo } from '../../dominio/pendencias';
import { linkWhatsapp } from '../../dominio/mascaras';
import { useDadosLoja, type DadosLoja } from '../../dados/consultas/dadosLoja';
import { useHoje } from '../../app/hoje';
import { useAvisos } from '../../app/avisos';
import { useConectado } from '../../app/conexao';
import { repo } from '../../app/repositorio';
import { mensagemDeErro } from '../../dados/erros';
import { Botao, BotaoIcone } from '../../interface/Botao';
import { Icone } from '../../interface/Icone';
import { Miniatura } from '../../interface/Miniatura';
import { NomeMontador } from '../../interface/Montador';
import { Esqueleto } from '../../interface/EstadoLista';
import { Pagina, Secao } from '../Pagina';
import { MarcaProduto } from '../acesso/MarcaProduto';
import css from './hoje.module.css';
import VisitaFeita from '../paineis/VisitaFeita';
import AgendarVisita from '../paineis/AgendarVisita';
import Visualizador from '../obra/Visualizador';

const LIMITE_FOTOS = 8;

function tempoAberta(dias: number) {
  return dias <= 0 ? 'Aberta hoje' : dias === 1 ? 'Há 1 dia' : `Há ${dias} dias`;
}

/** Visita no Hoje, sempre no mesmo padrão (o cliente vem antes): nome completo da visita embaixo e, na linha de baixo,
    quem faz a visita (o montador em selo; sem montador, a Equipe da loja). */
function detalheVisita(v: Visita, d: DadosLoja) {
  const montador = v.montador_id ? d.montador.get(v.montador_id)?.nome : null;
  return (
    <>
      <span className={css.tipo}>
        {etapa(v.tipo).nome}
        {v.feita && <span className={css.feita}> · feita</span>}
      </span>
      <span className={css.quem}>{montador ? <NomeMontador selo nome={montador} /> : <span className={css.equipe}>Equipe da loja</span>}</span>
    </>
  );
}

function saudacaoAtual() {
  const hora = new Date().getHours();
  return hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
}

export default function Hoje() {
  const { usuario } = useSessaoAtiva();
  const [saudacao, definirSaudacao] = useState(saudacaoAtual);
  const computador = useComputador();
  const dados = useDadosLoja();
  const hoje = useHoje();
  const avisar = useAvisos();
  const conectado = useConectado();
  const [feita, setFeita] = useState<Id | null>(null);
  const [reagendar, setReagendar] = useState<Visita | null>(null);
  const [todasFotos, setTodasFotos] = useState(false);
  const [visor, setVisor] = useState<{ fotos: Foto[]; indice: number } | null>(null);

  useEffect(() => {
    if (!computador) return;
    const timer = setInterval(() => definirSaudacao(saudacaoAtual()), 60_000);
    return () => clearInterval(timer);
  }, [computador]);

  const titulo = 'Hoje';
  const nome = usuario.nome?.trim().split(/\s+/)[0];
  const abertura = computador ? {
    data: nomeDoDia(hoje) + ', ' + deData(hoje).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }),
    saudacao: nome ? saudacao + ', ' + nome : saudacao,
  } : undefined;
  const dataCompleta = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(deData(hoje));
  if (!dados) {
    return (
      <Pagina titulo={titulo} abertura={abertura} topoCelular={<MarcaProduto variante="cabecalho" />}>
        {!computador && <div className={css.cabecalho}><span className={css.tituloCelular}>Hoje</span><p>{dataCompleta}</p></div>}
        <Esqueleto linhas={5} />
      </Pagina>
    );
  }

  const amanha = somarDias(hoje, 1);
  const naoFeitas = dados.visitas.filter((v) => !v.feita);
  const atrasadas = naoFeitas.filter((v) => v.data < hoje);
  const deHoje = dados.visitas.filter((v) => v.data === hoje);
  const feitas = deHoje.filter((v) => v.feita).length;
  const deAmanha = naoFeitas.filter((v) => v.data === amanha);
  const proximas = naoFeitas.filter((v) => v.data > amanha).slice(0, 5);
  const agendaLivre = !deHoje.length && !deAmanha.length && !proximas.length;
  const fotosNaAgenda = computador && agendaLivre && atrasadas.length === 0;
  const abertas = dados.pendencias.filter(estaAberta).sort((a, b) => a.aberta_em.localeCompare(b.aberta_em));
  const limite = somarDias(hoje, -6);
  const fotos7 = dados.fotos.filter((f) => dataDoCarimbo(f.criada_em) >= limite);
  const fotosHoje = dados.fotos.filter((f) => dataDoCarimbo(f.criada_em) === hoje).length;
  const cliente = (obraId: Id) => dados.cliente.get(dados.obra.get(obraId)?.cliente_id ?? '');

  async function resolver(id: Id) {
    try {
      await repo.resolverPendencia(id);
      avisar('Pendência resolvida.', { desfazer: () => void repo.reabrirPendencia(id) });
    } catch (e) {
      avisar(mensagemDeErro(e), { tipo: 'erro' });
    }
  }

  function irParaAtrasadas() {
    const titulo = document.getElementById('atrasadas-titulo');
    if (!titulo) return;
    titulo.setAttribute('tabindex', '-1');
    titulo.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    titulo.focus({ preventScroll: true });
  }

  const numeros = (
    <dl className={css.numeros} aria-label="Números do dia">
      <div className={css.numero} data-alerta={atrasadas.length > 0 || undefined}>
        <dt>Visitas atrasadas <Icone nome="alerta" tamanho={20} /></dt>
        <dd>
          {atrasadas.length}
          {/* tocar no número leva à visita atrasada: com uma só, abre a obra; com várias, desce até a lista */}
          {atrasadas.length === 1 && (
            <Link to={`/obras/${atrasadas[0]!.obra_id}`} className={css.numeroAcao}>
              <span className="so-leitor">Abrir a visita atrasada de {cliente(atrasadas[0]!.obra_id)?.nome}</span>
            </Link>
          )}
          {atrasadas.length > 1 && (
            <button type="button" className={css.numeroAcao} onClick={irParaAtrasadas}>
              <span className="so-leitor">Ver as visitas atrasadas</span>
            </button>
          )}
        </dd>
      </div>
      <div className={css.numero} data-principal>
        <dt>Visitas hoje <Icone nome="hoje" tamanho={20} /></dt>
        <dd>
          {deHoje.length}
          {feitas > 0 && <span className={css.progresso}>{feitas} {feitas === 1 ? 'feita' : 'feitas'}</span>}
        </dd>
      </div>
      <div className={css.numero}>
        <dt>Pendências abertas <Icone nome="pendencias" tamanho={20} /></dt>
        <dd>{abertas.length}</dd>
      </div>
      <div className={css.numero}>
        <dt>Fotos hoje <Icone nome="camera" tamanho={20} /></dt>
        <dd>{fotosHoje}</dd>
      </div>
    </dl>
  );

  const linhaVisita = (v: Visita, comAcoes: boolean) => {
    const c = cliente(v.obra_id);
    const wa = c ? linkWhatsapp(c.telefone) : null;
    return (
      <li key={v.id} className={css.linha}>
        <Link to={`/obras/${v.obra_id}`} className={css.linhaLink}>
          <span className={[css.hora, 'tabular'].join(' ')}>{v.data > amanha && <small className={css.data}>{formatarData(v.data).slice(0, 5)}</small>}{v.hora}</span>
          <span className={css.linhaTextos}>
            <span className={css.cliente}>{c?.nome}</span>
            {detalheVisita(v, dados)}
          </span>
        </Link>
        {comAcoes && !v.feita && (
          <span className={css.acoesLinha}>
            {wa && (
              <a
                href={conectado ? wa : undefined}
                target="_blank"
                rel="noreferrer"
                className={css.botaoIcone}
                aria-label={`WhatsApp de ${c?.nome}`}
                aria-disabled={!conectado || undefined}
                title={conectado ? 'WhatsApp do cliente' : 'Precisa de conexão'}
              >
                <Icone nome="whatsapp" />
              </a>
            )}
            {computador ? (
              <Botao variante="secundario" compacto icone="feito" aria-label={`Visita feita: ${c?.nome}`} onClick={() => setFeita(v.id)}>
                Feita
              </Botao>
            ) : (
              <BotaoIcone icone="feito" rotulo={`Visita feita: ${c?.nome}`} variante="secundario" onClick={() => setFeita(v.id)} />
            )}
          </span>
        )}
      </li>
    );
  };

  const agenda = (
    <>
      {atrasadas.length > 0 && (
        <Secao titulo="Atrasadas" id="atrasadas" contagem={atrasadas.length}>
          <ul className={css.cartoes}>
            {atrasadas.map((v) => {
              const c = cliente(v.obra_id);
              return (
                <li key={v.id} className={css.cartao}>
                  <Link to={`/obras/${v.obra_id}`} className={css.cartaoLink}>
                    <span className={css.atrasadaQuando}>
                      <Icone nome="alerta" tamanho={16} /> {formatarDataRelativa(v.data, hoje)}, {v.hora}
                    </span>
                    <span className={css.cliente}>{c?.nome}</span>
                    {detalheVisita(v, dados)}
                  </Link>
                  <div className={css.cartaoAcoes}>
                    <Botao variante="principal" compacto onClick={() => setFeita(v.id)}>
                      Visita feita
                    </Botao>
                    <Botao variante="secundario" compacto onClick={() => setReagendar(v)}>
                      Reagendar
                    </Botao>
                  </div>
                </li>
              );
            })}
          </ul>
        </Secao>
      )}
      {!computador && agendaLivre && (
        <section className={css.vazio} aria-label="Agenda">
          <Icone nome="calendario" tamanho={24} /><strong>Sem visitas agendadas de hoje em diante</strong>
        </section>
      )}
      {(computador || deHoje.length > 0) && (
        <Secao titulo="Visitas de hoje" id="hoje" contagem={deHoje.length} acao={<Link className={css.verAgenda} to="/agenda">Ver agenda →</Link>}>
          {deHoje.length ? <ul className={css.lista}>{deHoje.map((v) => linhaVisita(v, true))}</ul> : (
            <div className={css.vazio}><Icone nome="calendario" tamanho={24} /><strong>Agenda livre hoje</strong></div>
          )}
        </Secao>
      )}
      {(computador || deAmanha.length > 0) && (
        <Secao titulo="Visitas de amanhã" id="amanha" contagem={deAmanha.length}>
          {deAmanha.length ? <ul className={css.lista}>{deAmanha.map((v) => linhaVisita(v, false))}</ul> : (
            <div className={css.vazio}><Icone nome="calendario" tamanho={24} /><strong>Agenda livre amanhã</strong></div>
          )}
        </Secao>
      )}
      {proximas.length > 0 && (
        <Secao titulo="Próximas visitas" id="proximas">
          <ul className={css.lista}>{proximas.map((v) => linhaVisita(v, false))}</ul>
        </Secao>
      )}
    </>
  );

  const lateral = (
    <>
      <Secao titulo="Pendências abertas" id="pendencias" contagem={abertas.length}>
        {abertas.length === 0 ? (
          <div className={css.vazio}><Icone nome="marca" tamanho={24} /><strong>Tudo em dia</strong></div>
        ) : (
          <ul className={css.lista}>
            {abertas.map((p) => (
              <li key={p.id} className={css.linha}>
                <Link to={`/obras/${p.obra_id}`} className={css.linhaLink}>
                  <span className={css.linhaTextos}>
                    <span className={css.cliente}>{nomeDoTipo(p.tipo)}</span>
                    <span className={css.detalhePendencia}>
                      {cliente(p.obra_id)?.nome} · {dados.ambiente.get(p.ambiente_id)?.nome} · {tempoAberta(diferencaDias(dataDoCarimbo(p.aberta_em), hoje))}
                    </span>
                  </span>
                </Link>
                <Botao variante="secundario" compacto onClick={() => resolver(p.id)}>
                  Resolver
                </Botao>
              </li>
            ))}
          </ul>
        )}
      </Secao>
    </>
  );

  const fotosVisiveis = todasFotos ? fotos7 : fotos7.slice(0, LIMITE_FOTOS);
  const fotos = (
    <>
      <Secao
        titulo="Fotos dos últimos 7 dias"
        id="fotos"
        contagem={fotos7.length}
        acao={fotos7.length > LIMITE_FOTOS && (
          <button type="button" className={css.alternarFotos} aria-controls="fotos-recentes"
            aria-expanded={todasFotos} onClick={() => setTodasFotos((valor) => !valor)}>
            {todasFotos ? 'Ver menos' : 'Ver todas'}
          </button>
        )}
      >
        {fotos7.length === 0 ? (
          <div className={css.vazio}><Icone nome="galeria" tamanho={24} /><strong>Sem fotos recentes</strong></div>
        ) : (
          <ul className={css.grade} id="fotos-recentes">
            {fotosVisiveis.map((f, i) => (
              <li key={f.id}>
                <button type="button" className={css.foto} onClick={() => setVisor({ fotos: fotos7, indice: i })}>
                  <Miniatura foto={f} alt={`${cliente(f.obra_id)?.nome ?? ''}, ${dados.ambiente.get(f.ambiente_id)?.nome ?? ''}`} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Secao>
    </>
  );

  return (
    <Pagina titulo={titulo} abertura={abertura} topoCelular={<MarcaProduto variante="cabecalho" />} largura="ampla">
      {!computador && <div className={css.cabecalho}><span className={css.tituloCelular}>Hoje</span><p>{dataCompleta}</p></div>}
      <div className={css.painel}>
        <div className={css.areaNumeros}>{numeros}</div>
        <div className={css.areaAgenda}>
          {agenda}
          {fotosNaAgenda && fotos}
        </div>
        <div className={css.resumos}>
          <div className={css.areaPendencias} data-abertas={abertas.length > 0 || undefined}>
            {lateral}
            <Acompanhamento dados={dados} />
          </div>
          <div className={css.areaFotos}>
            {!fotosNaAgenda && fotos}
            <Atividade dados={dados} hoje={hoje} />
          </div>
        </div>
      </div>
      {feita && <VisitaFeita visitaId={feita} onFechar={() => setFeita(null)} />}
      {reagendar && <AgendarVisita obraId={reagendar.obra_id} visitaId={reagendar.id} onFechar={() => setReagendar(null)} />}
      {visor && <Visualizador fotos={visor.fotos} inicial={visor.indice} onFechar={() => setVisor(null)} />}
    </Pagina>
  );
}
