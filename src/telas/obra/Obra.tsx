import { useState } from 'react';
import { Navigate } from 'react-router';
import type { Id, TipoVisita } from '../../dominio/tipos';
import { situacaoEtapas, tipoSugerido, proximaVisita, type SituacaoEtapa } from '../../dominio/visitas';
import { etapa } from '../../dominio/etapas';
import { estaAberta } from '../../dominio/pendencias';
import { enderecoEmLinha, linkLigacao, linkMapa, linkWhatsapp } from '../../dominio/mascaras';
import { formatarDataHoraRelativa } from '../../dominio/datas';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { useComputador } from '../../app/tela';
import { useHoje } from '../../app/hoje';
import { useConectado } from '../../app/conexao';
import { Botao, BotaoIcone } from '../../interface/Botao';
import { Icone, type NomeIcone } from '../../interface/Icone';
import { NomeMontador } from '../../interface/Montador';
import { IconeStatus } from '../../interface/Status';
import { NOME_STATUS } from '../../dominio/status';
import { Regua } from '../../interface/Regua';
import { Esqueleto } from '../../interface/EstadoLista';
import { Pagina } from '../Pagina';
import { SecaoAmbientes, SecaoDados, SecaoFotos, SecaoPendencias, SecaoVisitas } from './secoes';
import css from './obra.module.css';
import AgendarVisita from '../paineis/AgendarVisita';
import VisitaFeita from '../paineis/VisitaFeita';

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
  const computador = useComputador();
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
  const semTelefone = 'Cliente sem telefone cadastrado';
  const wa = cliente ? linkWhatsapp(cliente.telefone) : null;

  // um nome por montador, com os ambientes dele ao lado
  const porMontador = new Map<string, string[]>();
  for (const a of ambientes) if (a.montador_id) porMontador.set(a.montador_id, [...(porMontador.get(a.montador_id) ?? []), a.nome]);
  const montadoresPorAmbiente =
    porMontador.size > 0 ? (
      <>
        {[...porMontador].map(([mid, ambs]) => (
          <span key={mid} className={css.montadorObra}>
            <NomeMontador nome={dados.montador.get(mid)?.nome ?? ''} />
            <span className={css.montadorAmbientes}>{ambs.join(', ')}</span>
          </span>
        ))}
      </>
    ) : null;

  function aoMarca(s: SituacaoEtapa) {
    if (!s.visita) setAbrir({ tipo: 'agendar', tipoVisita: s.tipo });
    else if (!s.visita.feita) setAbrir({ tipo: 'agendar', visitaId: s.visita.id });
    else irPara('visitas');
  }
  function irPara(a: Aba) {
    setAba(a);
    requestAnimationFrame(() => {
      const destino = document.getElementById(`aba-${a}`);
      destino?.focus({ preventScroll: true });
      destino?.scrollIntoView({ block: 'start', inline: 'nearest' });
    });
  }

  const proxima = proximaVisita(visitas, hoje);
  let passo: { titulo: string; texto?: string; acoes: React.ReactNode; alerta?: boolean };
  const montadorVisita = proxima?.montador_id ? dados.montador.get(proxima.montador_id)?.nome : null;
  if (proxima && proxima.data <= hoje) {
    passo = {
      titulo: proxima.data === hoje ? 'Visita de hoje' : 'Visita atrasada',
      alerta: proxima.data < hoje,
      texto: etapa(proxima.tipo).nome,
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
      texto: etapa(proxima.tipo).nome,
      acoes: (
        <Botao variante="secundario" compacto onClick={() => setAbrir({ tipo: 'agendar', visitaId: proxima.id })}>
          Alterar
        </Botao>
      ),
    };
  } else if (abertas.length > 0) {
    passo = {
      titulo: abertas.length === 1 ? '1 pendência aberta' : `${abertas.length} pendências abertas`,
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
      titulo: 'Próximo passo',
      texto: etapa(t).nome,
      acoes: (
        <Botao variante="principal" compacto onClick={() => setAbrir({ tipo: 'agendar', tipoVisita: t })}>
          {t === 'vistoria_pre' ? 'Agendar vistoria' : 'Agendar visita'}
        </Botao>
      ),
    };
  }

  const contagens = {
    fotos: dados.fotosDaObra.get(id)?.length ?? 0,
    visitas: visitas.length,
    pendencias: abertas.length,
    ambientes: ambientes.length,
    dados: null,
  };
  const identificacaoStatus = <span className={css.status}><IconeStatus status={status} />{NOME_STATUS[status]}</span>;
  const andamento = <Regua atual={proxima?.tipo ?? tipoSugerido(visitas)} situacao={situacao} hoje={hoje} onMarca={aoMarca} />;
  const secoes: Record<Aba, React.ReactNode> = {
    fotos: <SecaoFotos obraId={id} />,
    visitas: <SecaoVisitas obraId={id} abrir={setAbrir} />,
    pendencias: <SecaoPendencias obraId={id} />,
    ambientes: <SecaoAmbientes obraId={id} />,
    dados: <SecaoDados obraId={id} />,
  };

  return (
    <Pagina
      titulo={cliente?.nome ?? 'Obra'}
      selo={computador && identificacaoStatus}
      voltar={embutida ? undefined : '/obras'}
      largura={embutida ? 'coluna' : 'larga'}
      acoes={computador
        ? <Botao compacto icone="editar" className={css.editar} onClick={() => irPara('dados')}>Editar obra</Botao>
        : <BotaoIcone icone="editar" rotulo="Editar obra" onClick={() => irPara('dados')} />}
    >
      <div className={css.obra}>
        <header className={css.cabecalho}>
          <div className={css.cabecalhoTextos}>
            {!computador && identificacaoStatus}
            <p className={css.endereco}>{enderecoEmLinha(obra)}</p>
            {montadoresPorAmbiente && <div className={css.montadores}>{montadoresPorAmbiente}</div>}
          </div>
          <div className={css.contatos}>
            <Contato href={cliente ? linkLigacao(cliente.telefone) : null} icone="ligar" rotulo="Ligar" motivo={semTelefone} />
            <Contato href={wa && conectado ? wa : null} icone="whatsapp" rotulo="WhatsApp" motivo={!wa ? semTelefone : 'Precisa de conexão'} />
            <Contato href={linkMapa(obra)} icone="mapa" rotulo="Mapa" motivo="Endereço incompleto" />
          </div>
        </header>

        <div className={css.ficha}>
          <aside className={css.lateral} aria-label="Acompanhamento da obra">
            <section className={css.passo} data-alerta={passo.alerta || undefined} aria-labelledby="proximo-passo">
              <div>
                <h2 id="proximo-passo" className={css.passoTitulo}>
                  {passo.alerta && <Icone nome="alerta" tamanho={18} />} {passo.titulo}
                  {proxima && (
                    <time dateTime={`${proxima.data}T${proxima.hora}`} className={css.horario}>
                      {proxima.data === hoje ? proxima.hora : formatarDataHoraRelativa(proxima.data, proxima.hora, hoje)}
                    </time>
                  )}
                </h2>
                {passo.texto && <p className={css.passoTexto}>{passo.texto}</p>}
                {montadorVisita && <div className={css.responsavel}><NomeMontador nome={montadorVisita} /></div>}
              </div>
              {passo.acoes && <div className={css.passoAcoes}>{passo.acoes}</div>}
            </section>

            {computador ? (
              <>
                <section className={css.regua}>
                  <h2>Andamento da obra</h2>
                  {andamento}
                </section>
                <section className={css.resumo}>
                  <h2>Resumo da obra</h2>
                  <dl>
                    <div><dt>Ambientes</dt><dd>{contagens.ambientes}</dd></div>
                    <div><dt>Fotos</dt><dd>{contagens.fotos}</dd></div>
                    <div><dt>Pendências abertas</dt><dd>{contagens.pendencias}</dd></div>
                  </dl>
                </section>
              </>
            ) : (
              <details className={css.regua}>
                <summary>Andamento da obra</summary>
                {andamento}
              </details>
            )}
          </aside>
          <div className={css.conteudo}>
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
                  {contagens[a.id] !== null && <span className={css.abaContagem}>{contagens[a.id]}</span>}
                </button>
              ))}
            </div>
            <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`} className={css.painelAba}>
              {secoes[aba]}
            </div>
          </div>
        </div>
      </div>
      {abrir?.tipo === 'agendar' && <AgendarVisita obraId={id} tipo={abrir.tipoVisita} visitaId={abrir.visitaId} onFechar={() => setAbrir(null)} />}
      {abrir?.tipo === 'feita' && <VisitaFeita visitaId={abrir.visitaId} onFechar={() => setAbrir(null)} />}
    </Pagina>
  );
}
