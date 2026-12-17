import { describe, expect, it } from 'vitest';
import { gerarExemplo } from './exemplo';
import { calcularStatus, ORDEM_STATUS } from '../../dominio/status';
import { hojeData } from '../../dominio/datas';

describe('dados de exemplo', () => {
  const ex = gerarExemplo(new Date('2026-12-15T12:00:00'));
  const hoje = hojeData(new Date('2026-12-15T12:00:00'));
  it('volumes previstos para a loja', () => {
    expect(ex.montadores.length).toBe(6);
    expect(ex.clientes.length).toBe(50);
    expect(ex.obras).toHaveLength(50);
    expect(ex.ambientes).toHaveLength(180);
    expect(ex.visitas).toHaveLength(120);
    expect(ex.pendencias).toHaveLength(35);
    expect(ex.fotos).toHaveLength(200);
  });
  it('obras em todos os 7 status', () => {
    const status = ex.obras.map((o) => calcularStatus({
      visitas: ex.visitas.filter((v) => v.obra_id === o.id),
      pendencias: ex.pendencias.filter((p) => p.obra_id === o.id),
      ambientes: ex.ambientes.filter((a) => a.obra_id === o.id),
    }, hoje));
    expect(ORDEM_STATUS.map((s) => status.filter((v) => v === s).length)).toEqual([8, 10, 5, 6, 8, 5, 8]);
  });
  it('duas visitas do mesmo montador no mesmo dia', () => {
    const chaves = ex.visitas.filter((v) => v.montador_id).map((v) => `${v.montador_id}|${v.data}`);
    expect(chaves.length).toBeGreaterThan(new Set(chaves).size);
  });
  it('não ocupa o mesmo horário do montador em duas obras', () => {
    const horarios = ex.visitas.filter((v) => v.montador_id).map((v) => [v.montador_id, v.data, v.hora].join('|'));
    expect(new Set(horarios).size).toBe(horarios.length);
  });
  it('montador só em visitas de montagem e todo ambiente na obra', () => {
    expect(ex.visitas.every((v) => v.tipo === 'montagem' || v.montador_id === null)).toBe(true);
    expect(ex.obras.every((o) => ex.ambientes.some((a) => a.obra_id === o.id))).toBe(true);
  });
});
