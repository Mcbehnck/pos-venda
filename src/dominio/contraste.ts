/**
 * Regra de ajuste automático da cor da loja (docs/design-system.md §3).
 * Muda só a luminosidade em OKLCH (o matiz fica; a saturação cai só para caber na tela) até passar o contraste.
 */
const lin = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const delin = (c: number) => {
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, v)) * 255);
};

export function hexValido(h: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(h);
}

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const hex = (a: number[]) => '#' + a.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();

function luminancia(h: string): number {
  const [r, g, b] = rgb(h).map(lin) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string): number {
  const x = luminancia(a);
  const y = luminancia(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function paraOklch(h: string): [number, number, number] {
  const [r, g, b] = rgb(h).map(lin) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}

function deOklch(L: number, C: number, H: number): { hex: string; dentro: boolean } {
  const A = C * Math.cos(H);
  const B = C * Math.sin(H);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const v = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return { hex: hex(v.map(delin)), dentro: v.every((x) => x >= -1e-4 && x <= 1 + 1e-4) };
}

function comLuminosidade(h: string, L: number): string {
  const [, C, H] = paraOklch(h);
  for (let c = C; c >= 0; c -= 0.002) {
    const o = deOklch(L, c, H);
    if (o.dentro) return o.hex;
  }
  return deOklch(L, 0, H).hex;
}

/** Ajusta a luminosidade (dir -1 escurece, +1 clareia) em passos de 0,005 até o contraste com o fundo atingir o alvo. */
export function ajustar(h: string, fundo: string, alvo: number, dir: -1 | 1): string {
  let [L] = paraOklch(h);
  let x = h.toUpperCase();
  let passos = 0;
  while (contraste(x, fundo) < alvo && passos < 400) {
    if ((dir < 0 && L <= 0) || (dir > 0 && L >= 1)) break;
    L = Math.min(1, Math.max(0, L + dir * 0.005));
    x = comLuminosidade(h, L);
    passos++;
  }
  return x;
}

export const BRANCO = '#FFFFFF';
export const GRAFITE = '#16191C';
export const SUPERFICIE_CLARA = '#FFFFFF';
export const SUPERFICIE_ESCURA = '#1B1E21';

export interface CoresDaLoja {
  acao: string;
  acaoTexto: string;
  texto: string;
}

function acao(h: string): { acao: string; acaoTexto: string } {
  if (contraste(h, BRANCO) >= 4.5) return { acao: h, acaoTexto: BRANCO };
  if (contraste(h, GRAFITE) >= 4.5) return { acao: h, acaoTexto: GRAFITE };
  return { acao: ajustar(h, BRANCO, 4.5, -1), acaoTexto: BRANCO };
}

export function coresDaLoja(cor: string, tema: 'claro' | 'escuro'): CoresDaLoja {
  const base = hexValido(cor) ? cor.toUpperCase() : GRAFITE;
  if (tema === 'claro') {
    return { ...acao(base), texto: ajustar(base, SUPERFICIE_CLARA, 4.5, -1) };
  }
  return { ...acao(ajustar(base, SUPERFICIE_ESCURA, 3, 1)), texto: ajustar(base, SUPERFICIE_ESCURA, 4.5, 1) };
}
