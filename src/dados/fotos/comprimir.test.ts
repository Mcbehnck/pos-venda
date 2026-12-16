import { describe, expect, it } from 'vitest';
import { dentroDoAlvo, planoDeTentativas } from './comprimir';
import { lerDataExif } from './exif';

describe('compressão de fotos', () => {
  it('reduz a qualidade de 0,82 a 0,60 antes de reduzir o lado, com mínimo de 1100 px', () => {
    const p = planoDeTentativas(4000);
    expect(p[0]).toEqual({ qualidade: 0.82, lado: 1600 });
    const qualidades = p.filter((t) => t.lado === 1600).map((t) => t.qualidade);
    expect(qualidades[qualidades.length - 1]).toBe(0.6);
    expect(p.filter((t) => t.lado < 1600).every((t) => t.qualidade === 0.6)).toBe(true);
    expect(p[p.length - 1]!.lado).toBe(1100);
  });
  it('foto pequena não é ampliada', () => expect(planoDeTentativas(900)[0]!.lado).toBe(900));
  it('tolerância de 10% sobre 150 KB', () => {
    expect(dentroDoAlvo(165 * 1024)).toBe(true);
    expect(dentroDoAlvo(166 * 1024)).toBe(false);
  });
});

describe('EXIF', () => {
  it('lê DateTimeOriginal', () => {
    // JPEG mínimo: SOI + APP1 Exif com IFD0 apontando para Exif IFD com 0x9003
    const data = '2026:12:15 09:30:00\0';
    const tiff: number[] = [];
    const u16 = (n: number) => tiff.push(n & 0xff, n >> 8);
    const u32 = (n: number) => tiff.push(n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, n >>> 24);
    tiff.push(0x49, 0x49); u16(42); u32(8);
    u16(1); u16(0x8769); u16(4); u32(1); u32(26); u32(0);
    u16(1); u16(0x9003); u16(2); u32(data.length); u32(44); u32(0);
    for (const c of data) tiff.push(c.charCodeAt(0));
    const app1 = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
    const bytes = [0xff, 0xd8, 0xff, 0xe1, (app1.length + 2) >> 8, (app1.length + 2) & 0xff, ...app1, 0xff, 0xd9];
    expect(lerDataExif(new Uint8Array(bytes).buffer)).toBe('2026-12-15T09:30:00');
  });
  it('sem EXIF devolve null', () => expect(lerDataExif(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]).buffer)).toBeNull());
});
