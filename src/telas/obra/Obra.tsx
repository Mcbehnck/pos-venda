import { lazy, Suspense, useState } from 'react';
import { Navigate } from 'react-router';
import type { Id, TipoVisita, Visita } from '../../dominio/tipos';
import { situacaoEtapas, tipoSugerido, proximaVisita, type SituacaoEtapa } from '../../dominio/visitas';
import { etapa } from '../../dominio/etapas';
import { estaAberta } from '../../dominio/pendencias';
import { enderecoEmLinha, linkLigacao, linkMapa, linkWhatsapp } from '../../dominio/mascaras';
import { formatarDataHoraRelativa } from '../../dominio/datas';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { useHoje } from '../../app/hoje';
import { useTela } from '../../app/tela';
import { useConectado } from '../../app/conexao';
import { Botao } from '../../interface/Botao';
import { Icone, type NomeIcone } from '../../interface/Icone';
import { SeloStatus } from '../../interface/Status';
import { Regua } from '../../interface/Regua';
import { Esqueleto } from '../../interface/EstadoLista';
import { Pagina } from '../Pagina';
import { SecaoAmbientes, SecaoDados, SecaoFotos, SecaoPendencias, SecaoVisitas } from './secoes';
import css from './obra.module.css';

const AgendarVisita = lazy(() => import('../paineis/AgendarVisita'));
const VisitaFeita = lazy(() => import('../paineis/VisitaFeita'));

type Aba = 'fotos' | 'visitas' | 'pendencias' | 'ambientes' | 'dados';
const ABAS: { id: Aba; nome: string }[] = [
  { id: 'fotos', nome: 'Fotos' },
  { id: 'visitas', nome: 'Visitas' },
  { id: 'pendencias', nome: 'Pendências' },
  { id: 'ambientes', nome: 'Ambientes' },
  { id: 'dados', nome: 'Dados' },
];

export type Abrir = { tipo: 'agendar'; tipoVisita?: TipoVisita; visitaId?: Id } | { tipo: 'feita'; visitaId: Id } | null;

function Contato({ href, icone, rotulo, motivo }: { href: string | null; icone: NomeIcone; rotulo: string; motivo: string }) {
  if (!href) {
    return (
      <span className={css.contato} aria-disabled="true" title={motivo}>
        <Icone nome={icone} tamanho={20} />
        <span>{rotulo}</span>
        <span className="so-leitor">: {motivo}</span>
      </span>
    );
  }
  return (
    <a className={css.contato} href={href} target={href.startsWith('tel:') ? undefined : '_blank'} rel="noreferrer">
      <Icone nome={icone} tamanho={20} />
      <span>{rotulo}</span>
    </a>
  );
}

