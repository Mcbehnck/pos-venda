-- Pendências: tipo digitado, observação de resolução e fotos ligadas à pendência (abertura ou resolução).
alter table public.pendencias add column if not exists tipo_texto text not null default '';
alter table public.pendencias add column if not exists resolucao text not null default '';

alter table public.fotos add column if not exists pendencia_id uuid;
alter table public.fotos add column if not exists etapa_pendencia text;
alter table public.fotos drop constraint if exists fotos_etapa_pendencia_check;
alter table public.fotos add constraint fotos_etapa_pendencia_check
  check ((pendencia_id is null and etapa_pendencia is null) or (pendencia_id is not null and etapa_pendencia in ('abertura', 'resolucao')));
create index if not exists fotos_pendencia on public.fotos (pendencia_id) where pendencia_id is not null;

-- Visita feita: os problemas registrados também levam o tipo digitado.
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
  insert into public.pendencias (id, loja_id, obra_id, ambiente_id, visita_id, tipo, tipo_texto, descricao, aberta_em)
  select x.id, loja, v.obra_id, x.ambiente_id, visita, x.tipo, coalesce(x.tipo_texto, ''), coalesce(x.descricao, ''), quando
  from jsonb_to_recordset(coalesce(problemas, '[]')) as x(id uuid, ambiente_id uuid, tipo text, tipo_texto text, descricao text)
  on conflict (id) do nothing;
  if jsonb_typeof(proxima) = 'object' then
    perform public.inserir_visita(proxima, v.obra_id, loja);
  end if;
end $$;
