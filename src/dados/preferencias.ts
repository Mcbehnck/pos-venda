/** Preferências guardadas só neste aparelho (filtros, aviso de nome). */
export function lerPreferencia<T>(chave: string, padrao: T): T {
  try {
    const v = localStorage.getItem(`esquadro-${chave}`);
    return v === null ? padrao : (JSON.parse(v) as T);
  } catch {
    return padrao;
  }
}

export function gravarPreferencia(chave: string, valor: unknown) {
  try {
    localStorage.setItem(`esquadro-${chave}`, JSON.stringify(valor));
  } catch {
    /* sem armazenamento */
  }
}
