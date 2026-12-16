/** Ids gerados no aparelho (UUID), para criar registros sem sinal. */
export function novoId(): string {
  return crypto.randomUUID();
}
