-- Cria a primeira loja e liga a ela uma conta já criada em Authentication > Users.
-- Troque os três valores entre aspas antes de rodar. A cor é a da loja, no formato #RRGGBB.
with loja as (
  insert into public.lojas (nome, cor) values ('NOME DA LOJA', '#1F6FEB') returning id
)
insert into public.usuarios (id, loja_id, email)
select u.id, loja.id, u.email from auth.users u, loja where lower(u.email) = lower('EMAIL@DA.CONTA');
