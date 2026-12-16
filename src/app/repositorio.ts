import type { Repositorio } from '../dados/repositorio';
import { criarRepositorioDemo } from '../dados/demo/repositorioDemo';
import { criarRepositorioSupabase } from '../dados/supabase/repositorioSupabase';
import { usaSupabase } from './config';

/** Implementação ativa: Supabase quando o site tem endereço e chave pública; senão, demonstração. */
export const repo: Repositorio = usaSupabase ? criarRepositorioSupabase() : criarRepositorioDemo();
