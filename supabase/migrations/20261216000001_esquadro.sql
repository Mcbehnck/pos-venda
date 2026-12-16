-- Esquadro: banco, isolamento por loja (RLS), gatilhos, gravações atômicas e Storage.
-- Rodar uma vez no SQL Editor do Supabase. Pode ser rodado de novo sem duplicar nada só nas funções;
-- as tabelas usam "if not exists".

-- ───────────────────────── utilidades ─────────────────────────

-- nome normalizado (sem acento, minúsculas, espaços simples), igual a src/dominio/texto.ts
create or replace function public.chave_nome(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select btrim(regexp_replace(lower(translate(coalesce(t, ''),
    'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ',
    'aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn')), '\s+', ' ', 'g'))
$$;

-- ───────────────────────── tabelas ─────────────────────────

create table if not exists public.lojas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (btrim(nome) <> ''),
  logo_clara text,
  logo_escura text,
  icone text,
  cor text not null check (cor ~ '^#[0-9A-Fa-f]{6}$'),
  ativa boolean not null default true,
  criada_em timestamptz not null default now(),
  atualizado_em timestamptz not null default clock_timestamp()
);

create table if not exists public.usuarios (
  id uuid primary key references auth.users (id) on delete cascade,
  loja_id uuid references public.lojas (id),
  nome text not null default '',
  email text not null,
  ativo boolean not null default true,
  cor_avatar integer not null default 0,
  papel text not null default 'equipe' check (papel in ('equipe', 'admin')),
  atualizado_em timestamptz not null default clock_timestamp(),
  check (papel = 'admin' or loja_id is not null)
);

create table if not exists public.clientes (
  id uuid primary key,
  loja_id uuid not null references public.lojas (id),
  nome text not null check (btrim(nome) <> ''),
  cpf text not null default '', telefone text not null default '', email text not null default '',
  cep text not null default '', rua text not null default '', numero text not null default '',
  complemento text not null default '', bairro text not null default '', cidade text not null default '',
  atualizado_em timestamptz not null default clock_timestamp(),
  unique (id, loja_id)
);

create table if not exists public.montadores (
  id uuid primary key,
  loja_id uuid not null references public.lojas (id),
  nome text not null check (btrim(nome) <> ''),
  cpf text not null default '', telefone text not null default '', email text not null default '',
  cep text not null default '', rua text not null default '', numero text not null default '',
  complemento text not null default '', bairro text not null default '', cidade text not null default '',
  atualizado_em timestamptz not null default clock_timestamp(),
  unique (id, loja_id)
);

create table if not exists public.obras (
  id uuid primary key,
  loja_id uuid not null references public.lojas (id),
  cliente_id uuid not null,
  data_contrato date,
  data_montagem date,
  observacao text not null default '',
  criada_em timestamptz not null default now(),
  cep text not null default '', rua text not null default '', numero text not null default '',
  complemento text not null default '', bairro text not null default '', cidade text not null default '',
  total_fotos integer not null default 0,
  capa_foto_id uuid,
  atualizado_em timestamptz not null default clock_timestamp(),
  unique (id, loja_id),
  -- cliente com obras não pode ser excluído
  foreign key (cliente_id, loja_id) references public.clientes (id, loja_id)
);

create table if not exists public.ambientes (
  id uuid primary key,
  loja_id uuid not null references public.lojas (id),
  obra_id uuid not null,
  nome text not null check (btrim(nome) <> ''),
  ordem integer not null default 0,
  montador_id uuid,
  data_implantacao date,
  nome_automatico boolean not null default false,
  nome_chave text generated always as (public.chave_nome(nome)) stored,
  atualizado_em timestamptz not null default clock_timestamp(),
  unique (id, loja_id),
  foreign key (obra_id, loja_id) references public.obras (id, loja_id) on delete cascade,
  foreign key (montador_id, loja_id) references public.montadores (id, loja_id) on delete set null (montador_id),
  -- nome único na obra, sem acento e maiúsculas (verificado no fim da gravação, para permitir trocas)
  constraint ambientes_nome_unico unique (obra_id, nome_chave) deferrable initially deferred
);

