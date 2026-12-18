// Edge Function: o responsável da loja cancela um convite que ainda não foi aceito.
// Só apaga quem nunca entrou no app; quem já entrou deve ser desativado (os registros ficam).
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const responder = (corpo: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return responder({ erro: 'Pedido inválido.' }, 405);

  const servico = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: quem } = await servico.auth.getUser(token);
  if (!quem.user) return responder({ erro: 'Sessão encerrada. Entre de novo.' }, 401);
  const { data: eu } = await servico.from('usuarios').select('loja_id, papel, ativo').eq('id', quem.user.id).maybeSingle();
  if (!eu || eu.papel !== 'responsavel' || !eu.ativo || !eu.loja_id) return responder({ erro: 'Só o responsável da loja cancela convites.' }, 403);

  let id = '';
  try {
    id = String((await req.json()).id ?? '');
  } catch {
    return responder({ erro: 'Pedido inválido.' }, 400);
  }
  if (!/^[0-9a-f-]{36}$/i.test(id) || id === quem.user.id) return responder({ erro: 'Pedido inválido.' }, 400);

  // só gente da equipe da mesma loja
  const { data: alvo } = await servico.from('usuarios').select('id, papel, loja_id').eq('id', id).maybeSingle();
  if (!alvo || alvo.loja_id !== eu.loja_id || alvo.papel !== 'equipe') return responder({ erro: 'Este convite não existe mais.' }, 404);

  // só quem nunca entrou
  const { data: conta } = await servico.auth.admin.getUserById(id);
  if (!conta.user) return responder({ erro: 'Este convite não existe mais.' }, 404);
  if (conta.user.last_sign_in_at) return responder({ erro: 'Esta pessoa já entrou no app. Desative o acesso.' }, 409);

  const { error } = await servico.auth.admin.deleteUser(id); // o perfil sai junto (on delete cascade)
  if (error) return responder({ erro: 'Não foi possível cancelar o convite. Tente de novo.' }, 500);
  return responder({ ok: true });
});
