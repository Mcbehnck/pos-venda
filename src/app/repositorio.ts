import type { Repositorio } from '../dados/repositorio';
import { criarRepositorioDemo } from '../dados/demo/repositorioDemo';

/** Implementação ativa. Na etapa 4 entra a do Supabase, escolhida pela configuração. */
export const repo: Repositorio = criarRepositorioDemo();
