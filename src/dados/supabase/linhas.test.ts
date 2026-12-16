import { describe, expect, it } from 'vitest';
import { desdeCursor, diferenca, ehFalhaDeRede, linhaDoServidor, maiorCarimbo, mensagemRecusa } from './linhas';

describe('sincronização', () => {
  it('converte hora e carimbos do servidor e tira colunas técnicas', () => {
    const l = linhaDoServidor<Record<string, unknown>>({ id: '1', hora: '08:30:00', feita_em: '2026-12-16T10:00:00+00:00', atualizado_em: 'x', papel: 'equipe' });
    expect(l).toEqual({ id: '1', hora: '08:30', feita_em: '2026-12-16T10:00:00.000Z' });
  });
  it('envia só os campos alterados e nunca os do banco', () => {
    expect(diferenca({ id: '1', nome: 'A', cpf: '1', total_fotos: 2 }, { id: '1', nome: 'B', cpf: '1', total_fotos: 9 })).toEqual({ nome: 'B' });
  });
  it('lê de novo os últimos 2 minutos', () => {
    expect(desdeCursor('2026-12-16T10:02:00.000Z')).toBe('2026-12-16T10:00:00.000Z');
  });
  it('acha o maior carimbo', () => {
    expect(maiorCarimbo(null, [{ a: '2026-12-16T10:00:00+00:00' }, { a: '2026-12-16T11:00:00+00:00' }], 'a')).toBe('2026-12-16T11:00:00+00:00');
    expect(maiorCarimbo('2026-12-17T00:00:00Z', [{ a: '2026-12-16T11:00:00+00:00' }], 'a')).toBe('2026-12-17T00:00:00Z');
  });
  it('separa falha de rede de recusa do servidor', () => {
    expect(ehFalhaDeRede({ code: '23505' }, false)).toBe(true);
    expect(ehFalhaDeRede({ message: 'TypeError: Failed to fetch', code: '' }, true)).toBe(true);
    expect(ehFalhaDeRede({ code: '23505', status: 409 }, true)).toBe(false);
    expect(ehFalhaDeRede({ code: 'PGRST301', status: 401 }, true)).toBe(true);
  });
  it('explica o conflito de agenda', () => {
    expect(mensagemRecusa({ code: '23505', message: 'duplicate key value violates unique constraint "visitas_montador_horario"' })).toMatch(/montador/);
  });
});
