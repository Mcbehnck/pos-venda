-- Pendências: tipo digitado, observação de resolução e fotos ligadas à pendência (abertura ou resolução).
alter table public.pendencias add column if not exists tipo_texto text not null default '';
alter table public.pendencias add column if not exists resolucao text not null default '';

alter table public.fotos add column if not exists pendencia_id uuid;
alter table public.fotos add column if not exists etapa_pendencia text;
alter table public.fotos drop constraint if exists fotos_etapa_pendencia_check;
alter table public.fotos add constraint fotos_etapa_pendencia_check
  check ((pendencia_id is null and etapa_pendencia is null) or (pendencia_id is not null and etapa_pendencia in ('abertura', 'resolucao')));
create index if not exists fotos_pendencia on public.fotos (pendencia_id) where pendencia_id is not null;