create table if not exists public.visitas (
  id uuid primary key,
  loja_id uuid not null references public.lojas (id),
  obra_id uuid not null,
  tipo text not null check (tipo in ('vistoria_pre', 'entrega_ambientes', 'montagem', 'vistoria_pos', 'entrega_tecnica', 'revisao')),
  data date not null,
  hora time not null check (hora between '07:00' and '19:00' and date_part('minute', hora) in (0, 30) and date_part('second', hora) = 0),
  montador_id uuid,
  observacao text not null default '',
  feita boolean not null default false,
  feita_em timestamptz,
  atualizado_em timestamptz not null default clock_timestamp(),
  unique (id, loja_id),
  foreign key (obra_id, loja_id) references public.obras (id, loja_id) on delete cascade,
  foreign key (montador_id, loja_id) references public.montadores (id, loja_id) on delete set null (montador_id),
  -- só a montagem leva montador
  check (montador_id is null or tipo = 'montagem')
);
-- conflito de agenda bloqueado também no servidor
create unique index if not exists visitas_montador_horario on public.visitas (montador_id, data, hora) where montador_id is not null;

create table if not exists public.pendencias (
  id uuid primary key,
  loja_id uuid not null references public.lojas (id),
  obra_id uuid not null,
  ambiente_id uuid not null,
  visita_id uuid,
  tipo text not null check (tipo ~ '^(cliente|montagem)\.'),
  descricao text not null default '',
  aberta_em timestamptz not null default now(),
  resolvida_em timestamptz,
  atualizado_em timestamptz not null default clock_timestamp(),
  foreign key (obra_id, loja_id) references public.obras (id, loja_id) on delete cascade,
  foreign key (ambiente_id, loja_id) references public.ambientes (id, loja_id),
  foreign key (visita_id, loja_id) references public.visitas (id, loja_id) on delete set null (visita_id)
);

create table if not exists public.fotos (
  id uuid primary key,
  loja_id uuid not null references public.lojas (id),
  obra_id uuid not null,
  ambiente_id uuid not null,
  legenda text not null default '',
  autor_id uuid,
  autor_nome text not null default '',
  tirada_em timestamptz,
  caminho text not null,
  caminho_mini text not null,
  criada_em timestamptz not null default now(),
  atualizado_em timestamptz not null default clock_timestamp(),
  foreign key (obra_id, loja_id) references public.obras (id, loja_id) on delete cascade,
  foreign key (ambiente_id, loja_id) references public.ambientes (id, loja_id),
  check (caminho = 'lojas/' || loja_id || '/obras/' || obra_id || '/' || id || '.jpg'),
  check (caminho_mini = 'lojas/' || loja_id || '/obras/' || obra_id || '/' || id || '_mini.jpg')
);

-- colunas técnicas aprovadas: o que foi excluído (para a sincronização) e arquivos a apagar do Storage
create table if not exists public.exclusoes (
  seq bigint generated always as identity primary key,
  tabela text not null,
  registro_id uuid not null,
  loja_id uuid not null,
  excluido_em timestamptz not null default clock_timestamp()
);
create table if not exists public.arquivos_a_apagar (
  caminho text primary key,
  loja_id uuid not null,
  criado_em timestamptz not null default now()
);

create index if not exists clientes_loja on public.clientes (loja_id, atualizado_em);
create index if not exists montadores_loja on public.montadores (loja_id, atualizado_em);
create index if not exists obras_loja on public.obras (loja_id, atualizado_em);
create index if not exists obras_cliente on public.obras (cliente_id);
create index if not exists ambientes_loja on public.ambientes (loja_id, atualizado_em);
create index if not exists ambientes_obra on public.ambientes (obra_id);
create index if not exists ambientes_montador on public.ambientes (montador_id);
create index if not exists visitas_loja on public.visitas (loja_id, atualizado_em);
create index if not exists visitas_loja_data on public.visitas (loja_id, data);
create index if not exists visitas_obra on public.visitas (obra_id);
create index if not exists pendencias_loja on public.pendencias (loja_id, atualizado_em);
create index if not exists pendencias_obra on public.pendencias (obra_id);
create index if not exists pendencias_ambiente on public.pendencias (ambiente_id);
create index if not exists pendencias_visita on public.pendencias (visita_id);
create index if not exists fotos_loja on public.fotos (loja_id, atualizado_em);
create index if not exists fotos_loja_criada on public.fotos (loja_id, criada_em);
create index if not exists fotos_obra on public.fotos (obra_id);
create index if not exists fotos_ambiente on public.fotos (ambiente_id);
create index if not exists exclusoes_loja on public.exclusoes (loja_id, excluido_em);
create index if not exists usuarios_loja on public.usuarios (loja_id);

