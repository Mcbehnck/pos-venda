-- Testes do banco: isolamento entre lojas (RLS, Storage), gatilhos e gravações atômicas.
-- Roda num Postgres local depois de base-local.sql e da migração (npm run test:banco).
\set ON_ERROR_STOP 1
set client_min_messages = notice;

create schema teste;
grant usage on schema teste to authenticated, anon;
create function teste.ok(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok: %', msg;
end $$;
create function teste.recusa(comando text, msg text) returns void language plpgsql as $$
begin
  begin
    execute comando;
  exception when others then
    raise notice 'ok: % (%)', msg, sqlerrm;
    return;
  end;
  raise exception 'FALHOU (deveria recusar): %', msg;
end $$;
create function teste.linhas(comando text) returns bigint language plpgsql as $$
declare n bigint;
begin
  execute comando;
  get diagnostics n = row_count;
  return n;
end $$;
grant execute on all functions in schema teste to authenticated, anon;

-- lojas e pessoas
insert into auth.users values
  ('a0000000-0000-0000-0000-00000000000a'), ('b0000000-0000-0000-0000-00000000000b'),
  ('c0000000-0000-0000-0000-00000000000c'), ('d0000000-0000-0000-0000-00000000000d'),
  ('e0000000-0000-0000-0000-00000000000e');
insert into public.lojas (id, nome, cor, ativa) values
  ('10000000-0000-0000-0000-000000000001', 'Loja A', '#335577', true),
  ('20000000-0000-0000-0000-000000000002', 'Loja B', '#775533', true),
  ('30000000-0000-0000-0000-000000000003', 'Loja C', '#557733', false);
insert into public.usuarios (id, loja_id, email, papel, ativo) values
  ('a0000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'a@a', 'equipe', true),
  ('b0000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-000000000002', 'b@b', 'equipe', true),
  ('c0000000-0000-0000-0000-00000000000c', '30000000-0000-0000-0000-000000000003', 'c@c', 'equipe', true),
  ('d0000000-0000-0000-0000-00000000000d', null, 'adm@x', 'admin', true),
  ('e0000000-0000-0000-0000-00000000000e', '10000000-0000-0000-0000-000000000001', 'e@a', 'equipe', false);
insert into storage.objects (bucket_id, name) values
  ('fotos', 'lojas/10000000-0000-0000-0000-000000000001/obras/x/1.jpg'),
  ('fotos', 'lojas/20000000-0000-0000-0000-000000000002/obras/y/2.jpg');

-- ───── usuário da loja A cria dados ─────
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);

select public.criar_obra('{
  "id": "0b000000-0000-0000-0000-0000000000a1",
  "cliente_novo": {"id": "0c000000-0000-0000-0000-0000000000a1", "nome": "Cliente A"},
  "observacao": "", "cidade": "X",
  "ambientes": [
    {"id": "0a000000-0000-0000-0000-0000000000a1", "nome": "Cozinha", "ordem": 0, "nome_automatico": true},
    {"id": "0a000000-0000-0000-0000-0000000000a2", "nome": "Sala", "ordem": 1, "nome_automatico": true}],
  "primeira_visita": {"id": "0e000000-0000-0000-0000-0000000000a1", "tipo": "vistoria_pre", "data": "2026-12-20", "hora": "08:00", "observacao": ""}
}');
select public.criar_obra('{"id": "0b000000-0000-0000-0000-0000000000a1", "cliente_id": "0c000000-0000-0000-0000-0000000000a1", "ambientes": [{"id": "0a000000-0000-0000-0000-0000000000a9", "nome": "X", "ordem": 0}]}');
select teste.ok((select count(*) from public.ambientes) = 2, 'criar_obra repetida não duplica');
select teste.ok((select loja_id from public.obras) = '10000000-0000-0000-0000-000000000001', 'loja vem do usuário');
select teste.recusa($$select public.criar_obra('{"id": "0b000000-0000-0000-0000-0000000000a2", "cliente_id": "0c000000-0000-0000-0000-0000000000a1", "ambientes": []}')$$, 'obra sem ambiente');
select teste.recusa($$set constraints all immediate; insert into public.ambientes (id, obra_id, nome) values ('0a000000-0000-0000-0000-0000000000a3', '0b000000-0000-0000-0000-0000000000a1', 'CÔZINHA ')$$, 'nome de ambiente repetido (sem acento e maiúsculas)');

insert into public.montadores (id, nome) values ('0d000000-0000-0000-0000-0000000000a1', 'Montador A');
insert into public.visitas (id, obra_id, tipo, data, hora, montador_id)
  values ('0e000000-0000-0000-0000-0000000000a2', '0b000000-0000-0000-0000-0000000000a1', 'montagem', '2026-12-21', '09:00', '0d000000-0000-0000-0000-0000000000a1');
select teste.recusa($$insert into public.visitas (id, obra_id, tipo, data, hora, montador_id) values ('0e000000-0000-0000-0000-0000000000a3', '0b000000-0000-0000-0000-0000000000a1', 'montagem', '2026-12-21', '09:00', '0d000000-0000-0000-0000-0000000000a1')$$, 'conflito de agenda do montador');
select teste.recusa($$insert into public.visitas (id, obra_id, tipo, data, hora, montador_id) values ('0e000000-0000-0000-0000-0000000000a4', '0b000000-0000-0000-0000-0000000000a1', 'revisao', '2026-12-22', '09:00', '0d000000-0000-0000-0000-0000000000a1')$$, 'montador só na montagem');
select teste.recusa($$insert into public.visitas (id, obra_id, tipo, data, hora) values ('0e000000-0000-0000-0000-0000000000a5', '0b000000-0000-0000-0000-0000000000a1', 'revisao', '2026-12-22', '19:30')$$, 'hora fora de 07:00–19:00');
select teste.recusa($$insert into public.visitas (id, obra_id, tipo, data, hora) values ('0e000000-0000-0000-0000-0000000000a6', '0b000000-0000-0000-0000-0000000000a1', 'revisao', '2026-12-22', '09:15')$$, 'hora fora dos passos de 30 min');

select public.registrar_visita_feita('0e000000-0000-0000-0000-0000000000a1', now(),
  '[{"id": "0f000000-0000-0000-0000-0000000000a1", "ambiente_id": "0a000000-0000-0000-0000-0000000000a2", "tipo": "cliente.piso", "descricao": "piso"}]',
  '{"id": "0e000000-0000-0000-0000-0000000000a7", "tipo": "entrega_ambientes", "data": "2026-12-23", "hora": "10:00", "montador_id": "0d000000-0000-0000-0000-0000000000a1", "observacao": ""}');
select public.registrar_visita_feita('0e000000-0000-0000-0000-0000000000a1', now(), '[{"id": "0f000000-0000-0000-0000-0000000000a9", "ambiente_id": "0a000000-0000-0000-0000-0000000000a2", "tipo": "cliente.piso"}]', null);
select teste.ok((select count(*) from public.pendencias) = 1, 'visita feita repetida não duplica pendência');
select teste.ok((select montador_id from public.visitas where id = '0e000000-0000-0000-0000-0000000000a7') is null, 'próxima visita sem montador fora da montagem');

insert into public.fotos (id, obra_id, ambiente_id, caminho, caminho_mini, criada_em) values
  ('0f100000-0000-0000-0000-0000000000a1', '0b000000-0000-0000-0000-0000000000a1', '0a000000-0000-0000-0000-0000000000a2',
   'lojas/10000000-0000-0000-0000-000000000001/obras/0b000000-0000-0000-0000-0000000000a1/0f100000-0000-0000-0000-0000000000a1.jpg',
   'lojas/10000000-0000-0000-0000-000000000001/obras/0b000000-0000-0000-0000-0000000000a1/0f100000-0000-0000-0000-0000000000a1_mini.jpg', now() - interval '1 day'),
  ('0f100000-0000-0000-0000-0000000000a2', '0b000000-0000-0000-0000-0000000000a1', '0a000000-0000-0000-0000-0000000000a2',
   'lojas/10000000-0000-0000-0000-000000000001/obras/0b000000-0000-0000-0000-0000000000a1/0f100000-0000-0000-0000-0000000000a2.jpg',
   'lojas/10000000-0000-0000-0000-000000000001/obras/0b000000-0000-0000-0000-0000000000a1/0f100000-0000-0000-0000-0000000000a2_mini.jpg', now());
select teste.ok((select total_fotos = 2 and capa_foto_id = '0f100000-0000-0000-0000-0000000000a2' from public.obras), 'total e capa mantidos pelo banco');
update public.obras set total_fotos = 99, capa_foto_id = null, observacao = 'nova';
select teste.ok((select total_fotos = 2 and observacao = 'nova' from public.obras), 'app não altera total de fotos');
select teste.recusa($$update public.obras set loja_id = '20000000-0000-0000-0000-000000000002'$$, 'loja de um registro não muda');
select teste.recusa($$insert into public.fotos (id, obra_id, ambiente_id, caminho, caminho_mini) values ('0f100000-0000-0000-0000-0000000000a3', '0b000000-0000-0000-0000-0000000000a1', '0a000000-0000-0000-0000-0000000000a2', 'lojas/20000000-0000-0000-0000-000000000002/obras/x/y.jpg', 'x')$$, 'caminho da foto fora da pasta da loja');

-- salvar_ambientes: remove Sala movendo fotos e pendências para Cozinha, e troca nomes sem conflito
select teste.recusa($$select public.salvar_ambientes('0b000000-0000-0000-0000-0000000000a1', '[{"id": "0a000000-0000-0000-0000-0000000000a1", "nome": "Cozinha", "ordem": 0}]', '{}')$$, 'remover ambiente com fotos exige destino');
select public.salvar_ambientes('0b000000-0000-0000-0000-0000000000a1',
  '[{"id": "0a000000-0000-0000-0000-0000000000a1", "nome": "Sala", "ordem": 0}, {"id": "0a000000-0000-0000-0000-0000000000a4", "nome": "Cozinha", "ordem": 1}]',
  '{"0a000000-0000-0000-0000-0000000000a2": "0a000000-0000-0000-0000-0000000000a1"}');
select teste.ok((select count(*) from public.fotos where ambiente_id = '0a000000-0000-0000-0000-0000000000a1') = 2, 'fotos movidas para o destino');
select teste.ok((select count(*) from public.pendencias where ambiente_id = '0a000000-0000-0000-0000-0000000000a1') = 1, 'pendências movidas para o destino');
select teste.ok((select count(*) from public.exclusoes where registro_id = '0a000000-0000-0000-0000-0000000000a2') = 1, 'exclusão registrada para a sincronização');

delete from public.fotos where id = '0f100000-0000-0000-0000-0000000000a2';
select teste.ok((select total_fotos = 1 and capa_foto_id = '0f100000-0000-0000-0000-0000000000a1' from public.obras), 'capa volta para a foto anterior');
select teste.ok((select count(*) from public.arquivos_a_apagar) = 2, 'arquivos da foto excluída ficam para apagar');

select teste.recusa($$delete from public.clientes$$, 'cliente com obras não é excluído');
delete from public.montadores where id = '0d000000-0000-0000-0000-0000000000a1';
select teste.ok((select montador_id from public.visitas where id = '0e000000-0000-0000-0000-0000000000a2') is null, 'excluir montador deixa a visita sem montador');

select teste.ok((select count(*) from storage.objects) = 1, 'storage: vê só a pasta da própria loja');
select teste.recusa($$insert into storage.objects (bucket_id, name) values ('fotos', 'lojas/20000000-0000-0000-0000-000000000002/obras/y/3.jpg')$$, 'storage: não grava na pasta de outra loja');

update public.usuarios set nome = 'Ana', cor_avatar = 3 where id = 'a0000000-0000-0000-0000-00000000000a';
select teste.recusa($$update public.usuarios set ativo = true, papel = 'admin' where id = 'a0000000-0000-0000-0000-00000000000a'$$, 'usuário não muda o próprio papel');
select teste.ok(teste.linhas($$update public.lojas set cor = '#000000'$$) = 0, 'equipe não altera a loja');
select teste.ok((select count(*) from public.usuarios) = 2, 'vê só os usuários da própria loja');

-- ───── usuário da loja B não enxerga nem mexe em nada da loja A ─────
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-00000000000b', false);
select teste.ok((select count(*) from public.clientes) + (select count(*) from public.montadores) + (select count(*) from public.obras)
  + (select count(*) from public.ambientes) + (select count(*) from public.visitas) + (select count(*) from public.pendencias)
  + (select count(*) from public.fotos) + (select count(*) from public.exclusoes) + (select count(*) from public.arquivos_a_apagar) = 0,
  'loja B não lê nada da loja A');
select teste.ok((select count(*) from public.lojas) = 1 and (select count(*) from public.usuarios) = 1, 'loja B vê só a própria loja e o próprio usuário');
select teste.ok(teste.linhas($$update public.obras set observacao = 'invadido'$$) = 0, 'loja B não altera obras da loja A');
select teste.ok(teste.linhas($$delete from public.fotos$$) = 0, 'loja B não apaga fotos da loja A');
select teste.ok(teste.linhas($$update public.usuarios set nome = 'x' where id = 'a0000000-0000-0000-0000-00000000000a'$$) = 0, 'loja B não altera usuário da loja A');
select teste.recusa($$insert into public.clientes (id, loja_id, nome) values ('0c000000-0000-0000-0000-0000000000b9', '10000000-0000-0000-0000-000000000001', 'x')$$, 'loja B não cria na loja A');
select teste.recusa($$select public.criar_obra('{"id": "0b000000-0000-0000-0000-0000000000b1", "cliente_id": "0c000000-0000-0000-0000-0000000000a1", "ambientes": [{"id": "0a000000-0000-0000-0000-0000000000b1", "nome": "Sala", "ordem": 0}]}')$$, 'loja B não usa cliente da loja A');
select teste.recusa($$select public.registrar_visita_feita('0e000000-0000-0000-0000-0000000000a2', now(), '[]', null)$$, 'loja B não marca visita da loja A');
select teste.ok((select count(*) from storage.objects) = 1, 'storage: loja B vê só a própria pasta');
select teste.ok(teste.linhas($$delete from storage.objects where name like 'lojas/10000000%'$$) = 0, 'storage: loja B não apaga arquivos da loja A');

-- ───── loja desativada, usuário desativado e administrador não leem dados de loja ─────
select set_config('request.jwt.claim.sub', 'c0000000-0000-0000-0000-00000000000c', false);
select teste.recusa($$insert into public.clientes (id, nome) values ('0c000000-0000-0000-0000-0000000000c1', 'x')$$, 'loja desativada não grava');
select teste.ok((select ativa from public.lojas) = false, 'loja desativada aparece para o login avisar');
select set_config('request.jwt.claim.sub', 'e0000000-0000-0000-0000-00000000000e', false);
select teste.ok((select count(*) from public.obras) = 0, 'usuário desativado não lê nada');
select set_config('request.jwt.claim.sub', 'd0000000-0000-0000-0000-00000000000d', false);
select teste.ok((select count(*) from public.obras) + (select count(*) from public.clientes) + (select count(*) from public.fotos) = 0, 'administrador não abre obras, clientes nem fotos');
select teste.ok((select count(*) from public.lojas) = 3, 'administrador vê todas as lojas');
set role anon;
select teste.recusa($$select count(*) from public.lojas$$, 'sem login não lê nada');

-- ───── loja A exclui a obra: tudo some, exclusões registradas ─────
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
delete from public.obras;
select teste.ok((select count(*) from public.ambientes) + (select count(*) from public.visitas) + (select count(*) from public.pendencias) + (select count(*) from public.fotos) = 0, 'excluir obra apaga tudo dela');
select teste.ok((select count(*) from public.arquivos_a_apagar) = 4, 'arquivos da obra excluída ficam para apagar');
select teste.ok((select count(distinct tabela) from public.exclusoes) = 6, 'exclusões registradas de todas as tabelas');
reset role;

-- ───── responsável da loja ─────
reset role;
insert into auth.users values ('f0000000-0000-0000-0000-00000000000f');
insert into public.usuarios (id, loja_id, email, papel, ativo) values
  ('f0000000-0000-0000-0000-00000000000f', '10000000-0000-0000-0000-000000000001', 'r@a', 'responsavel', true);
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
select teste.ok(teste.linhas($$update public.usuarios set ativo = false where id = 'e0000000-0000-0000-0000-00000000000e'$$) = 0, 'equipe comum não ativa nem desativa ninguém');
select teste.recusa($$update public.usuarios set ativo = false where id = 'a0000000-0000-0000-0000-00000000000a'$$, 'equipe comum não desativa a si mesma');
select set_config('request.jwt.claim.sub', 'f0000000-0000-0000-0000-00000000000f', false);
select teste.ok(public.minha_loja() = '10000000-0000-0000-0000-000000000001', 'responsável usa a própria loja');
update public.usuarios set ativo = true where id = 'e0000000-0000-0000-0000-00000000000e';
select teste.ok((select ativo from public.usuarios where id = 'e0000000-0000-0000-0000-00000000000e'), 'responsável reativa a equipe da própria loja');
select teste.recusa($$update public.usuarios set ativo = false where id = 'f0000000-0000-0000-0000-00000000000f'$$, 'responsável não desativa a si mesmo');
select teste.recusa($$update public.usuarios set papel = 'responsavel' where id = 'a0000000-0000-0000-0000-00000000000a'$$, 'responsável não concede papel');
select teste.ok(teste.linhas($$update public.usuarios set ativo = false where id = 'b0000000-0000-0000-0000-00000000000b'$$) = 0, 'responsável não altera usuário de outra loja');
reset role;
delete from public.usuarios where id = 'f0000000-0000-0000-0000-00000000000f';
\echo 'Todos os testes do banco passaram.'
