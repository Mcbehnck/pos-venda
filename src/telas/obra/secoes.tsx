import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import type { Foto, Id, Obra } from '../../dominio/tipos';
import { etapa, TOTAL_ETAPAS } from '../../dominio/etapas';
import { categoria, entregaTecnicaFeitaEm, estaAberta, NOME_CATEGORIA, nomeDoTipo } from '../../dominio/pendencias';
import { dataDoCarimbo, formatarData, formatarDataHoraRelativa } from '../../dominio/datas';
import { confirmacaoExcluirObra } from '../../dominio/exclusao';
import { useDadosLoja, useFilaFotos } from '../../dados/consultas/dadosLoja';
import { baixarZip, nomeSeguro } from '../../dados/zip';
import { mensagemDeErro } from '../../dados/erros';
import { repo } from '../../app/repositorio';
import { useAvisos } from '../../app/avisos';
import { useHoje } from '../../app/hoje';
import { useTela } from '../../app/tela';
import { Botao, BotaoIcone } from '../../interface/Botao';
import { Campo, CampoBotao } from '../../interface/Campo';
import { Calendario } from '../../interface/Calendario';
import { Confirmacao } from '../../interface/Confirmacao';
import { Ficha, Fichas } from '../../interface/Escolhas';
import { Icone } from '../../interface/Icone';
import { Miniatura } from '../../interface/Miniatura';
import { Vazio } from '../../interface/EstadoLista';
import { CamposEndereco, enderecoDe } from '../CamposEndereco';
import { useAcoes } from '../acoes';
import { useSalvar } from '../salvar';
import type { Abrir } from './Obra';
import { NomeMontador } from '../../interface/Montador';
import css from './obra.module.css';
import cssForm from '../formulario.module.css';
import Visualizador from './Visualizador';
import NovaPendencia from '../paineis/NovaPendencia';
import ResolverPendencia from '../paineis/ResolverPendencia';
import EditarAmbientes from '../paineis/EditarAmbientes';
import EnviarFotos from '../paineis/EnviarFotos';

/* ---------- Fotos ---------- */