-- ───────────────────────── quem é o usuário ─────────────────────────

-- loja do usuário logado, só se usuário e loja estiverem ativos; senão nulo e nenhuma política libera nada
create or replace function public.minha_loja() returns uuid
language sql stable security definer set search_path = '' as $$
  select u.loja_id from public.usuarios u join public.lojas l on l.id = u.loja_id
  where u.id = auth.uid() and u.ativo and l.ativa and u.papel = 'equipe'
$$;

-- loja do usuário, ativa ou não (para mostrar "loja desativada" no login)
create or replace function public.loja_do_usuario() returns uuid
language sql stable security definer set search_path = '' as $$
  select loja_id from public.usuarios where id = auth.uid()
$$;

create or replace function public.sou_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios where id = auth.uid() and papel = 'admin' and ativo)
$$;

-- ───────────────────────── gatilhos ─────────────────────────

-- antes de gravar: loja vem do usuário, loja nunca muda, carimbo de alteração
create or replace function public.antes_de_gravar() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.loja_id is null then new.loja_id := public.minha_loja(); end if;
  elsif new.loja_id is distinct from old.loja_id then
    raise exception 'A loja de um registro não pode mudar.' using errcode = '42501';
  end if;
  new.atualizado_em := clock_timestamp();
  return new;
end $$;

-- campos mantidos pelo banco: criada_em não muda; total_fotos e capa só pelo gatilho de fotos
create or replace function public.obras_campos_do_banco() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.total_fotos := 0;
    new.capa_foto_id := null;
    new.criada_em := coalesce(new.criada_em, now());
  else
    new.criada_em := old.criada_em;
    if pg_trigger_depth() = 1 then
      new.total_fotos := old.total_fotos;
      new.capa_foto_id := old.capa_foto_id;
    end if;
  end if;
  return new;
end $$;

create or replace function public.criada_em_fixa() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then new.criada_em := coalesce(new.criada_em, now());
  else new.criada_em := old.criada_em; end if;
  return new;
end $$;

create or replace function public.registrar_exclusao() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.exclusoes (tabela, registro_id, loja_id) values (tg_table_name, old.id, old.loja_id);
  return old;
end $$;

-- fotos: total e capa da obra (a mais recente) e arquivos a apagar
create or replace function public.fotos_depois() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  alvo uuid;
begin
  if tg_op = 'DELETE' then
    insert into public.arquivos_a_apagar (caminho, loja_id)
      values (old.caminho, old.loja_id), (old.caminho_mini, old.loja_id) on conflict do nothing;
  end if;
  foreach alvo in array array_remove(array[
    case when tg_op <> 'INSERT' then old.obra_id end,
    case when tg_op <> 'DELETE' and (tg_op = 'INSERT' or new.obra_id is distinct from old.obra_id) then new.obra_id end
  ], null) loop
    update public.obras o set
      total_fotos = (select count(*) from public.fotos f where f.obra_id = alvo),
      capa_foto_id = (select f.id from public.fotos f where f.obra_id = alvo order by f.criada_em desc, f.id desc limit 1)
    where o.id = alvo;
  end loop;
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['clientes', 'montadores', 'obras', 'ambientes', 'visitas', 'pendencias', 'fotos'] loop
    execute format('drop trigger if exists a_antes_de_gravar on public.%I', t);
    execute format('create trigger a_antes_de_gravar before insert or update on public.%I for each row execute function public.antes_de_gravar()', t);
    execute format('drop trigger if exists z_registrar_exclusao on public.%I', t);
    execute format('create trigger z_registrar_exclusao after delete on public.%I for each row execute function public.registrar_exclusao()', t);
  end loop;
end $$;

drop trigger if exists b_campos_do_banco on public.obras;
create trigger b_campos_do_banco before insert or update on public.obras for each row execute function public.obras_campos_do_banco();
drop trigger if exists b_criada_em on public.fotos;
create trigger b_criada_em before insert or update on public.fotos for each row execute function public.criada_em_fixa();
drop trigger if exists b_criada_em on public.lojas;
create trigger b_criada_em before insert or update on public.lojas for each row execute function public.criada_em_fixa();
drop trigger if exists c_fotos_depois on public.fotos;
create trigger c_fotos_depois after insert or update of obra_id, criada_em or delete on public.fotos for each row execute function public.fotos_depois();

create or replace function public.carimbo() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := clock_timestamp();
  return new;
