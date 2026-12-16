import type { Ambiente, Data, Pendencia, Visita } from './tipos';
import { categoria, entregaTecnicaFeitaEm, estaAberta } from './pendencias';

export type Status =
  | 'aguardando_vistoria'
  | 'em_producao'
  | 'obra_com_pendencia'
  | 'liberada'
  | 'em_montagem'
  | 'assistencia'
  | 'concluida';

/** Ordem nos filtros e no resumo. */
export const ORDEM_STATUS: readonly Status[] = [
  'aguardando_vistoria',
  'em_producao',
  'obra_com_pendencia',
  'liberada',
  'em_montagem',
  'assistencia',
  'concluida',
];

export const NOME_STATUS: Record<Status, string> = {
  aguardando_vistoria: 'Aguardando vistoria',
  em_producao: 'Em produção',
  obra_com_pendencia: 'Obra com pendência',
  liberada: 'Liberada',
  em_montagem: 'Em montagem',
  assistencia: 'Assistência',
  concluida: 'Concluída',
};

export interface DadosStatus {
  visitas: readonly Visita[];
  pendencias: readonly Pendencia[];
  ambientes: readonly Ambiente[];
}

/** Status da obra, sempre calculado; vence a primeira regra verdadeira. */
export function calcularStatus({ visitas, pendencias, ambientes }: DadosStatus, hoje: Data): Status {
  const entregaEm = entregaTecnicaFeitaEm(visitas);
  const abertas = pendencias.filter(estaAberta);
  const feita = (tipo: Visita['tipo']) => visitas.some((v) => v.tipo === tipo && v.feita);

  if (abertas.some((p) => categoria(p, entregaEm) === 'assistencia')) return 'assistencia';
  if (abertas.some((p) => categoria(p, entregaEm) !== 'assistencia')) return 'obra_com_pendencia';
  if (feita('entrega_tecnica')) return 'concluida';
  if (feita('montagem') || feita('vistoria_pos')) return 'em_montagem';
  if (feita('vistoria_pre') || feita('entrega_ambientes')) return 'liberada';
  const nenhumaFeita = !visitas.some((v) => v.feita);
  if (nenhumaFeita && ambientes.some((a) => a.data_implantacao !== null && a.data_implantacao <= hoje)) return 'em_producao';
  return 'aguardando_vistoria';
}
