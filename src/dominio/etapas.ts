import type { TipoVisita } from './tipos';

export type Fase = 'cliente' | 'montagem';

export interface Etapa {
  numero: number;
  tipo: TipoVisita;
  nome: string;
  curto: string;
  fase: Fase;
}

/** As 6 etapas (a 6ª, Revisão programada, é regra nova aprovada pelo dono). */
export const ETAPAS: readonly Etapa[] = [
  { numero: 1, tipo: 'vistoria_pre', nome: 'Vistoria pré-montagem', curto: 'Vistoria pré', fase: 'cliente' },
  { numero: 2, tipo: 'entrega_ambientes', nome: 'Entrega dos ambientes', curto: 'Entrega', fase: 'cliente' },
  { numero: 3, tipo: 'montagem', nome: 'Montagem dos ambientes', curto: 'Montagem', fase: 'montagem' },
  { numero: 4, tipo: 'vistoria_pos', nome: 'Vistoria pós-montagem', curto: 'Vistoria pós', fase: 'montagem' },
  { numero: 5, tipo: 'entrega_tecnica', nome: 'Entrega técnica', curto: 'Entrega técnica', fase: 'montagem' },
  { numero: 6, tipo: 'revisao', nome: 'Revisão programada', curto: 'Revisão', fase: 'montagem' },
];

export const TOTAL_ETAPAS = ETAPAS.length;

export function etapa(tipo: TipoVisita): Etapa {
  const e = ETAPAS.find((x) => x.tipo === tipo);
  if (!e) throw new Error(`Tipo de visita desconhecido: ${tipo}`);
  return e;
}

/** Só a montagem leva montador. */
export const levaMontador = (tipo: TipoVisita) => tipo === 'montagem';

/** Revisão programada: sugerida 5 meses depois da data da entrega técnica, às 08:00. */
export const MESES_ATE_REVISAO = 5;
export const HORA_REVISAO = '08:00';
