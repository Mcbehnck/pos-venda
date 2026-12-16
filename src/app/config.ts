/** Endereço e chave pública do Supabase (publicáveis; a chave secreta nunca entra no site). Sem eles, modo de demonstração. */
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? '';
export const SUPABASE_CHAVE: string = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';
export const usaSupabase = SUPABASE_URL !== '' && SUPABASE_CHAVE !== '';
