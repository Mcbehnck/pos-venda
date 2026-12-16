/** Normaliza para busca: sem acentos, minúsculas, espaços simples. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Verdadeiro se todas as palavras do termo aparecem em algum dos campos. */
export function combina(termo: string, campos: ReadonlyArray<string | null | undefined>): boolean {
  const palavras = normalizar(termo).split(' ').filter(Boolean);
  if (palavras.length === 0) return true;
  const alvo = normalizar(campos.filter(Boolean).join(' '));
  const alvoDigitos = alvo.replace(/\D/g, '');
  return palavras.every((p) => {
    if (alvo.includes(p)) return true;
    const d = p.replace(/\D/g, '');
    return d.length > 0 && d === p.replace(/[.\-()/\s]/g, '') && alvoDigitos.includes(d);
  });
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  const primeira = partes[0]!.charAt(0);
  const ultima = partes.length > 1 ? partes[partes.length - 1]!.charAt(0) : '';
  return (primeira + ultima).toUpperCase();
}
