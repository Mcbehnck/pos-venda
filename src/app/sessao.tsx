import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Sessao } from '../dados/repositorio';
import { repo } from './repositorio';
import { aplicarMarca } from './marca';

interface ContextoSessao {
  sessao: Sessao | null;
  carregando: boolean;
  atualizar: () => Promise<void>;
  definir: (s: Sessao | null) => void;
}

const Contexto = createContext<ContextoSessao | null>(null);

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [carregando, setCarregando] = useState(true);

  const atualizar = useCallback(async () => {
    setSessao(await repo.sessaoAtual());
    setCarregando(false);
  }, []);

  useEffect(() => {
    void atualizar();
  }, [atualizar]);

  useEffect(() => {
    aplicarMarca(sessao?.loja.cor ?? null);
  }, [sessao?.loja.cor]);

  return <Contexto.Provider value={{ sessao, carregando, atualizar, definir: setSessao }}>{children}</Contexto.Provider>;
}

export function useSessao(): ContextoSessao {
  const c = useContext(Contexto);
  if (!c) throw new Error('useSessao fora do ProvedorSessao');
  return c;
}

/** Sessão garantida (telas dentro da moldura). */
export function useSessaoAtiva(): Sessao {
  const { sessao } = useSessao();
  if (!sessao) throw new Error('Sem sessão');
  return sessao;
}
