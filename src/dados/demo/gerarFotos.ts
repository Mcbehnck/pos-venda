/** Desenha fotos de exemplo (ambiente + tom) para o modo de demonstração. */
async function desenhar(rotulo: string, tom: number, lado: number, largura: number, altura: number): Promise<Blob> {
  const l = Math.round((largura * lado) / Math.max(largura, altura));
  const a = Math.round((altura * lado) / Math.max(largura, altura));
  const tela = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(l, a) : Object.assign(document.createElement('canvas'), { width: l, height: a });
  const ctx = tela.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  ctx.fillStyle = `hsl(${tom} 18% 72%)`;
  ctx.fillRect(0, 0, l, a);
  ctx.fillStyle = `hsl(${tom} 16% 58%)`;
  ctx.fillRect(0, a * 0.62, l, a * 0.38);
  ctx.fillStyle = `hsl(${tom} 14% 86%)`;
  ctx.fillRect(l * 0.12, a * 0.22, l * 0.32, a * 0.4);
  ctx.fillRect(l * 0.52, a * 0.22, l * 0.36, a * 0.4);
  ctx.fillStyle = 'rgba(22,25,28,.82)';
  ctx.font = `700 ${Math.round(a * 0.09)}px system-ui, sans-serif`;
  ctx.fillText(rotulo, l * 0.06, a * 0.92);
  if ('convertToBlob' in tela) return tela.convertToBlob({ type: 'image/jpeg', quality: 0.7 });
  return new Promise((ok) => (tela as HTMLCanvasElement).toBlob((b) => ok(b!), 'image/jpeg', 0.7));
}

export async function gerarFotoExemplo(rotulo: string, tom: number): Promise<{ foto: Blob; miniatura: Blob }> {
  const [foto, miniatura] = await Promise.all([desenhar(rotulo, tom, 1200, 4, 3), desenhar(rotulo, tom, 400, 4, 3)]);
  return { foto, miniatura };
}
