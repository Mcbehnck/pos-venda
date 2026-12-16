import { describe, expect, it } from 'vitest';
import { gerarExemplo } from './exemplo';
import { calcularStatus, ORDEM_STATUS } from '../../dominio/status';
import { hojeData } from '../../dominio/datas';

describe('dados de exemplo', () => {
  const ex = gerarExemplo(new Date('2026-12-15T12:00:00'));
  const hoje = hojeData(new Date('2026-12-15T12:00:00'));
  it('4 montadores e 13 clientes', () => {
    expect(ex.montadores.length).toBe(4);
    expect(ex.clientes.length).toBe(13);
  });
  it('obras em todos os 7 status', () => {
    const status = new Set(ex.obras.map((o) => calcularStatus({
      visitas: ex.visitas.filter((v) => v.obra_id === o.id),
      pendencias: ex.pendencias.filter((p) => p.obra_id === o.id),
      ambientes: ex.ambientes.filter((a) => a.obra_id === o.id),
    }, hoje)));
    expect([...status].sort()).toEqual([...ORDEM_STATUS].sort());
  });
  it('duas visitas do mesmo montador no mesmo dia', () => {
    const chaves = ex.visitas.filter((v) => v.montador_id).map((v) => `${v.montador_id}|${v.data}`);
    expect(chaves.length).toBeGreaterThan(new Set(chaves).size);
  });
  it('montador só em visitas de montagem e todo ambiente na obra', () => {
    expect(ex.visitas.every((v) => v.tipo === 'montagem' || v.montador_id === null)).toBe(true);
    expect(ex.obras.every((o) => ex.ambientes.some((a) => a.obra_id === o.id))).toBe(true);
  });
});