export default function Obra({ id, embutida }: { id: Id; embutida?: boolean }) {
  const dados = useDadosLoja();
  const hoje = useHoje();
  const tela = useTela();
  const conectado = useConectado();
  const [aba, setAba] = useState<Aba>('fotos');
  const [abrir, setAbrir] = useState<Abrir>(null);

  if (!dados) {
    return (
      <Pagina titulo="Obra" voltar="/obras">
        <Esqueleto linhas={4} altura={96} />
      </Pagina>
    );
  }
  const obra = dados.obra.get(id);
  if (!obra) return <Navigate to="/obras" replace />;

  const cliente = dados.cliente.get(obra.cliente_id);
  const visitas = dados.visitasDaObra.get(id) ?? [];
  const pendencias = dados.pendenciasDaObra.get(id) ?? [];
  const ambientes = dados.ambientesDaObra.get(id) ?? [];
  const status = dados.status.get(id)!;
  const situacao = situacaoEtapas(visitas, hoje);
  const abertas = pendencias.filter(estaAberta);
  const computador = tela !== 'celular';
  const semTelefone = 'Cliente sem telefone cadastrado';
  const wa = cliente ? linkWhatsapp(cliente.telefone) : null;

  const montadoresPorAmbiente = ambientes
    .filter((a) => a.montador_id)
    .map((a) => `${a.nome}: ${dados.montador.get(a.montador_id!)?.nome ?? ''}`)
    .join(' · ');

  function aoMarca(s: SituacaoEtapa) {
    if (!s.visita) setAbrir({ tipo: 'agendar', tipoVisita: s.tipo });
    else if (!s.visita.feita) setAbrir({ tipo: 'agendar', visitaId: s.visita.id });
    else irPara('visitas');
  }
  function irPara(a: Aba) {
    if (computador) document.getElementById(`obra-${a}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else setAba(a);
  }

  const proxima = proximaVisita(visitas, hoje);
  let passo: { titulo: string; texto?: string; acoes: React.ReactNode; alerta?: boolean };
  const descricao = (v: Visita) =>
    [etapa(v.tipo).nome, formatarDataHoraRelativa(v.data, v.hora, hoje), v.montador_id ? dados.montador.get(v.montador_id)?.nome : null].filter(Boolean).join(' · ');
  if (proxima && proxima.data <= hoje) {
    passo = {
      titulo: proxima.data === hoje ? 'Visita de hoje' : 'Visita atrasada',
      alerta: proxima.data < hoje,
      texto: descricao(proxima),
      acoes: (
        <>
          <Botao variante="principal" compacto onClick={() => setAbrir({ tipo: 'feita', visitaId: proxima.id })}>
            Visita feita
          </Botao>
          <Botao variante="secundario" compacto onClick={() => setAbrir({ tipo: 'agendar', visitaId: proxima.id })}>
            Reagendar
          </Botao>
        </>
      ),
    };
  } else if (proxima) {
    passo = {
      titulo: 'Próxima visita',
      texto: descricao(proxima),
      acoes: (
        <Botao variante="secundario" compacto onClick={() => setAbrir({ tipo: 'agendar', visitaId: proxima.id })}>
          Alterar
        </Botao>
      ),
    };
  } else if (abertas.length > 0) {
    passo = {
      titulo: 'Pendências abertas',
      texto: abertas.length === 1 ? '1 pendência aberta' : `${abertas.length} pendências abertas`,
      acoes: (
        <Botao variante="secundario" compacto onClick={() => irPara('pendencias')}>
          Ver pendências
        </Botao>
      ),
    };
  } else if (status === 'concluida') {
    passo = { titulo: 'Obra concluída', acoes: null };
  } else {
    const t = tipoSugerido(visitas);
    passo = {
      titulo: `Agendar ${etapa(t).nome.toLowerCase()}`,
      acoes: (
        <Botao variante="principal" compacto onClick={() => setAbrir({ tipo: 'agendar', tipoVisita: t })}>
          Agendar
        </Botao>
      ),
    };
  }

  const secoes: Record<Aba, React.ReactNode> = {
    fotos: <SecaoFotos obraId={id} />,
    visitas: <SecaoVisitas obraId={id} abrir={setAbrir} />,
    pendencias: <SecaoPendencias obraId={id} />,
    ambientes: <SecaoAmbientes obraId={id} />,
    dados: <SecaoDados obraId={id} />,
  };

  return (
    <Pagina titulo={cliente?.nome ?? 'Obra'} voltar={embutida ? undefined : '/obras'} largura={embutida ? 'coluna' : 'larga'}>
      <div className={css.obra}>
        <header className={css.cabecalho}>
          <div className={css.cabecalhoTextos}>
            <SeloStatus status={status} />
            <p className={css.endereco}>{enderecoEmLinha(obra)}</p>
            {montadoresPorAmbiente && <p className={css.montadores}>{montadoresPorAmbiente}</p>}
          </div>
          <div className={css.contatos}>
            <Contato href={cliente ? linkLigacao(cliente.telefone) : null} icone="ligar" rotulo="Ligar" motivo={semTelefone} />
            <Contato href={wa && conectado ? wa : null} icone="whatsapp" rotulo="WhatsApp" motivo={!wa ? semTelefone : 'Precisa de conexão'} />
            <Contato href={linkMapa(obra)} icone="mapa" rotulo="Mapa" motivo="Endereço incompleto" />
          </div>
        </header>

        <section className={css.regua} aria-label="Etapas da obra">
          <Regua situacao={situacao} hoje={hoje} onMarca={aoMarca} completa />
        </section>

        <section className={css.passo} data-alerta={passo.alerta || undefined} aria-labelledby="proximo-passo">
          <div>
            <h2 id="proximo-passo" className={css.passoTitulo}>
              {passo.alerta && <Icone nome="alerta" tamanho={18} />} {passo.titulo}
            </h2>
            {passo.texto && <p className={css.passoTexto}>{passo.texto}</p>}
          </div>
          {passo.acoes && <div className={css.passoAcoes}>{passo.acoes}</div>}
        </section>

        {computador ? (
          <div className={css.secoes}>
            <div className={css.secoesConteudo}>
              {ABAS.map((a) => (
                <section key={a.id} id={`obra-${a.id}`} className={css.secaoComputador} aria-labelledby={`obra-${a.id}-t`}>
                  <h2 id={`obra-${a.id}-t`} className={css.secaoTitulo}>
                    {a.nome}
                  </h2>
                  {secoes[a.id]}
                </section>
              ))}
            </div>
            <nav className={css.indice} aria-label="Seções da obra">
              <ul>
                {ABAS.map((a) => (
                  <li key={a.id}>
                    <a href={`#obra-${a.id}`} onClick={(e) => (e.preventDefault(), irPara(a.id))}>
                      {a.nome}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        ) : (
          <>
            <div role="tablist" aria-label="Seções da obra" className={[css.abas, 'rolagem-oculta'].join(' ')}>
              {ABAS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="tab"
                  id={`aba-${a.id}`}
                  aria-selected={aba === a.id}
                  aria-controls={`painel-${a.id}`}
                  tabIndex={aba === a.id ? 0 : -1}
                  className={css.aba}
                  onClick={() => setAba(a.id)}
                  onKeyDown={(e) => {
                    const i = ABAS.findIndex((x) => x.id === aba);
                    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                    if (!d) return;
                    const prox = ABAS[(i + d + ABAS.length) % ABAS.length]!;
                    setAba(prox.id);
                    document.getElementById(`aba-${prox.id}`)?.focus();
                  }}
                >
                  {a.nome}
                  {a.id === 'pendencias' && abertas.length > 0 && <span className={css.abaContagem}>{abertas.length}</span>}
                </button>
              ))}
            </div>
            <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`} className={css.painelAba}>
              {secoes[aba]}
            </div>
          </>
        )}
      </div>
      <Suspense fallback={null}>
        {abrir?.tipo === 'agendar' && <AgendarVisita obraId={id} tipo={abrir.tipoVisita} visitaId={abrir.visitaId} onFechar={() => setAbrir(null)} />}
        {abrir?.tipo === 'feita' && <VisitaFeita visitaId={abrir.visitaId} onFechar={() => setAbrir(null)} />}
      </Suspense>
    </Pagina>
  );
}
