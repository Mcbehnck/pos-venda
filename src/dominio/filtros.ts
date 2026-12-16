import type { Data, Id, Visita } from './tipos';
import type { Status } from './status';
import { ORDEM_STATUS } from './status';
import { combina, normalizar } from './texto';
import { compararDataHora, somarDias } from './datas';

export interface ResumoObra {
  id: Id;
  cliente: string;
  clienteTelefone: string;
  clienteCpf: string;
  rua: string;
  numero: string;
  bairro: string;
  cidade: string;
  status: Status;
  proxima: Visita | null;
  /** montadores dos ambientes; vazio = sem montador */
  montadores: { id: Id; nome: string }[];
  ambientes: string[];
  criada_em: string;
  data_montagem: Data | null;
}

export type Ordem = 'proxima' | 'cliente' | 'recentes' | 'montagem' | 'status';
export type FiltroProxima = 'qualquer' | 'atrasadas' | 'hoje' | '7dias' | '30dias' | 'sem';
export const SEM_MONTADOR = 'sem';

export interface Filtros {
  ordem: Ordem;
  proxima: FiltroProxima;
  status: Status[];
  montadores: string[];
  cidades: string[];
}

export const FILTROS_PADRAO: Filtros = { ordem: 'proxima', proxima: 'qualquer', status: [], montadores: [], cidades: [] };

export const NOME_ORDEM: Record<Ordem, string> = {
  proxima: 'Próxima visita',
  cliente: 'Cliente A–Z',
  recentes: 'Mais recentes',
  montagem: 'Data da montagem',
  status: 'Status',
};

export const NOME_PROXIMA: Record<FiltroProxima, string> = {
  qualquer: 'Qualquer data',
  atrasadas: 'Atrasadas',
  hoje: 'Hoje',
  '7dias': 'Próximos 7 dias',
  '30dias': 'Próximos 30 dias',
  sem: 'Sem visita',
};

export function passaProxima(o: ResumoObra, f: FiltroProxima, hoje: Data): boolean {
  const v = o.proxima;
  switch (f) {
    case 'qualquer':
      return true;
    case 'sem':
      return v === null;
    case 'atrasadas':
      return v !== null && v.data < hoje;
    case 'hoje':
      return v !== null && v.data === hoje;
    case '7dias':
      return v !== null && v.data >= hoje && v.data <= somarDias(hoje, 7);
    case '30dias':
      return v !== null && v.data >= hoje && v.data <= somarDias(hoje, 30);
  }
}

export const passaBusca = (o: ResumoObra, termo: string) =>
  combina(termo, [o.cliente, o.bairro, o.cidade, o.rua, o.numero, ...o.montadores.map((m) => m.nome)]);

const passaStatus = (o: ResumoObra, s: readonly Status[]) => s.length === 0 || s.includes(o.status);
const passaMontador = (o: ResumoObra, m: readonly string[]) =>
  m.length === 0 || (o.montadores.length === 0 ? m.includes(SEM_MONTADOR) : o.montadores.some((x) => m.includes(x.id)));
const passaCidade = (o: ResumoObra, c: readonly string[]) =>
  c.length === 0 || c.some((x) => normalizar(x) === normalizar(o.cidade));

type Dimensao = 'busca' | 'proxima' | 'status' | 'montadores' | 'cidades';

function passa(o: ResumoObra, f: Filtros, busca: string, hoje: Data, exceto?: Dimensao): boolean {
  return (
    (exceto === 'busca' || passaBusca(o, busca)) &&
    (exceto === 'proxima' || passaProxima(o, f.proxima, hoje)) &&
    (exceto === 'status' || passaStatus(o, f.status)) &&
    (exceto === 'montadores' || passaMontador(o, f.montadores)) &&
    (exceto === 'cidades' || passaCidade(o, f.cidades))
  );
}

function comparar(ordem: Ordem, hoje: Data) {
  return (a: ResumoObra, b: ResumoObra): number => {
    switch (ordem) {
      case 'cliente':
        return a.cliente.localeCompare(b.cliente, 'pt-BR');
      case 'recentes':
        return b.criada_em.localeCompare(a.criada_em);
      case 'montagem':
        return (a.data_montagem ?? '9999').localeCompare(b.data_montagem ?? '9999') || a.cliente.localeCompare(b.cliente, 'pt-BR');
      case 'status':
        return ORDEM_STATUS.indexOf(a.status) - ORDEM_STATUS.indexOf(b.status) || a.cliente.localeCompare(b.cliente, 'pt-BR');
      case 'proxima': {
        if (!a.proxima && !b.proxima) return a.cliente.localeCompare(b.cliente, 'pt-BR');
        if (!a.proxima) return 1;
        if (!b.proxima) return -1;
        void hoje;
        return compararDataHora(a.proxima, b.proxima);
      }
    }
  };
}

export function aplicarFiltros(obras: readonly ResumoObra[], f: Filtros, busca: string, hoje: Data): ResumoObra[] {
  return obras.filter((o) => passa(o, f, busca, hoje)).sort(comparar(f.ordem, hoje));
}

export interface Contagens {
  proxima: Record<FiltroProxima, number>;
  status: Record<Status, number>;
  montadores: Map<string, number>;
  cidades: Map<string, number>;
}

/** Cada opção mostra a contagem considerando os outros filtros. */
export function contarOpcoes(obras: readonly ResumoObra[], f: Filtros, busca: string, hoje: Data): Contagens {
  const proxima = Object.fromEntries(Object.keys(NOME_PROXIMA).map((k) => [k, 0])) as Record<FiltroProxima, number>;
  const status = Object.fromEntries(ORDEM_STATUS.map((s) => [s, 0])) as Record<Status, number>;
  const montadores = new Map<string, number>();
  const cidades = new Map<string, number>();
  for (const o of obras) {
    if (passa(o, f, busca, hoje, 'proxima')) {
      for (const k of Object.keys(proxima) as FiltroProxima[]) if (passaProxima(o, k, hoje)) proxima[k]++;
    }
    if (passa(o, f, busca, hoje, 'status')) status[o.status]++;
    if (passa(o, f, busca, hoje, 'montadores')) {
      const ids = o.montadores.length === 0 ? [SEM_MONTADOR] : [...new Set(o.montadores.map((m) => m.id))];
      for (const id of ids) montadores.set(id, (montadores.get(id) ?? 0) + 1);
    }
    if (passa(o, f, busca, hoje, 'cidades') && o.cidade.trim()) {
      cidades.set(o.cidade.trim(), (cidades.get(o.cidade.trim()) ?? 0) + 1);
    }
  }
  return { proxima, status, montadores, cidades };
}

/** Resumo por status (sem filtro de status, respeitando a busca e os outros filtros). */
export function resumoPorStatus(obras: readonly ResumoObra[], f: Filtros, busca: string, hoje: Data): Record<Status, number> {
  return contarOpcoes(obras, f, busca, hoje).status;
}

export function quantidadeFiltrosAtivos(f: Filtros): number {
  return (f.proxima !== 'qualquer' ? 1 : 0) + f.status.length + f.montadores.length + f.cidades.length;
}
