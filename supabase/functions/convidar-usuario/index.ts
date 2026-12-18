// Edge Function: o responsável da loja convida uma pessoa por e-mail.
// Roda no Supabase (Deno). A chave de serviço fica só aqui, nos segredos da função; nunca no app nem no repositório.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const responder = (corpo: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return responder({ erro: 'Pedido inválido.' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const servico = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  // quem pede: precisa estar logado, ativo e ser responsável de uma loja ativa
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: quem } = await servico.auth.getUser(token);
  if (!quem.user) return responder({ erro: 'Sessão encerrada. Entre de novo.' }, 401);
  const { data: eu } = await servico.from('usuarios').select('loja_id, papel, ativo').eq('id', quem.user.id).maybeSingle();
  if (!eu || eu.papel !== 'responsavel' || !eu.ativo || !eu.loja_id) return responder({ erro: 'Só o responsável da loja libera acessos.' }, 403);
  const { data: loja } = await servico.from('lojas').select('ativa').eq('id', eu.loja_id).maybeSingle();
  if (!loja?.ativa) return responder({ erro: 'Esta loja está desativada.' }, 403);

  let email = '';
  try {
    email = String((await req.json()).email ?? '').trim().toLowerCase();
  } catch {
    return responder({ erro: 'Pedido inválido.' }, 400);
  }
  if (!EMAIL.test(email)) return responder({ erro: 'Digite um e-mail válido.' }, 400);

  const { data: existente } = await servico.from('usuarios').select('id').ilike('email', email).maybeSingle();
  if (existente) return responder({ erro: 'Este e-mail já tem acesso.' }, 409);

  const origem = req.headers.get('Origin') ?? Deno.env.get('SITE_URL') ?? '';
  const { data: convite, error } = await servico.auth.admin.inviteUserByEmail(email, origem ? { redirectTo: `${origem}/nova-senha` } : undefined);
  if (error || !convite.user) {
    const jaExiste = error?.status === 422 || /already|registered/i.test(error?.message ?? '');
    return responder({ erro: jaExiste ? 'Este e-mail já tem uma conta.' : 'Não foi possível enviar o convite. Tente de novo.' }, jaExiste ? 409 : 502);
  }

  const { error: erroPerfil } = await servico.from('usuarios').insert({ id: convite.user.id, loja_id: eu.loja_id, email, papel: 'equipe' });
  if (erroPerfil) {
    await servico.auth.admin.deleteUser(convite.user.id); // não deixa conta sem loja
    return responder({ erro: 'Não foi possível liberar o acesso. Tente de novo.' }, 500);
  }
  return responder({ ok: true });
});
