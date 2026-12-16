import { useState } from 'react';
import { ErroDeRegra, mensagemDeErro } from '../dados/erros';

/** Estado de gravação de um formulário: "Salvando…" e mensagem de erro. */
export function useSalvar() {
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  async function salvar(acao: () => Promise<void>): Promise<boolean> {
    setSalvando(true);
    setErro(null);
    try {
      await acao();
      return true;
    } catch (e) {
      if (!(e instanceof ErroDeRegra)) console.error(e);
      setErro(mensagemDeErro(e));
      return false;
    } finally {
      setSalvando(false);
    }
  }
  return { salvando, erro, setErro, salvar };
}