export function SecaoFotos({ obraId }: { obraId: Id }) {
  const dados = useDadosLoja()!;
  const fila = useFilaFotos() ?? [];
  const tela = useTela();
  const { abrirEnviarFotos } = useAcoes();
  const avisar = useAvisos();
  const [filtro, setFiltro] = useState<Id | null>(null);
  const [visor, setVisor] = useState<{ fotos: Foto[]; indice: number } | null>(null);
  const [baixando, setBaixando] = useState<string | null>(null);
  const [soltas, setSoltas] = useState<File[] | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const ambientes = dados.ambientesDaObra.get(obraId) ?? [];
  const fotos = dados.fotosDaObra.get(obraId) ?? [];
  const naFila = fila.filter((f) => f.obra_id === obraId).length;
  const cliente = dados.cliente.get(dados.obra.get(obraId)?.cliente_id ?? '')?.nome ?? 'obra';
  const grupos = ambientes
    .filter((a) => !filtro || a.id === filtro)
    .map((a) => ({ ambiente: a, fotos: fotos.filter((f) => f.ambiente_id === a.id) }))
    .filter((g) => g.fotos.length > 0 || filtro);

  async function zip(chave: string, lista: Foto[], nome: string) {
    setBaixando(chave);
    try {
      await baixarZip(
        repo,
        lista.map((f, i) => ({ foto: f, nome: `${nomeSeguro(dados.ambiente.get(f.ambiente_id)?.nome ?? 'ambiente')}/${String(i + 1).padStart(3, '0')}.jpg` })),
        `${nomeSeguro(nome)}.zip`,
      );
    } catch (e) {
      avisar(mensagemDeErro(e), { tipo: 'erro' });
    } finally {
      setBaixando(null);
    }
  }

  return (
    <div
      className={css.fotos}
      data-arrastando={arrastando || undefined}
      onDragOver={(e) => {
        if (tela === 'celular' || !e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setArrastando(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setArrastando(false);
      }}
      onDrop={(e) => {
        if (tela === 'celular') return;
        e.preventDefault();
        setArrastando(false);
        const arquivos = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
        if (arquivos.length) setSoltas(arquivos);
      }}
    >
      <div className={css.fotosTopo}>
        {ambientes.length > 1 && (
          <Fichas rotulo="Filtrar por ambiente">
            <Ficha ativa={filtro === null} onClick={() => setFiltro(null)}>
              Todos
            </Ficha>
            {ambientes.map((a) => (
              <Ficha key={a.id} ativa={filtro === a.id} onClick={() => setFiltro(a.id)}>
                {a.nome}
              </Ficha>
            ))}
          </Fichas>
        )}
        {fotos.length > 0 && (
          <div className={css.fotosAcoes}>
            <Botao variante="secundario" compacto icone="baixar" salvando={baixando === 'obra'} textoSalvando="Gerando…" onClick={() => zip('obra', fotos, `fotos-${cliente}`)}>
              Baixar .zip
            </Botao>
            <Botao variante="principal" compacto icone="camera" className={css.enviarComputador} onClick={() => abrirEnviarFotos(obraId, filtro ?? undefined)}>
              Enviar fotos
            </Botao>
          </div>
        )}
      </div>
      {naFila > 0 && (
        <p className={css.notaFila}>
          <Icone nome="sincronizando" tamanho={16} /> {naFila === 1 ? '1 foto na fila de envio' : `${naFila} fotos na fila de envio`}
        </p>
      )}
      {fotos.length === 0 ? (
        <div className={css.galeriaVazia}>
          <Icone nome="galeria" tamanho={40} />
          <h2>Adicione as primeiras fotos da obra</h2>
          {tela !== 'celular' && <p>Arraste as imagens para cá ou selecione os arquivos.</p>}
          <Botao variante="principal" icone="camera" onClick={() => abrirEnviarFotos(obraId, filtro ?? undefined)}>
            Enviar fotos
          </Botao>
        </div>
      ) : (
        grupos.map((g) => (
          <section key={g.ambiente.id} className={css.grupoFotos} aria-labelledby={`amb-${g.ambiente.id}`}>
            <div className={css.grupoTopo}>
              <h3 id={`amb-${g.ambiente.id}`} className={css.grupoTitulo}>
                {g.ambiente.nome}
                <span className={css.contagem}> · {g.fotos.length === 1 ? '1 foto' : `${g.fotos.length} fotos`}</span>
              </h3>
              {g.fotos.length > 0 && (
                <BotaoIcone
                  icone="baixar"
                  rotulo={`Baixar fotos de ${g.ambiente.nome} em .zip`}
                  disabled={baixando !== null}
                  onClick={() => zip(g.ambiente.id, g.fotos, `fotos-${cliente}-${g.ambiente.nome}`)}
                />
              )}
            </div>
            {g.fotos.length === 0 ? (
              <p className={css.semFotos}>Nenhuma foto neste ambiente.</p>
            ) : (
              <ul className={css.grade}>
                {g.fotos.map((f, i) => (
                  <li key={f.id}>
                    <button type="button" className={css.foto} onClick={() => setVisor({ fotos: g.fotos, indice: i })}>
                      <Miniatura foto={f} alt={[f.legenda, g.ambiente.nome, formatarData(dataDoCarimbo(f.criada_em))].filter(Boolean).join(', ')} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))
      )}
      {visor && <Visualizador fotos={visor.fotos} inicial={visor.indice} onFechar={() => setVisor(null)} />}
      {soltas && <EnviarFotos obraId={obraId} ambienteId={filtro ?? undefined} arquivosIniciais={soltas} onFechar={() => setSoltas(null)} />}
    </div>
  );
}

/* ---------- Visitas ---------- */

export function SecaoVisitas({ obraId, abrir }: { obraId: Id; abrir: (a: Abrir) => void }) {
  const dados = useDadosLoja()!;
  const hoje = useHoje();
  const avisar = useAvisos();
  const [excluir, setExcluir] = useState<Id | null>(null);
  const visitas = dados.visitasDaObra.get(obraId) ?? [];
  if (visitas.length === 0)
    return (
      <Vazio
        texto="Nenhuma visita agendada."
        acao={
          <Botao variante="principal" onClick={() => abrir({ tipo: 'agendar' })}>
            Agendar visita
          </Botao>
        }
      />
    );
  return (
    <>
      <div className={css.acaoSecao}>
        <Botao variante="secundario" compacto icone="mais" onClick={() => abrir({ tipo: 'agendar' })}>
          Agendar visita
        </Botao>
      </div>
      <ul className={css.lista}>
        {visitas.map((v) => {
          const atrasada = !v.feita && v.data < hoje;
          return (
            <li key={v.id} className={css.item}>
              <div className={css.itemTextos}>
                <p className={css.itemTitulo}>
                  Etapa {etapa(v.tipo).numero} de {TOTAL_ETAPAS} · {etapa(v.tipo).nome}
                </p>
                <p className={css.itemDetalhe}>
                  <span className={atrasada ? css.atrasada : ''}>
                    {atrasada && <Icone nome="alerta" tamanho={14} />} {formatarDataHoraRelativa(v.data, v.hora, hoje)}
                  </span>
                  {v.montador_id && (
                    <>
                      {' · '}
                      <NomeMontador nome={dados.montador.get(v.montador_id)?.nome ?? ''} />
                    </>
                  )}
                  {' · '}
                  <strong>{v.feita ? 'Feita' : atrasada ? 'Atrasada' : 'Não feita'}</strong>
                </p>
                {v.observacao && <p className={css.itemDetalhe}>{v.observacao}</p>}
              </div>
              <div className={css.itemAcoes}>
                {!v.feita && (
                  <>
                    <Botao variante="principal" compacto onClick={() => abrir({ tipo: 'feita', visitaId: v.id })}>
                      Visita feita
                    </Botao>
                    <Botao variante="secundario" compacto onClick={() => abrir({ tipo: 'agendar', visitaId: v.id })}>
                      Alterar
                    </Botao>
                  </>
                )}
                <BotaoIcone icone="lixeira" rotulo={`Excluir visita: ${etapa(v.tipo).nome}`} onClick={() => setExcluir(v.id)} />
              </div>
            </li>
          );
        })}
      </ul>
      {excluir && (
        <Confirmacao
          titulo="Excluir esta visita?"
          confirmar="Excluir visita"
          perigo
          onFechar={() => setExcluir(null)}
          onConfirmar={async () => {
            await repo.excluirVisita(excluir);
            avisar('Visita excluída.');
          }}
        >
          <p>Não dá para desfazer.</p>
        </Confirmacao>
      )}
    </>
  );
}

/* ---------- Pendências ---------- */

function FotosDaPendencia({ fotos, rotulo, onAbrir }: { fotos: Foto[]; rotulo: string; onAbrir: (f: Foto[], i: number) => void }) {
  if (fotos.length === 0) return null;
  return (
    <ul className={css.fotosPendencia} aria-label={rotulo}>
      {fotos.map((f, i) => (
        <li key={f.id}>
          <button type="button" onClick={() => onAbrir(fotos, i)} aria-label={`${rotulo}: abrir foto ${i + 1}`}>
            <Miniatura foto={f} alt="" />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function SecaoPendencias({ obraId }: { obraId: Id }) {
  const dados = useDadosLoja()!;
  const avisar = useAvisos();
  const [nova, setNova] = useState(false);
  const [resolvendo, setResolvendo] = useState<Id | null>(null);
  const [editando, setEditando] = useState<Id | null>(null);
  const [excluindo, setExcluindo] = useState<Id | null>(null);
  const [visor, setVisor] = useState<{ fotos: Foto[]; indice: number } | null>(null);
  const fotosDaObra = dados.fotosDaObra.get(obraId) ?? [];
  const visitas = dados.visitasDaObra.get(obraId) ?? [];
  const entregaEm = entregaTecnicaFeitaEm(visitas);
  const lista = [...(dados.pendenciasDaObra.get(obraId) ?? [])].sort(
    (a, b) => Number(!estaAberta(a)) - Number(!estaAberta(b)) || b.aberta_em.localeCompare(a.aberta_em),
  );
  async function alternar(id: Id, aberta: boolean) {
    try {
      if (aberta) {
        setResolvendo(id);
      } else {
        await repo.reabrirPendencia(id);
        avisar('Pendência reaberta.');
      }
    } catch (e) {
      avisar(mensagemDeErro(e), { tipo: 'erro' });
    }
  }
  return (
    <>
      <div className={css.acaoSecao}>
        <Botao variante="secundario" compacto icone="mais" onClick={() => setNova(true)}>
          Nova pendência
        </Botao>
      </div>
      {lista.length === 0 ? (
        <Vazio texto="Nenhuma pendência nesta obra." />
      ) : (
        <ul className={css.lista}>
          {lista.map((p) => {
            const aberta = estaAberta(p);
            return (
              <li key={p.id} className={css.item} data-resolvida={!aberta || undefined}>
                <div className={css.itemTextos}>
                  <p className={css.itemSobre}>{NOME_CATEGORIA[categoria(p, entregaEm)]}</p>
                  <p className={css.itemTitulo}>{p.tipo_texto || nomeDoTipo(p.tipo)}</p>
                  <p className={css.itemDetalhe}>
                    {dados.ambiente.get(p.ambiente_id)?.nome} · Aberta em {formatarData(dataDoCarimbo(p.aberta_em))}
                    {!aberta && p.resolvida_em && ` · Resolvida em ${formatarData(dataDoCarimbo(p.resolvida_em))}`}
                  </p>
                  {p.descricao && <p className={css.itemDescricao}>{p.descricao}</p>}
                  <FotosDaPendencia fotos={fotosDaObra.filter((f) => f.pendencia_id === p.id && f.etapa_pendencia === 'abertura')} rotulo="Fotos do problema" onAbrir={(fs, i) => setVisor({ fotos: fs, indice: i })} />
                  {!aberta && p.resolucao && <p className={css.itemDescricao}>Resolução: {p.resolucao}</p>}
                  <FotosDaPendencia fotos={fotosDaObra.filter((f) => f.pendencia_id === p.id && f.etapa_pendencia === 'resolucao')} rotulo="Fotos da resolução" onAbrir={(fs, i) => setVisor({ fotos: fs, indice: i })} />
                </div>
                <div className={css.itemAcoes}>
                  <Botao variante="secundario" compacto onClick={() => alternar(p.id, aberta)}>
                    {aberta ? 'Resolver' : 'Reabrir'}
                  </Botao>
                  <Botao variante="secundario" compacto onClick={() => setEditando(p.id)}>
                    Editar
                  </Botao>
                  <Botao variante="secundario" compacto onClick={() => setExcluindo(p.id)}>
                    Excluir
                  </Botao>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {nova && <NovaPendencia obraId={obraId} onFechar={() => setNova(false)} />}
      {editando && lista.find((p) => p.id === editando) && <NovaPendencia obraId={obraId} pendencia={lista.find((p) => p.id === editando)} onFechar={() => setEditando(null)} />}
      {excluindo && (
        <Confirmacao
          titulo="Excluir esta pendência?"
          confirmar="Excluir pendência"
          perigo
          onFechar={() => setExcluindo(null)}
          onConfirmar={async () => {
            for (const f of fotosDaObra.filter((x) => x.pendencia_id === excluindo)) await repo.excluirFoto(f.id);
            await repo.excluirPendencia(excluindo);
            avisar('Pendência excluída.');
          }}
        >
          <p>As fotos ligadas a ela também serão excluídas. Não dá para desfazer.</p>
        </Confirmacao>
      )}
      {resolvendo && <ResolverPendencia pendenciaId={resolvendo} onFechar={() => setResolvendo(null)} />}
      {visor && <Visualizador fotos={visor.fotos} inicial={visor.indice} onFechar={() => setVisor(null)} />}
    </>
  );
}

/* ---------- Ambientes ---------- */

export function SecaoAmbientes({ obraId }: { obraId: Id }) {
  const dados = useDadosLoja()!;
  const [editar, setEditar] = useState(false);
  const ambientes = dados.ambientesDaObra.get(obraId) ?? [];
  return (
    <>
      <div className={css.acaoSecao}>
        <Botao variante="secundario" compacto icone="editar" onClick={() => setEditar(true)}>
          Editar ambientes
        </Botao>
      </div>
      <ol className={css.lista}>
        {ambientes.map((a) => (
          <li key={a.id} className={css.item}>
            <div className={css.itemTextos}>
              <p className={css.itemTitulo}>{a.nome}</p>
              <p className={css.itemDetalhe}>
                {a.montador_id ? <NomeMontador nome={dados.montador.get(a.montador_id)?.nome ?? ''} /> : 'Sem montador'} ·{' '}
                {a.data_implantacao ? `Implantação ${formatarData(a.data_implantacao)}` : 'Sem data de implantação'}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {editar && <EditarAmbientes obraId={obraId} onFechar={() => setEditar(false)} />}
    </>
  );
}

/* ---------- Dados ---------- */

export function SecaoDados({ obraId }: { obraId: Id }) {
  const dados = useDadosLoja()!;
  const tela = useTela();
  const navigate = useNavigate();
  const avisar = useAvisos();
  const obra = dados.obra.get(obraId)!;
  const cliente = dados.cliente.get(obra.cliente_id);
  const [form, setForm] = useState<Obra>(obra);
  const [calendario, setCalendario] = useState<'data_contrato' | 'data_montagem' | null>(null);
  const [excluir, setExcluir] = useState(false);
  const { salvando, erro, salvar } = useSalvar();
  const mudou = useMemo(
    () => JSON.stringify({ ...enderecoDe(form), c: form.data_contrato, m: form.data_montagem, o: form.observacao }) !== JSON.stringify({ ...enderecoDe(obra), c: obra.data_contrato, m: obra.data_montagem, o: obra.observacao }),
    [form, obra],
  );
  const qtd = {
    visitas: (dados.visitasDaObra.get(obraId) ?? []).length,
    pendencias: (dados.pendenciasDaObra.get(obraId) ?? []).length,
    fotos: (dados.fotosDaObra.get(obraId) ?? []).length,
  };

  async function gravar() {
    const ok = await salvar(() => repo.salvarObra({ ...obra, ...enderecoDe(form), data_contrato: form.data_contrato, data_montagem: form.data_montagem, observacao: form.observacao.trim() }));
    if (ok) avisar('Obra salva.');
  }

  return (
    <div className={cssForm.grupo}>
      {cliente && (
        <div className={css.clienteResumo}>
          <p className={css.itemSobre}>Cliente</p>
          <p className={css.itemTitulo}>{cliente.nome}</p>
          <p className={css.itemDetalhe}>{cliente.telefone || 'Sem telefone'}</p>
        </div>
      )}
      <h3 className={css.subtitulo}>Endereço da obra</h3>
      <CamposEndereco valor={enderecoDe(form)} onMudar={(e) => setForm({ ...form, ...e })} />
      <div className={cssForm.lado}>
        <CampoBotao rotulo="Fechamento do contrato" texto={formatarData(form.data_contrato)} marcador="Sem data" icone="calendario" onAbrir={() => setCalendario('data_contrato')} />
        <CampoBotao rotulo="Data da montagem" texto={formatarData(form.data_montagem)} marcador="Sem data" icone="calendario" onAbrir={() => setCalendario('data_montagem')} />
      </div>
      <Campo rotulo="Observação" multilinha valor={form.observacao} onMudar={(v) => setForm({ ...form, observacao: v })} />
      {erro && (
        <p role="alert" className={cssForm.erroGeral}>
          {erro}
        </p>
      )}
      <div className={css.dadosAcoes}>
        <Botao variante="principal" onClick={gravar} salvando={salvando} disabled={!mudou}>
          Salvar alterações
        </Botao>
        {mudou && (
          <Botao variante="fantasma" onClick={() => setForm(obra)}>
            Descartar alterações
          </Botao>
        )}
      </div>
      {tela !== 'celular' && (
        <div className={css.perigo}>
          <Botao variante="perigo" icone="lixeira" onClick={() => setExcluir(true)}>
            Excluir obra
          </Botao>
        </div>
      )}
      {calendario && (
        <Calendario
          titulo={calendario === 'data_contrato' ? 'Fechamento do contrato' : 'Data da montagem'}
          valor={form[calendario]}
          onEscolher={(d) => setForm({ ...form, [calendario]: d })}
          onFechar={() => setCalendario(null)}
        />
      )}
      {excluir && (
        <Confirmacao
          titulo="Excluir obra"
          confirmar="Excluir obra"
          perigo
          onFechar={() => setExcluir(false)}
          onConfirmar={async () => {
            await repo.excluirObra(obraId);
            avisar('Obra excluída.');
            navigate('/obras', { replace: true });
          }}
        >
          <p>{confirmacaoExcluirObra(cliente?.nome ?? '', qtd.visitas, qtd.pendencias, qtd.fotos)}</p>
        </Confirmacao>
      )}
    </div>
  );
}
