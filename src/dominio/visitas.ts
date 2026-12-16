import type { Data, Hora, TipoVisita, Visita } from './tipos';
import { compararDataHora, somarMeses } from './datas';
import { ETAPAS, HORA_REVISAO, MESES_ATE_REVISAO } from './etapas';

const porDataHora = (a: Visita, b: Visita) => compararDataHora(a, b);

/**
 * Tipo sugerido: o seguinte ao da última visita feita (por data e hora); sem nenhuma feita, vistoria pré.
 * Depois da entrega técnica, revisão; depois da revisão, revisão.
 */
export function tipoSugerido(visitas: readonly Visita[]): TipoVisita {
  const feitas = visitas.filter((v) => v.feita).sort(porDataHora);
  const ultima = feitas[feitas.length - 1];
  return ultima ? tipoSeguinte(ultima.tipo) : 'vistoria_pre';
}

/** "Agendar a próxima visita" vem marcada, exceto depois da revisão. */
export const sugerirProximaAoConcluir = (tipoFeito: TipoVisita) => tipoFeito !== 'revisao';

/** Tipo seguinte ao que acabou de ser feito (para "Agendar a próxima visita"). */
export function tipoSeguinte(tipo: TipoVisita): TipoVisita {
  if (tipo === 'revisao') return tipo;
  const i = ETAPAS.findIndex((e) => e.tipo === tipo);
  return ETAPAS[i + 1]!.tipo;
}

/**
 * Data e hora já preenchidas em "Agendar a próxima visita".
 * Depois da entrega técnica: revisão programada 5 meses depois da data da entrega técnica, às 08:00.
 * Nos outros casos, a pessoa escolhe data e hora.
 */
export function quandoSugerido(feita: Pick<Visita, 'tipo' | 'data'>): { data: Data | null; hora: Hora | null } {
  if (feita.tipo === 'entrega_tecnica') return { data: somarMeses(feita.data, MESES_ATE_REVISAO), hora: HORA_REVISAO };
  return { data: null, hora: null };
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

/** Normaliza o montador conforme o tipo: só a montagem leva montador. */
export function montadorParaTipo(tipo: TipoVisita, montadorId: string | null): string | null {
  return tipo === 'montagem' ? montadorId : null;
}
