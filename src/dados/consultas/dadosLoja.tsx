import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { banco, type ItemFilaFoto } from '../banco';
import type { Ambiente, Cliente, Foto, Id, Montador, Obra, Pendencia, Visita } from '../../dominio/tipos';
import { calcularStatus, type Status } from '../../dominio/status';
import { proximaVisita } from '../../dominio/visitas';
import type { ResumoObra } from '../../dominio/filtros';
import { compararDataHora } from '../../dominio/datas';

/**
 * Modelo de leitura local: as telas leem os dados da loja guardados no aparelho e se atualizam
 * sozinhas quando qualquer gravação muda o banco local.
 */
export interface DadosLoja {
  clientes: Cliente[];
  montadores: Montador[];
  obras: Obra[];
  visitas: Visita[];
  pendencias: Pendencia[];
  fotos: Foto[];
  cliente: Map<Id, Cliente>;
  montador: Map<Id, Montador>;
  obra: Map<Id, Obra>;
  ambiente: Map<Id, Ambiente>;
  ambientesDaObra: Map<Id, Ambiente[]>;
  visitasDaObra: Map<Id, Visita[]>;
  pendenciasDaObra: Map<Id, Pendencia[]>;
  fotosDaObra: Map<Id, Foto[]>;
  obrasDoCliente: Map<Id, number>;
  status: Map<Id, Status>;
  resumos: ResumoObra[];
}

function agrupar<T>(lista: readonly T[], chave: (x: T) => Id): Map<Id, T[]> {
  const m = new Map<Id, T[]>();
  for (const x of lista) {
    const k = chave(x);
    const l = m.get(k);
    if (l) l.push(x);
    else m.set(k, [x]);
  }
  return m;
}

export function montarDados(
  bruto: { clientes: Cliente[]; montadores: Montador[]; obras: Obra[]; ambientes: Ambiente[]; visitas: Visita[]; pendencias: Pendencia[]; fotos: Foto[] },
  hoje: string,
): DadosLoja {
  const cmp = (a: string, b: string) => a.localeCompare(b, 'pt-BR');
  const clientes = [...bruto.clientes].sort((a, b) => cmp(a.nome, b.nome));
  const montadores = [...bruto.montadores].sort((a, b) => cmp(a.nome, b.nome));
  const visitas = [...bruto.visitas].sort(compararDataHora);
  const fotos = [...bruto.fotos].sort((a, b) => b.criada_em.localeCompare(a.criada_em));
  const cliente = new Map(clientes.map((c) => [c.id, c]));
  const montador = new Map(montadores.map((m) => [m.id, m]));
  const obra = new Map(bruto.obras.map((o) => [o.id, o]));
  const ambiente = new Map(bruto.ambientes.map((a) => [a.id, a]));
  const ambientesDaObra = agrupar([...bruto.ambientes].sort((a, b) => a.ordem - b.ordem), (a) => a.obra_id);
  const visitasDaObra = agrupar(visitas, (v) => v.obra_id);
  const pendenciasDaObra = agrupar(bruto.pendencias, (p) => p.obra_id);
  const fotosDaObra = agrupar(fotos, (f) => f.obra_id);
  const obrasDoCliente = new Map<Id, number>();
  for (const o of bruto.obras) obrasDoCliente.set(o.cliente_id, (obrasDoCliente.get(o.cliente_id) ?? 0) + 1);

  const status = new Map<Id, Status>();
  const resumos: ResumoObra[] = bruto.obras.map((o) => {
    const vs = visitasDaObra.get(o.id) ?? [];
    const ambs = ambientesDaObra.get(o.id) ?? [];
    const s = calcularStatus({ visitas: vs, pendencias: pendenciasDaObra.get(o.id) ?? [], ambientes: ambs }, hoje);
    status.set(o.id, s);
    const c = cliente.get(o.cliente_id);
    const ids = [...new Set(ambs.map((a) => a.montador_id).filter((x): x is Id => !!x))];
    return {
      id: o.id,
      cliente: c?.nome ?? '',
      clienteTelefone: c?.telefone ?? '',
      clienteCpf: c?.cpf ?? '',
      rua: o.rua,
      numero: o.numero,
      bairro: o.bairro,
      cidade: o.cidade,
      status: s,
      proxima: proximaVisita(vs, hoje),
      montadores: ids.map((id) => ({ id, nome: montador.get(id)?.nome ?? '' })).filter((m) => m.nome),
      ambientes: ambs.map((a) => a.nome),
      criada_em: o.criada_em,
      data_montagem: o.data_montagem,
    };
  });

  return {
    clientes, montadores, obras: bruto.obras, visitas, pendencias: bruto.pendencias, fotos, cliente, montador, obra, ambiente,
    ambientesDaObra, visitasDaObra, pendenciasDaObra, fotosDaObra, obrasDoCliente, status, resumos,
  };
}

const Contexto = createContext<DadosLoja | undefined>(undefined);

export function ProvedorDadosLoja({ hoje, children }: { hoje: string; children: ReactNode }) {
  const bruto = useLiveQuery(async () => {
    const [clientes, montadores, obras, ambientes, visitas, pendencias, fotos] = await Promise.all([
      banco.clientes.toArray(),
      banco.montadores.toArray(),
      banco.obras.toArray(),
      banco.ambientes.toArray(),
      banco.visitas.toArray(),
      banco.pendencias.toArray(),
      banco.fotos.toArray(),
    ]);
    return { clientes, montadores, obras, ambientes, visitas, pendencias, fotos };
  });
  const dados = useMemo(() => (bruto ? montarDados(bruto, hoje) : undefined), [bruto, hoje]);
  return <Contexto.Provider value={dados}>{children}</Contexto.Provider>;
}

/** undefined enquanto carrega do aparelho. */
export const useDadosLoja = () => useContext(Contexto);

/** Fila de fotos (estado de cada envio). */
export function useFilaFotos(): ItemFilaFoto[] | undefined {
  return useLiveQuery(() => banco.filaFotos.orderBy('criada_em').toArray());
}

/** Quantidades para "Apagar todos os dados" (computador). */
export function useContagensGerais() {
  return useLiveQuery(async () => ({
    obras: await banco.obras.count(),
    clientes: await banco.clientes.count(),
    montadores: await banco.montadores.count(),
    fotos: await banco.fotos.count(),
  }));
}
