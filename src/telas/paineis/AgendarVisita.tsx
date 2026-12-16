import { useState } from 'react';
import type { Id, TipoVisita } from '../../dominio/tipos';
import { tipoSugerido } from '../../dominio/visitas';
import { horariosOcupados, primeiroHorarioLivre } from '../../dominio/agenda';
import { levaMontador } from '../../dominio/etapas';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { repo } from '../../app/repositorio';
import { useAvisos } from '../../app/avisos';
import { Janela } from '../../interface/Janela';
import { Botao } from '../../interface/Botao';
import { Campo } from '../../interface/Campo';
import { Icone } from '../../interface/Icone';
import { useSalvar } from '../salvar';
import { CamposAgendamento, mensagemConflito, type ValorAgendamento } from './CamposAgendamento';
import css from './paineis.module.css';

interface Props {
  obraId: Id;
  /** alterar/reagendar uma visita existente */
  visitaId?: Id;
  tipo?: TipoVisita;
  /** vindo de um montador na Agenda: tipo fixo Montagem e 1º horário livre */
  doMontador?: { montadorId: Id | null; data: string };
  /** data já escolhida (Agenda, Equipe da loja) */
  data?: string;
  onFechar: () => void;
}

export default function AgendarVisita({ obraId, visitaId, tipo, doMontador, data, onFechar }: Props) {
  const dados = useDadosLoja()!;
  const avisar = useAvisos();
  const { salvando, erro, salvar } = useSalvar();
  const visitasObra = dados.visitasDaObra.get(obraId) ?? [];
  const existente = visitaId ? dados.visitas.find((v) => v.id === visitaId) : undefined;
  const sugerido = tipoSugerido(visitasObra);
  const cliente = dados.cliente.get(dados.obra.get(obraId)?.cliente_id ?? '')?.nome ?? '';

  const [valor, setValor] = useState<ValorAgendamento>(() => {
    if (existente) return { tipo: existente.tipo, data: existente.data, hora: existente.hora, montador_id: existente.montador_id };
    if (doMontador) {
      const ocupados = doMontador.montadorId ? horariosOcupados(dados.visitas, doMontador.montadorId, doMontador.data) : new Set<string>();
      return { tipo: 'montagem', data: doMontador.data, hora: primeiroHorarioLivre(ocupados), montador_id: doMontador.montadorId };
    }
    const t = tipo ?? sugerido;
    return { tipo: t, data: data ?? null, hora: null, montador_id: levaMontador(t) ? montadorSugerido(obraId) : null };
  });
  const [observacao, setObservacao] = useState(existente?.observacao ?? '');
  const [erros, setErros] = useState<{ data?: string; hora?: string }>({});

  function montadorSugerido(id: Id): Id | null {
    const ambs = dados.ambientesDaObra.get(id) ?? [];
    const jaTem = new Set((dados.visitasDaObra.get(id) ?? []).filter((v) => v.tipo === 'montagem').map((v) => v.montador_id));
    return ambs.map((a) => a.montador_id).find((m) => m && !jaTem.has(m)) ?? ambs.find((a) => a.montador_id)?.montador_id ?? null;
  }

  const conflito = mensagemConflito(valor, dados.visitas, dados.montadores, visitaId);

  async function confirmar() {
    const e = { data: valor.data ? undefined : 'Escolha a data.', hora: valor.hora ? undefined : 'Escolha a hora.' };
    setErros(e);
    if (e.data || e.hora || conflito) return;
    const ok = await salvar(() =>
      repo.agendarVisita(obraId, { tipo: valor.tipo, data: valor.data!, hora: valor.hora!, montador_id: valor.montador_id, observacao: observacao.trim() }, visitaId).then(() => undefined),
    );
    if (ok) {
      avisar(existente ? 'Visita alterada.' : 'Visita agendada.');
      onFechar();
    }
  }

  return (
    <Janela
      titulo={existente ? 'Alterar visita' : 'Agendar visita'}
      onFechar={onFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={confirmar} salvando={salvando} disabled={!!conflito}>
            Salvar
          </Botao>
        </>
      }
    >
      <p className={css.contexto}>
        <strong>{cliente}</strong>
      </p>
      <div className={css.campos}>
        <CamposAgendamento
          valor={valor}
          onMudar={(v) => {
            setValor(v);
            setErros({});
          }}
          visitas={dados.visitas}
          montadores={dados.montadores}
          ignorarId={visitaId}
          sugerido={sugerido}
          tipoFixo={!!doMontador}
          erros={erros}
        />
        <Campo rotulo="Observação" multilinha valor={observacao} onMudar={setObservacao} />
        {erro && (
          <p role="alert" className={css.erroGeral}>
            <Icone nome="alerta" tamanho={18} /> {erro}
          </p>
        )}
      </div>
    </Janela>
  );
}
