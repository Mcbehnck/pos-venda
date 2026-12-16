/** Erro de regra de negócio, com mensagem pronta para mostrar. */
export class ErroDeRegra extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDeRegra';
  }
}

export function mensagemDeErro(e: unknown): string {
  if (e instanceof ErroDeRegra) return e.message;
  return 'Não foi possível salvar. Tente de novo.';
}
