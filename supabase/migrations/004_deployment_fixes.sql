-- Phase 5 deployment fixes: canonical relationship date and current Storage upload metadata.
-- Safe to run after 001-003. Keep this file idempotent for deployment recovery.
begin;

-- Refuse to silently turn an existing pre-relationship record into Day 0 or a negative day.
do $$
begin
  if exists (
    select 1
    from public.day_records
    where record_date < date '2026-05-25'
  ) then
    raise exception using
      errcode = '22008',
      message = 'record_before_relationship_start_date';
  end if;
end;
$$;

insert into public.app_settings (singleton, relationship_start_date, timezone, updated_at)
values (true, date '2026-05-25', 'Asia/Shanghai', now())
on conflict (singleton) do update
set relationship_start_date = excluded.relationship_start_date,
    timezone = excluded.timezone,
    updated_at = now();

-- Existing rows store their Day number, so keep them aligned with the canonical date.
update public.day_records
set relationship_day = (record_date - date '2026-05-25') + 1
where relationship_day is distinct from (record_date - date '2026-05-25') + 1;

-- During the Storage RLS preflight the current Storage API provides contentLength.
-- Persisted object metadata also contains size, so accept either representation.
create or replace function public.is_valid_love_media_object(
  object_name text,
  object_metadata jsonb
)
returns boolean
language sql
immutable
security invoker
set search_path = ''
as $$
  with normalized as (
    select
      coalesce(
        nullif(object_metadata ->> 'contentLength', ''),
        nullif(object_metadata ->> 'size', ''),
        ''
      ) as byte_length,
      lower(coalesce(object_metadata ->> 'mimetype', '')) as mime_type
  )
  select
    object_name ~ '^records/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|mp4|mov|webm)$'
    and normalized.byte_length ~ '^[0-9]+$'
    and normalized.byte_length::bigint between 1 and 209715200
    and (
      (object_name ~ '\.(jpg|jpeg)$' and normalized.mime_type = 'image/jpeg')
      or (object_name ~ '\.png$' and normalized.mime_type = 'image/png')
      or (object_name ~ '\.webp$' and normalized.mime_type = 'image/webp')
      or (object_name ~ '\.mp4$' and normalized.mime_type = 'video/mp4')
      or (object_name ~ '\.mov$' and normalized.mime_type = 'video/quicktime')
      or (object_name ~ '\.webm$' and normalized.mime_type = 'video/webm')
    )
  from normalized;
$$;

revoke all on function public.is_valid_love_media_object(text, jsonb) from public, anon;
grant execute on function public.is_valid_love_media_object(text, jsonb) to authenticated;

-- Reassert private-bucket limits in case Dashboard settings drifted before deployment.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'love-media',
  'love-media',
  false,
  209715200,
  array[
    'image/jpeg', 'image/png', 'image/webp',
    'video/mp4', 'video/quicktime', 'video/webm'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists love_media_select_allowed on storage.objects;
create policy love_media_select_allowed on storage.objects
for select to authenticated
using (
  bucket_id = 'love-media'
  and public.is_allowed_user()
);

drop policy if exists love_media_insert_allowed on storage.objects;
create policy love_media_insert_allowed on storage.objects
for insert to authenticated
with check (
  bucket_id = 'love-media'
  and owner_id = (select auth.uid()::text)
  and public.is_allowed_user()
  and public.is_valid_love_media_object(name, metadata)
);

drop policy if exists love_media_update_allowed on storage.objects;
create policy love_media_update_allowed on storage.objects
for update to authenticated
using (
  bucket_id = 'love-media'
  and owner_id = (select auth.uid()::text)
  and public.is_allowed_user()
)
with check (
  bucket_id = 'love-media'
  and owner_id = (select auth.uid()::text)
  and public.is_allowed_user()
  and public.is_valid_love_media_object(name, metadata)
);

drop policy if exists love_media_delete_allowed on storage.objects;
create policy love_media_delete_allowed on storage.objects
for delete to authenticated
using (
  bucket_id = 'love-media'
  and public.is_allowed_user()
);

commit;
