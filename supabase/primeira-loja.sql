-- Cria a primeira loja e liga a ela, como responsável, uma conta já criada em Authentication > Users.
-- O responsável convida o resto da equipe pelo app (Ajustes > Usuários). Troque os três valores entre aspas antes de rodar. A cor é a da loja, no formato #RRGGBB.
with loja as (
  insert into public.lojas (nome, cor) values ('NOME DA LOJA', '#1F6FEB') returning id
)
insert into public.usuarios (id, loja_id, email, papel)
select u.id, loja.id, u.email, 'responsavel' from auth.users u, loja where lower(u.email) = lower('EMAIL@DA.CONTA');
