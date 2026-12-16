import { useState } from 'react';
import type { Id } from '../../dominio/tipos';
import { etapa, levaMontador } from '../../dominio/etapas';
import { entregaTecnicaFeitaEm, faseDaVisita, tiposPermitidos } from '../../dominio/pendencias';
import { quandoSugerido, sugerirProximaAoConcluir, tipoSeguinte } from '../../dominio/visitas';
import { formatarDataHoraRelativa } from '../../dominio/datas';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { repo } from '../../app/repositorio';
import { useAvisos } from '../../app/avisos';
import { useHoje } from '../../app/hoje';
import { Janela } from '../../interface/Janela';
import { Botao } from '../../interface/Botao';
import { Campo, CampoBotao } from '../../interface/Campo';
import { Escolha } from '../../interface/Escolha';
import { Icone } from '../../interface/Icone';
import { Interruptor, Marcar, Segmentado } from '../../interface/Escolhas';
import { useSalvar } from '../salvar';
import { CamposAgendamento, mensagemConflito, type ValorAgendamento } from './CamposAgendamento';
import css from './paineis.module.css';

interface Problema {
  marcado: boolean;
  ambiente_id: Id | null;
  descricao: string;
}

export default function VisitaFeita({ visitaId, onFechar }: { visitaId: Id; onFechar: () => void }) {
  const dados = useDadosLoja()!;
  const hoje = useHoje();
  const avisar = useAvisos();
  const { salvando, erro, setErro, salvar } = useSalvar();
  const visita = dados.visitas.find((v) => v.id === visitaId);
  const obraId = visita?.obra_id ?? '';
  const ambientes = dados.ambientesDaObra.get(obraId) ?? [];
  const visitasObra = dados.visitasDaObra.get(obraId) ?? [];
  const cliente = dados.cliente.get(dados.obra.get(obraId)?.cliente_id ?? '')?.nome ?? '';
  const tipos = visita ? tiposPermitidos(entregaTecnicaFeitaEm(visitasObra), faseDaVisita(visita)) : [];

  const [encontrou, setEncontrou] = useState<'sim' | 'nao' | null>(null);
  const [problemas, setProblemas] = useState<Record<string, Problema>>({});
  const [escolhendoAmbiente, setEscolhendoAmbiente] = useState<string | null>(null);
  const [agendar, setAgendar] = useState(visita ? sugerirProximaAoConcluir(visita.tipo) : false);
  const seguinte = visita ? tipoSeguinte(visita.tipo) : 'vistoria_pre';
  const [proxima, setProxima] = useState<ValorAgendamento>(() => ({
    tipo: seguinte,
    ...(visita ? quandoSugerido(visita) : { data: null, hora: null }),
    montador_id: levaMontador(seguinte) ? ambientes.find((a) => a.montador_id)?.montador_id ?? null : null,
  }));
  const [erros, setErros] = useState<{ encontrou?: string; data?: string; hora?: string; problemas?: string }>({});

  if (!visita) {
    return (
      <Janela titulo="Visita feita" onFechar={onFechar}>
        <p>Esta visita não existe mais.</p>
      </Janela>
    );
  }

  const prob = (codigo: string): Problema => problemas[codigo] ?? { marcado: false, ambiente_id: ambientes.length === 1 ? ambientes[0]!.id : null, descricao: '' };
  const mudarProb = (codigo: string, p: Partial<Problema>) => setProblemas((s) => ({ ...s, [codigo]: { ...prob(codigo), ...p } }));
  const marcados = tipos.filter((t) => prob(t.codigo).marcado);
  const conflito = agendar ? mensagemConflito(proxima, dados.visitas, dados.montadores) : null;

  async function confirmar() {
    const e: typeof erros = {};
    if (!encontrou) e.encontrou = 'Responda se encontrou pendências.';
    if (encontrou === 'sim' && marcados.length === 0) e.problemas = 'Marque pelo menos uma pendência.';
    if (encontrou === 'sim' && marcados.some((t) => !prob(t.codigo).ambiente_id)) e.problemas = 'Escolha o ambiente de cada pendência.';
    if (agendar && !proxima.data) e.data = 'Escolha a data.';
    if (agendar && !proxima.hora) e.hora = 'Escolha a hora.';
    setErros(e);
    setErro(null);
    if (Object.keys(e).length > 0 || conflito) return;
    const ok = await salvar(() =>
      repo.registrarVisitaFeita({
        visitaId,
        problemas: encontrou === 'sim' ? marcados.map((t) => ({ tipo: t.codigo, ambiente_id: prob(t.codigo).ambiente_id!, descricao: prob(t.codigo).descricao.trim() })) : [],
        proxima: agendar ? { tipo: proxima.tipo, data: proxima.data!, hora: proxima.hora!, montador_id: proxima.montador_id, observacao: '' } : null,
      }),
    );
    if (ok) {
      avisar('Visita registrada.');
      onFechar();
    }
  }

  return (
    <Janela
      titulo="Visita feita"
      onFechar={onFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={confirmar} salvando={salvando} disabled={!!conflito}>
            Salvar visita
          </Botao>
        </>
      }
    >
      <p className={css.contexto}>
        <strong>{cliente}</strong>
        {etapa(visita.tipo).nome} · {formatarDataHoraRelativa(visita.data, visita.hora, hoje)}
      </p>
      <div className={css.campos}>
        <div>
          <Segmentado
            rotulo="Encontrou pendências?"
            opcoes={[
              { valor: 'sim', rotulo: 'Sim' },
              { valor: 'nao', rotulo: 'Não' },
            ]}
            valor={encontrou}
            onMudar={(v) => {
              setEncontrou(v);
              setErros((x) => ({ ...x, encontrou: undefined }));
            }}
          />
          {erros.encontrou && (
            <p className={css.conflito} style={{ marginTop: 8 }}>
              <Icone nome="alerta" tamanho={18} /> {erros.encontrou}
            </p>
          )}
        </div>

        {encontrou === 'sim' && (
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className={css.grupoTitulo}>Quais?</legend>
            <ul>
              {tipos.map((t) => {
                const p = prob(t.codigo);
                const amb = ambientes.find((a) => a.id === p.ambiente_id);
                return (
                  <li key={t.codigo} className={css.problema}>
                    <Marcar rotulo={t.nome} marcado={p.marcado} onMudar={(m) => mudarProb(t.codigo, { marcado: m })} />
                    {p.marcado && (
                      <div className={css.problemaCampos}>
                        <CampoBotao rotulo="Ambiente" texto={amb?.nome ?? ''} marcador="Escolher ambiente" onAbrir={() => setEscolhendoAmbiente(t.codigo)} />
                        <Campo rotulo="Descrição (opcional)" multilinha valor={p.descricao} onMudar={(d) => mudarProb(t.codigo, { descricao: d })} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {erros.problemas && (
              <p className={css.conflito} style={{ marginTop: 8 }}>
                <Icone nome="alerta" tamanho={18} /> {erros.problemas}
              </p>
            )}
          </fieldset>
        )}

        <hr className={css.separador} />
        <Interruptor rotulo="Agendar a próxima visita" ligado={agendar} onMudar={setAgendar} />
        {agendar && (
          <CamposAgendamento
            valor={proxima}
            onMudar={(v) => {
              setProxima(v);
              setErros((x) => ({ ...x, data: undefined, hora: undefined }));
            }}
            visitas={dados.visitas}
            montadores={dados.montadores}
            sugerido={seguinte}
            erros={erros}
          />
        )}
        {erro && (
          <p role="alert" className={css.erroGeral}>
            <Icone nome="alerta" tamanho={18} /> {erro}
          </p>
        )}
      </div>
      {escolhendoAmbiente && (
        <Escolha
          titulo="Ambiente"
          opcoes={ambientes.map((a) => ({ valor: a.id, rotulo: a.nome }))}
          valor={prob(escolhendoAmbiente).ambiente_id}
          onEscolher={(id) => mudarProb(escolhendoAmbiente, { ambiente_id: id })}
          onFechar={() => setEscolhendoAmbiente(null)}
        />
      )}
    </Janela>
  );
}
