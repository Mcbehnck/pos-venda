import type { Foto } from '../dominio/tipos';
import type { Repositorio } from './repositorio';

/** Gera e baixa um .zip com as fotos (no aparelho, sem servidor). */
export async function baixarZip(repo: Repositorio, fotos: readonly { foto: Foto; nome: string }[], arquivo: string): Promise<void> {
  const { zip } = await import('fflate');
  const entradas: Record<string, Uint8Array> = {};
  const usados = new Set<string>();
  for (const { foto, nome } of fotos) {
    const url = await repo.urlDaFoto(foto, false);
    if (!url) continue;
    const dadosFoto = new Uint8Array(await (await fetch(url)).arrayBuffer());
    let n = nome;
    for (let i = 2; usados.has(n); i++) n = nome.replace(/(\.jpg)$/, `-${i}$1`);
    usados.add(n);
    entradas[n] = dadosFoto;
  }
  const pronto = await new Promise<Uint8Array>((ok, erro) => zip(entradas, { level: 0 }, (e, d) => (e ? erro(e) : ok(d))));
  const url = URL.createObjectURL(new Blob([pronto as BlobPart], { type: 'application/zip' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = arquivo;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function nomeSeguro(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}
