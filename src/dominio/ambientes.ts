import type { Ambiente } from './tipos';
import { normalizar } from './texto';

export const TIPOS_AMBIENTE = [
  'Cozinha', 'Sala', 'Quarto', 'Suíte', 'Banheiro', 'Lavabo', 'Lavanderia', 'Área gourmet', 'Escritório', 'Closet', 'Varanda',
] as const;

export type AmbienteEditavel = Pick<Ambiente, 'id' | 'nome' | 'ordem' | 'nome_automatico'> & Partial<Ambiente>;

/** Tipo de um nome automático: "Sala 2" → "Sala". */
export function tipoDoNome(nome: string): string {
  return nome.replace(/\s+\d+$/, '');
}

export const mesmoNome = (a: string, b: string) => normalizar(a) === normalizar(b);

/**
 * Numeração automática: tipo único fica sem número; a partir do segundo, todos daquele tipo são numerados
 * (Sala 1, Sala 2), na ordem. Nomes escritos ou renomeados à mão não são renumerados.
 */
export function renumerar<T extends AmbienteEditavel>(lista: readonly T[]): T[] {
  const ordenada = [...lista].sort((a, b) => a.ordem - b.ordem);
  const porTipo = new Map<string, T[]>();
  for (const a of ordenada) {
    if (!a.nome_automatico) continue;
    const t = normalizar(tipoDoNome(a.nome));
    porTipo.set(t, [...(porTipo.get(t) ?? []), a]);
  }
  const novosNomes = new Map<string, string>();
  for (const grupo of porTipo.values()) {
    const base = tipoDoNome(grupo[0]!.nome);
    grupo.forEach((a, i) => novosNomes.set(a.id, grupo.length === 1 ? base : `${base} ${i + 1}`));
  }
  return ordenada.map((a) => (novosNomes.has(a.id) ? { ...a, nome: novosNomes.get(a.id)! } : a));
}

/** Acrescenta um ambiente de tipo sugerido (automático) ou de nome livre (manual) e renumera. */
export function adicionarAmbiente<T extends AmbienteEditavel>(lista: readonly T[], novo: T): T[] {
  const ordem = lista.reduce((m, a) => Math.max(m, a.ordem), -1) + 1;
  return renumerar([...lista, { ...novo, ordem }]);
}

export function removerAmbiente<T extends AmbienteEditavel>(lista: readonly T[], id: string): T[] {
  return renumerar(lista.filter((a) => a.id !== id));
}

/** Renomear à mão tira o ambiente da numeração automática. */
export function renomearAmbiente<T extends AmbienteEditavel>(lista: readonly T[], id: string, nome: string): T[] {
  return renumerar(lista.map((a) => (a.id === id ? { ...a, nome: nome.trim(), nome_automatico: false } : a)));
}

export function moverAmbiente<T extends AmbienteEditavel>(lista: readonly T[], id: string, delta: -1 | 1): T[] {
  const ordenada = [...lista].sort((a, b) => a.ordem - b.ordem);
  const i = ordenada.findIndex((a) => a.id === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= ordenada.length) return ordenada;
  [ordenada[i], ordenada[j]] = [ordenada[j]!, ordenada[i]!];
  return renumerar(ordenada.map((a, k) => ({ ...a, ordem: k })));
}

export type ErroAmbientes = { tipo: 'vazio' } | { tipo: 'nome_vazio'; id: string } | { tipo: 'repetido'; nome: string };

/** Mínimo 1 ambiente; nomes não vazios e únicos na obra (sem diferenciar acento e maiúsculas). */
export function validarAmbientes(lista: readonly AmbienteEditavel[]): ErroAmbientes | null {
  if (lista.length === 0) return { tipo: 'vazio' };
  const vistos = new Set<string>();
  for (const a of lista) {
    if (!a.nome.trim()) return { tipo: 'nome_vazio', id: a.id };
    const n = normalizar(a.nome);
    if (vistos.has(n)) return { tipo: 'repetido', nome: a.nome };
    vistos.add(n);
  }
  return null;
}

export function mensagemErroAmbientes(e: ErroAmbientes): string {
  if (e.tipo === 'vazio') return 'A obra precisa de pelo menos 1 ambiente.';
  if (e.tipo === 'nome_vazio') return 'Dê um nome ao ambiente.';
  return `Já existe um ambiente chamado "${e.nome}" nesta obra.`;
}
