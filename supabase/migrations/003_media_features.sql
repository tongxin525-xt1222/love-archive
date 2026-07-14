-- Phase 3: secure media metadata RPCs. Storage policies remain unchanged.
begin;

create or replace function public.create_media_item(
  p_record_id uuid, p_media_type text, p_storage_path text, p_file_name text,
  p_mime_type text, p_file_size bigint, p_width integer, p_height integer,
  p_duration numeric, p_sort_order integer
) returns public.media_items
language plpgsql security invoker set search_path = '' as $$
declare v_item public.media_items;
begin
  if not public.is_allowed_user() then raise exception using errcode='42501', message='not_allowed'; end if;
  if not exists(select 1 from public.day_records where id=p_record_id) then raise exception using errcode='P0002', message='record_not_found'; end if;
  if p_storage_path !~ ('^records/' || p_record_id::text || '/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|mp4|mov|webm)$') then
    raise exception using errcode='22023', message='invalid_storage_path';
  end if;
  insert into public.media_items(record_id, media_type, storage_path, file_name, mime_type, file_size, width, height, duration, sort_order, uploaded_by)
  values(p_record_id, p_media_type, p_storage_path, left(p_file_name,500), p_mime_type, p_file_size, p_width, p_height, p_duration, greatest(p_sort_order,0), auth.uid())
  returning * into v_item;
  return v_item;
end; $$;

create or replace function public.reorder_media_items(p_record_id uuid, p_media_ids uuid[])
returns setof public.media_items
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_allowed_user() then raise exception using errcode='42501', message='not_allowed'; end if;
  if cardinality(p_media_ids) <> (select count(*) from public.media_items where record_id=p_record_id)
    or exists(select 1 from unnest(p_media_ids) id where not exists(select 1 from public.media_items m where m.id=id and m.record_id=p_record_id)) then
    raise exception using errcode='40001', message='media_order_conflict';
  end if;
  update public.media_items m set sort_order = ordered.position - 1
  from unnest(p_media_ids) with ordinality ordered(id, position)
  where m.id=ordered.id and m.record_id=p_record_id;
  return query select * from public.media_items where record_id=p_record_id order by sort_order;
end; $$;

revoke all on function public.create_media_item(uuid,text,text,text,text,bigint,integer,integer,numeric,integer) from public, anon;
revoke all on function public.reorder_media_items(uuid,uuid[]) from public, anon;
grant execute on function public.create_media_item(uuid,text,text,text,text,bigint,integer,integer,numeric,integer) to authenticated;
grant execute on function public.reorder_media_items(uuid,uuid[]) to authenticated;
commit;