end $$;
drop trigger if exists a_carimbo on public.lojas;
create trigger a_carimbo before insert or update on public.lojas for each row execute function public.carimbo();
drop trigger if exists a_carimbo on public.usuarios;
create trigger a_carimbo before insert or update on public.usuarios for each row execute function public.carimbo();

-- ───────────────────────── isolamento por loja (RLS) ─────────────────────────

alter table public.lojas enable row level security;
alter table public.usuarios enable row level security;
alter table public.clientes enable row level security;
alter table public.montadores enable row level security;
alter table public.obras enable row level security;
alter table public.ambientes enable row level security;
alter table public.visitas enable row level security;
alter table public.pendencias enable row level security;
alter table public.fotos enable row level security;
alter table public.exclusoes enable row level security;
alter table public.arquivos_a_apagar enable row level security;

do $$
declare t text;
begin
  foreach t in array array['clientes', 'montadores', 'obras', 'ambientes', 'visitas', 'pendencias', 'fotos'] loop
    execute format('drop policy if exists da_loja on public.%I', t);
    execute format('create policy da_loja on public.%I for all to authenticated using (loja_id = (select public.minha_loja())) with check (loja_id = (select public.minha_loja()))', t);
  end loop;
end $$;

drop policy if exists da_loja on public.exclusoes;
create policy da_loja on public.exclusoes for select to authenticated using (loja_id = (select public.minha_loja()));
drop policy if exists da_loja on public.arquivos_a_apagar;
create policy da_loja on public.arquivos_a_apagar for all to authenticated
  using (loja_id = (select public.minha_loja())) with check (loja_id = (select public.minha_loja()));

-- lojas: a equipe lê a própria; o administrador lê e grava todas (painel do administrador)
drop policy if exists ler on public.lojas;
create policy ler on public.lojas for select to authenticated using (id = (select public.loja_do_usuario()) or (select public.sou_admin()));
drop policy if exists admin_criar on public.lojas;
create policy admin_criar on public.lojas for insert to authenticated with check ((select public.sou_admin()));
drop policy if exists admin_alterar on public.lojas;
create policy admin_alterar on public.lojas for update to authenticated using ((select public.sou_admin())) with check ((select public.sou_admin()));

-- usuarios: cada um lê o próprio perfil e os da sua loja; altera só nome e cor do avatar do próprio
drop policy if exists ler on public.usuarios;
create policy ler on public.usuarios for select to authenticated
  using (id = (select auth.uid()) or loja_id = (select public.minha_loja()) or (select public.sou_admin()));
drop policy if exists alterar_o_proprio on public.usuarios;
create policy alterar_o_proprio on public.usuarios for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

revoke all on table public.lojas, public.usuarios, public.clientes, public.montadores, public.obras, public.ambientes,
  public.visitas, public.pendencias, public.fotos, public.exclusoes, public.arquivos_a_apagar from anon, authenticated;
grant select, insert, update, delete on table public.clientes, public.montadores, public.obras, public.ambientes,
  public.visitas, public.pendencias, public.fotos to authenticated;
grant select on table public.exclusoes to authenticated;
grant select, delete on table public.arquivos_a_apagar to authenticated;
grant select, insert, update on table public.lojas to authenticated;
grant select on table public.usuarios to authenticated;
grant update (nome, cor_avatar) on table public.usuarios to authenticated;

revoke execute on function public.chave_nome(text), public.minha_loja(), public.loja_do_usuario(), public.sou_admin() from public, anon;
grant execute on function public.chave_nome(text), public.minha_loja(), public.loja_do_usuario(), public.sou_admin() to authenticated;
revoke execute on function public.antes_de_gravar(), public.obras_campos_do_banco(), public.criada_em_fixa(),
  public.registrar_exclusao(), public.fotos_depois(), public.carimbo() from public, anon, authenticated;

-- ───────────────────────── gravações atômicas (RPC) ─────────────────────────
-- Rodam com as permissões de quem chama (RLS vale). Ids vêm do aparelho: repetir a chamada não duplica nada.

create or replace function public.exigir_loja() returns uuid
language plpgsql stable set search_path = '' as $$
declare l uuid := public.minha_loja();
begin
  if l is null then raise exception 'Sem acesso a esta loja.' using errcode = '42501'; end if;
  return l;
end $$;

