/** Avisos que nascem fora de uma tela (ex.: o servidor recusou uma alteração já feita no aparelho). */
type Ouvinte = (mensagem: string) => void;
const ouvintes = new Set<Ouvinte>();

export function aoRecusar(o: Ouvinte): () => void {
  ouvintes.add(o);
  return () => {
    ouvintes.delete(o);
  };
}

export function avisarRecusa(mensagem: string) {
  for (const o of ouvintes) o(mensagem);
}
