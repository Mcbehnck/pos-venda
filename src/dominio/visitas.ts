import type { Data, Hora, TipoVisita, Visita } from './tipos';
import { compararDataHora, somarMeses, dataDoCarimbo } from './datas';
import { ETAPAS, HORA_REVISAO, MESES_ATE_REVISAO } from './etapas';

const porDataHora = (a: Visita, b: Visita) => compararDataHora(a, b);

/**
 * Tipo sugerido: o seguinte ao da última visita feita (por data e hora); sem nenhuma feita, vistoria pré.
 * Depois da entrega técnica, entrega técnica de novo (a revisão é criada sozinha); depois da revisão, revisão.
 */
export function tipoSugerido(visitas: readonly Visita[]): TipoVisita {
  const feitas = visitas.filter((v) => v.feita).sort(porDataHora);
  const ultima = feitas[feitas.length - 1];
  if (!ultima) return 'vistoria_pre';
  if (ultima.tipo === 'entrega_tecnica' || ultima.tipo === 'revisao') return ultima.tipo;
  const i = ETAPAS.findIndex((e) => e.tipo === ultima.tipo);
  return ETAPAS[i + 1]!.tipo;
}

/** "Agendar a próxima visita" vem marcada, exceto depois da entrega técnica e da revisão. */
export const sugerirProximaAoConcluir = (tipoFeito: TipoVisita) => tipoFeito !== 'entrega_tecnica' && tipoFeito !== 'revisao';

/** Tipo seguinte ao que acabou de ser feito (para "Agendar a próxima visita"). */
export function tipoSeguinte(tipo: TipoVisita): TipoVisita {
  if (tipo === 'entrega_tecnica' || tipo === 'revisao') return tipo;
  const i = ETAPAS.findIndex((e) => e.tipo === tipo);
  return ETAPAS[i + 1]!.tipo;
}

export const estaAtrasada = (v: Visita, hoje: Data) => !v.feita && v.data < hoje;

/** Próxima visita: a primeira não feita de hoje em diante; se não houver, a não feita mais antiga (atrasada). */
export function proximaVisita(visitas: readonly Visita[], hoje: Data): Visita | null {
  const pendentes = visitas.filter((v) => !v.feita).sort(porDataHora);
  return pendentes.find((v) => v.data >= hoje) ?? pendentes[0] ?? null;
}

export type EstadoEtapa = 'feita' | 'hoje' | 'atrasada' | 'agendada' | 'sem_visita';

export interface SituacaoEtapa {
  tipo: TipoVisita;
  estado: EstadoEtapa;
  visita: Visita | null;
}

/**
 * Estado de cada etapa na régua. A montagem pode ter várias visitas (uma por montador):
 * só conta como feita quando todas as visitas de montagem estiverem feitas.
 */
export function situacaoEtapas(visitas: readonly Visita[], hoje: Data): SituacaoEtapa[] {
  return ETAPAS.map(({ tipo }) => {
    const doTipo = visitas.filter((v) => v.tipo === tipo).sort(porDataHora);
    if (doTipo.length === 0) return { tipo, estado: 'sem_visita', visita: null };
    const pendentes = doTipo.filter((v) => !v.feita);
    if (pendentes.length === 0) return { tipo, estado: 'feita', visita: doTipo[doTipo.length - 1]! };
    const prox = pendentes.find((v) => v.data >= hoje) ?? pendentes[0]!;
    if (pendentes.some((v) => v.data < hoje)) {
      return { tipo, estado: 'atrasada', visita: pendentes.find((v) => v.data < hoje)! };
    }
    return { tipo, estado: prox.data === hoje ? 'hoje' : 'agendada', visita: prox };
  });
}

/** Visita de revisão criada sozinha ao registrar a entrega técnica feita. */
export function dadosRevisao(feitaEm: string): { tipo: TipoVisita; data: Data; hora: Hora; montador_id: null } {
  return { tipo: 'revisao', data: somarMeses(dataDoCarimbo(feitaEm), MESES_ATE_REVISAO), hora: HORA_REVISAO, montador_id: null };
}

/** Normaliza o montador conforme o tipo: só a montagem leva montador. */
export function montadorParaTipo(tipo: TipoVisita, montadorId: string | null): string | null {
  return tipo === 'montagem' ? montadorId : null;
}
