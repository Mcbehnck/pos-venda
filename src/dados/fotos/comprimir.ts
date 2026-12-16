/**
 * Compressão no aparelho, antes do envio (requisito fechado):
 * JPEG de ~150 KB (tolerância de 10%), lado maior até 1600 px; reduz a qualidade de 0,82 até 0,60
 * e depois o lado (mínimo 1100 px). Miniatura de ~400 px.
 */
export const ALVO_BYTES = 150 * 1024;
export const TOLERANCIA = 1.1;
export const LADO_MAX = 1600;
export const LADO_MIN = 1100;
export const QUALIDADE_INICIAL = 0.82;
export const QUALIDADE_MIN = 0.6;
export const LADO_MINIATURA = 400;

/** Plano de tentativas (qualidade, lado) na ordem do requisito. Função pura, testada. */
export function planoDeTentativas(ladoOriginal: number): { qualidade: number; lado: number }[] {
  const lado0 = Math.min(ladoOriginal, LADO_MAX);
  const plano: { qualidade: number; lado: number }[] = [];
  for (let q = QUALIDADE_INICIAL; q >= QUALIDADE_MIN - 1e-9; q -= 0.04) plano.push({ qualidade: Math.round(q * 100) / 100, lado: lado0 });
  if (plano[plano.length - 1]!.qualidade > QUALIDADE_MIN) plano.push({ qualidade: QUALIDADE_MIN, lado: lado0 });
  for (let lado = Math.round(lado0 * 0.9); lado >= LADO_MIN; lado = Math.round(lado * 0.9)) plano.push({ qualidade: QUALIDADE_MIN, lado });
  if (lado0 > LADO_MIN && plano[plano.length - 1]!.lado !== LADO_MIN) plano.push({ qualidade: QUALIDADE_MIN, lado: LADO_MIN });
  return plano;
}

export const dentroDoAlvo = (bytes: number) => bytes <= ALVO_BYTES * TOLERANCIA;

type Tela = OffscreenCanvas | HTMLCanvasElement;

function novaTela(l: number, a: number): Tela {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(l, a);
  const c = document.createElement('canvas');
  c.width = l;
  c.height = a;
  return c;
}

async function paraJpeg(tela: Tela, qualidade: number): Promise<Blob> {
  if ('convertToBlob' in tela) return tela.convertToBlob({ type: 'image/jpeg', quality: qualidade });
  return new Promise((ok, erro) => tela.toBlob((b) => (b ? ok(b) : erro(new Error('Falha ao gerar JPEG'))), 'image/jpeg', qualidade));
}

function desenhar(img: ImageBitmap, ladoMaior: number): Tela {
  const escala = Math.min(1, ladoMaior / Math.max(img.width, img.height));
  const l = Math.max(1, Math.round(img.width * escala));
  const a = Math.max(1, Math.round(img.height * escala));
  const tela = novaTela(l, a);
  const ctx = tela.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) throw new Error('Sem contexto 2D');
  ctx.drawImage(img, 0, 0, l, a);
  return tela;
}

export interface Comprimida {
  foto: Blob;
  miniatura: Blob;
}

export async function comprimir(original: Blob): Promise<Comprimida> {
  const img = await createImageBitmap(original, { imageOrientation: 'from-image' });
  try {
    const plano = planoDeTentativas(Math.max(img.width, img.height));
    let foto: Blob | null = null;
    let telaAtual: { lado: number; tela: Tela } | null = null;
    for (const t of plano) {
      if (!telaAtual || telaAtual.lado !== t.lado) telaAtual = { lado: t.lado, tela: desenhar(img, t.lado) };
      foto = await paraJpeg(telaAtual.tela, t.qualidade);
      if (dentroDoAlvo(foto.size)) break;
    }
    const miniatura = await paraJpeg(desenhar(img, LADO_MINIATURA), 0.72);
    return { foto: foto!, miniatura };
  } finally {
    img.close();
  }
}
