import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_CHAVE, SUPABASE_URL } from '../../app/config';

let instancia: SupabaseClient | null = null;

/** Cliente único do Supabase (carregado sob demanda, fora do pacote inicial). */
export function cliente(): SupabaseClient {
  instancia ??= createClient(SUPABASE_URL, SUPABASE_CHAVE, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'esquadro-sessao' },
  });
  return instancia;
}
