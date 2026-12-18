-- Responsável da loja: libera o acesso da equipe (convite por e-mail) e ativa ou desativa usuários da própria loja.
-- O papel "responsavel" é definido só pelo dono do sistema (SQL Editor); o app nunca o concede.

alter table public.usuarios drop constraint if exists usuarios_papel_check;
alter table public.usuarios add constraint usuarios_papel_check check (papel in ('equipe', 'responsavel', 'admin'));

-- o responsável também usa o app como a equipe
create or replace function public.minha_loja() returns uuid
language sql stable security definer set search_path = '' as $$
  select u.loja_id from public.usuarios u join public.lojas l on l.id = u.loja_id
  where u.id = auth.uid() and u.ativo and l.ativa and u.papel in ('equipe', 'responsavel')
$$;

create or replace function public.sou_responsavel() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.usuarios u join public.lojas l on l.id = u.loja_id
    where u.id = auth.uid() and u.papel = 'responsavel' and u.ativo and l.ativa)
$$;

-- só o responsável altera "ativo", e só de gente da equipe da própria loja (nunca de si nem de outro responsável)
create or replace function public.guardar_usuario() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if; -- SQL Editor e Edge Function (chave de serviço)
  if new.ativo is distinct from old.ativo then
    if not (select public.sou_responsavel())
       or old.loja_id is distinct from (select public.minha_loja())
       or old.id = auth.uid()
       or old.papel <> 'equipe' then
      raise exception 'Só o responsável da loja ativa ou desativa a equipe.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists a_guardar on public.usuarios;
create trigger a_guardar before update on public.usuarios for each row execute function public.guardar_usuario();

drop policy if exists responsavel_ativar on public.usuarios;
create policy responsavel_ativar on public.usuarios for update to authenticated
  using ((select public.sou_responsavel()) and loja_id = (select public.minha_loja()))
  with check ((select public.sou_responsavel()) and loja_id = (select public.minha_loja()));
grant update (ativo) on table public.usuarios to authenticated;

revoke execute on function public.sou_responsavel() from public, anon;
grant execute on function public.sou_responsavel() to authenticated;
