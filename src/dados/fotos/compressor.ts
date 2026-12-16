import type { Comprimida } from './comprimir';

/** Comprime num Web Worker (sem travar a tela); se o aparelho não tiver OffscreenCanvas, comprime na página. */
let trabalhador: Worker | null = null;
const esperando = new Map<string, { ok: (r: Comprimida) => void; erro: (e: Error) => void }>();

function obterTrabalhador(): Worker | null {
  if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return null;
  if (!trabalhador) {
    trabalhador = new Worker(new URL('./trabalhador.ts', import.meta.url), { type: 'module' });
    trabalhador.onmessage = (e: MessageEvent<{ id: string; erro?: string } & Partial<Comprimida>>) => {
      const p = esperando.get(e.data.id);
      if (!p) return;
      esperando.delete(e.data.id);
      if (e.data.erro || !e.data.foto || !e.data.miniatura) p.erro(new Error(e.data.erro ?? 'Falha na compressão'));
      else p.ok({ foto: e.data.foto, miniatura: e.data.miniatura });
    };
  }
  return trabalhador;
}

export async function comprimirFoto(id: string, original: Blob): Promise<Comprimida> {
  const t = obterTrabalhador();
  if (!t) {
    const { comprimir } = await import('./comprimir');
    return comprimir(original);
  }
  return new Promise((ok, erro) => {
    esperando.set(id, { ok, erro });
    t.postMessage({ id, original });
  });
}
