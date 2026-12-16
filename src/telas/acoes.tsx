import { createContext, useContext } from 'react';

export interface AcoesGlobais {
  abrirBusca: () => void;
  /** sem obra: escolhe a obra primeiro */
  abrirEnviarFotos: (obraId?: string, ambienteId?: string) => void;
}

export const ContextoAcoes = createContext<AcoesGlobais | null>(null);

export function useAcoes(): AcoesGlobais {
  const c = useContext(ContextoAcoes);
  if (!c) throw new Error('useAcoes fora da Moldura');
  return c;
}
