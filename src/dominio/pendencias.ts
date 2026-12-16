import type { Carimbo, Pendencia, TipoPendencia, Visita } from './tipos';
import { etapa, type Fase } from './etapas';

export interface OpcaoTipo {
  codigo: TipoPendencia;
  nome: string;
  fase: Fase;
}

const cliente = (id: string, nome: string): OpcaoTipo => ({ codigo: `cliente.${id}`, nome, fase: 'cliente' });
const montagem = (id: string, nome: string): OpcaoTipo => ({ codigo: `montagem.${id}`, nome, fase: 'montagem' });

export const TIPOS_CLIENTE: readonly OpcaoTipo[] = [
  cliente('hidraulico', 'Ponto hidráulico'),
  cliente('eletrico', 'Ponto elétrico'),
  cliente('gas', 'Gás'),
  cliente('piso', 'Piso'),
  cliente('pintura', 'Pintura'),
  cliente('gesso', 'Gesso ou forro'),
  cliente('medida', 'Medida diferente do projeto'),
  cliente('outro', 'Outro'),
];

export const TIPOS_MONTAGEM: readonly OpcaoTipo[] = [
  montagem('avariada', 'Peça avariada'),
  montagem('faltando', 'Peça faltando'),
  montagem('ajuste', 'Ajuste de porta ou gaveta'),
  montagem('acabamento', 'Acabamento'),
  montagem('outro', 'Outro'),
];

export const TODOS_TIPOS = [...TIPOS_CLIENTE, ...TIPOS_MONTAGEM];

export function tiposDaFase(fase: Fase): readonly OpcaoTipo[] {
  return fase === 'cliente' ? TIPOS_CLIENTE : TIPOS_MONTAGEM;
}

export function faseDoTipo(tipo: TipoPendencia): Fase {
  return tipo.startsWith('cliente.') ? 'cliente' : 'montagem';
}

export function nomeDoTipo(tipo: TipoPendencia): string {
  return TODOS_TIPOS.find((t) => t.codigo === tipo)?.nome ?? 'Outro';
}

/** Pendências registradas numa visita herdam a fase dela. */
export const faseDaVisita = (v: Pick<Visita, 'tipo'>): Fase => etapa(v.tipo).fase;

/**
 * Categoria conforme o momento (regra nova, decisão do dono):
 * - assistência: aberta depois da entrega técnica feita;
 * - pendência do cliente: tipo da fase cliente, antes da entrega técnica;
 * - pendência de montagem: tipo da fase montagem, antes da entrega técnica.
 */
export type Categoria = 'pendencia_cliente' | 'pendencia_montagem' | 'assistencia';

export const NOME_CATEGORIA: Record<Categoria, string> = {
  pendencia_cliente: 'Pendência do cliente',
  pendencia_montagem: 'Pendência de montagem',
  assistencia: 'Assistência',
};

export function entregaTecnicaFeitaEm(visitas: readonly Visita[]): Carimbo | null {
  const feitas = visitas
    .filter((v) => v.tipo === 'entrega_tecnica' && v.feita && v.feita_em)
    .map((v) => v.feita_em!)
    .sort();
  return feitas[0] ?? null;
}

export function categoria(p: Pick<Pendencia, 'tipo' | 'aberta_em'>, entregaEm: Carimbo | null): Categoria {
  if (entregaEm && new Date(p.aberta_em).getTime() > new Date(entregaEm).getTime()) return 'assistencia';
  return faseDoTipo(p.tipo) === 'cliente' ? 'pendencia_cliente' : 'pendencia_montagem';
}

/** Tipos oferecidos ao abrir um problema agora: depois da entrega técnica, só os de montagem (assistência). */
export function tiposPermitidos(entregaEm: Carimbo | null, fase: Fase): readonly OpcaoTipo[] {
  return entregaEm ? TIPOS_MONTAGEM : tiposDaFase(fase);
}

export const estaAberta = (p: Pick<Pendencia, 'resolvida_em'>) => p.resolvida_em === null;