create or replace function public.inserir_visita(v jsonb, obra uuid, loja uuid) returns void
language sql set search_path = '' as $$
  insert into public.visitas (id, loja_id, obra_id, tipo, data, hora, montador_id, observacao, feita, feita_em)
  select x.id, loja, obra, x.tipo, x.data, x.hora, case when x.tipo = 'montagem' then x.montador_id end,
         coalesce(x.observacao, ''), false, null
  from jsonb_to_record(v) as x(id uuid, tipo text, data date, hora time, montador_id uuid, observacao text)
  on conflict (id) do nothing
$$;

-- cliente novo ou existente, obra, ambientes e primeira visita
create or replace function public.criar_obra(dados jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  loja uuid := public.exigir_loja();
  obra uuid := (dados->>'id')::uuid;
  cliente uuid;
begin
  if exists (select 1 from public.obras where id = obra) then return; end if;
  if jsonb_array_length(coalesce(dados->'ambientes', '[]')) = 0 then
    raise exception 'A obra precisa de pelo menos 1 ambiente.' using errcode = '23514';
  end if;
  if dados ? 'cliente_novo' then
    insert into public.clientes (id, loja_id, nome, cpf, telefone, email, cep, rua, numero, complemento, bairro, cidade)
    select x.id, loja, x.nome, coalesce(x.cpf, ''), coalesce(x.telefone, ''), coalesce(x.email, ''), coalesce(x.cep, ''),
           coalesce(x.rua, ''), coalesce(x.numero, ''), coalesce(x.complemento, ''), coalesce(x.bairro, ''), coalesce(x.cidade, '')
    from jsonb_to_record(dados->'cliente_novo') as x(id uuid, nome text, cpf text, telefone text, email text, cep text,
      rua text, numero text, complemento text, bairro text, cidade text)
    on conflict (id) do nothing;
    cliente := (dados->'cliente_novo'->>'id')::uuid;
  else
    cliente := (dados->>'cliente_id')::uuid;
  end if;
  insert into public.obras (id, loja_id, cliente_id, data_contrato, data_montagem, observacao, criada_em,
    cep, rua, numero, complemento, bairro, cidade)
  select obra, loja, cliente, x.data_contrato, x.data_montagem, coalesce(x.observacao, ''), coalesce(x.criada_em, now()),
         coalesce(x.cep, ''), coalesce(x.rua, ''), coalesce(x.numero, ''), coalesce(x.complemento, ''), coalesce(x.bairro, ''), coalesce(x.cidade, '')
  from jsonb_to_record(dados) as x(data_contrato date, data_montagem date, observacao text, criada_em timestamptz,
    cep text, rua text, numero text, complemento text, bairro text, cidade text);
  insert into public.ambientes (id, loja_id, obra_id, nome, ordem, montador_id, data_implantacao, nome_automatico)
  select x.id, loja, obra, x.nome, x.ordem, x.montador_id, x.data_implantacao, coalesce(x.nome_automatico, false)
  from jsonb_to_recordset(dados->'ambientes') as x(id uuid, nome text, ordem integer, montador_id uuid, data_implantacao date, nome_automatico boolean);
  if jsonb_typeof(dados->'primeira_visita') = 'object' then
    perform public.inserir_visita(dados->'primeira_visita', obra, loja);
  end if;
end $$;

-- adiciona, renomeia, reordena e remove ambientes, movendo fotos e pendências para o destino escolhido
create or replace function public.salvar_ambientes(obra uuid, lista jsonb, destino jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  loja uuid := public.exigir_loja();
  removido record;
  para uuid;
begin
  if jsonb_array_length(coalesce(lista, '[]')) = 0 then
    raise exception 'A obra precisa de pelo menos 1 ambiente.' using errcode = '23514';
  end if;
  if not exists (select 1 from public.obras where id = obra) then
    raise exception 'Esta obra não existe mais.' using errcode = 'P0002';
  end if;
  insert into public.ambientes (id, loja_id, obra_id, nome, ordem, montador_id, data_implantacao, nome_automatico)
  select x.id, loja, obra, x.nome, x.ordem, x.montador_id, x.data_implantacao, coalesce(x.nome_automatico, false)
  from jsonb_to_recordset(lista) as x(id uuid, nome text, ordem integer, montador_id uuid, data_implantacao date, nome_automatico boolean)
  on conflict (id) do update set nome = excluded.nome, ordem = excluded.ordem, montador_id = excluded.montador_id,
    data_implantacao = excluded.data_implantacao, nome_automatico = excluded.nome_automatico
  where public.ambientes.obra_id = obra;
  for removido in
    select a.id from public.ambientes a
    where a.obra_id = obra and a.id not in (select (e->>'id')::uuid from jsonb_array_elements(lista) e)
  loop
    para := (destino->>(removido.id::text))::uuid;
    if para is not null then
      update public.fotos set ambiente_id = para where ambiente_id = removido.id;
      update public.pendencias set ambiente_id = para where ambiente_id = removido.id;
    end if;
    -- com fotos ou pendências e sem destino, a chave estrangeira recusa a exclusão
    delete from public.ambientes where id = removido.id;
  end loop;
end $$;

-- marca a visita como feita, cria as pendências e agenda a próxima
create or replace function public.registrar_visita_feita(visita uuid, feita_em timestamptz, problemas jsonb, proxima jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  loja uuid := public.exigir_loja();
  v public.visitas;
  quando timestamptz := least(coalesce(feita_em, now()), now());
begin
  select * into v from public.visitas where id = visita;
  if not found then raise exception 'Esta visita não existe mais.' using errcode = 'P0002'; end if;
  if v.feita then return; end if;
  update public.visitas set feita = true, feita_em = quando where id = visita;
  insert into public.pendencias (id, loja_id, obra_id, ambiente_id, visita_id, tipo, descricao, aberta_em)
  select x.id, loja, v.obra_id, x.ambiente_id, visita, x.tipo, coalesce(x.descricao, ''), quando
  from jsonb_to_recordset(coalesce(problemas, '[]')) as x(id uuid, ambiente_id uuid, tipo text, descricao text)
  on conflict (id) do nothing;
  if jsonb_typeof(proxima) = 'object' then
    perform public.inserir_visita(proxima, v.obra_id, loja);
  end if;
end $$;

revoke execute on function public.exigir_loja(), public.inserir_visita(jsonb, uuid, uuid), public.criar_obra(jsonb),
  public.salvar_ambientes(uuid, jsonb, jsonb), public.registrar_visita_feita(uuid, timestamptz, jsonb, jsonb) from public, anon;
grant execute on function public.exigir_loja(), public.inserir_visita(jsonb, uuid, uuid), public.criar_obra(jsonb),
  public.salvar_ambientes(uuid, jsonb, jsonb), public.registrar_visita_feita(uuid, timestamptz, jsonb, jsonb) to authenticated;

-- ───────────────────────── Storage ─────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 2097152, array['image/jpeg']),
       ('marcas', 'marcas', false, 1048576, array['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- fotos: lojas/{loja_id}/obras/{obra_id}/{foto_id}.jpg — só a própria loja
drop policy if exists esquadro_fotos_ler on storage.objects;
create policy esquadro_fotos_ler on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'lojas' and (storage.foldername(name))[2] = (select public.minha_loja())::text);
drop policy if exists esquadro_fotos_criar on storage.objects;
create policy esquadro_fotos_criar on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'lojas' and (storage.foldername(name))[2] = (select public.minha_loja())::text);
drop policy if exists esquadro_fotos_alterar on storage.objects;
create policy esquadro_fotos_alterar on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'lojas' and (storage.foldername(name))[2] = (select public.minha_loja())::text)
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'lojas' and (storage.foldername(name))[2] = (select public.minha_loja())::text);
drop policy if exists esquadro_fotos_apagar on storage.objects;
create policy esquadro_fotos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'lojas' and (storage.foldername(name))[2] = (select public.minha_loja())::text);

-- marcas: {loja_id}/arquivo — a própria loja lê; só o administrador grava
drop policy if exists esquadro_marcas_ler on storage.objects;
create policy esquadro_marcas_ler on storage.objects for select to authenticated
  using (bucket_id = 'marcas' and ((storage.foldername(name))[1] = (select public.loja_do_usuario())::text or (select public.sou_admin())));
drop policy if exists esquadro_marcas_gravar on storage.objects;
create policy esquadro_marcas_gravar on storage.objects for all to authenticated
  using (bucket_id = 'marcas' and (select public.sou_admin())) with check (bucket_id = 'marcas' and (select public.sou_admin()));

-- ───────────────────────── Realtime ─────────────────────────
-- avisa o app das mudanças feitas por outras pessoas da mesma loja (a RLS decide quem recebe)
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['clientes', 'montadores', 'obras', 'ambientes', 'visitas', 'pendencias', 'fotos', 'exclusoes'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;
