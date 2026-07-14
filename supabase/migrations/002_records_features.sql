-- Love Archive / Phase 2: atomic record + tag operations
begin;

create table if not exists public.app_settings (
  singleton boolean primary key default true check (singleton),
  relationship_start_date date not null,
  timezone text not null default 'Asia/Shanghai' check (timezone = 'Asia/Shanghai'),
  updated_at timestamptz not null default now()
);

insert into public.app_settings (singleton, relationship_start_date, timezone)
values (true, date '2026-05-24', 'Asia/Shanghai')
on conflict (singleton) do nothing;

alter table public.app_settings enable row level security;
drop policy if exists app_settings_select_allowed on public.app_settings;
create policy app_settings_select_allowed on public.app_settings
for select to authenticated using (public.is_allowed_user());
grant select on public.app_settings to authenticated;

create unique index if not exists tags_name_lower_unique_idx on public.tags (lower(name));

create or replace function public.relationship_day_for(p_record_date date)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_start_date date;
begin
  if not public.is_allowed_user() then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  select relationship_start_date into v_start_date
  from public.app_settings where singleton = true;
  if v_start_date is null then
    raise exception using errcode = 'P0001', message = 'missing_app_settings';
  end if;
  if p_record_date < v_start_date then
    raise exception using errcode = '22008', message = 'date_before_relationship';
  end if;
  return (p_record_date - v_start_date) + 1;
end;
$$;

create or replace function public.replace_record_tags(
  p_record_id uuid,
  p_tag_ids uuid[],
  p_new_tag_names text[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_name text;
begin
  if not public.is_allowed_user() then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  delete from public.record_tags where record_id = p_record_id;
  insert into public.record_tags (record_id, tag_id)
  select p_record_id, id
  from public.tags
  where id = any(coalesce(p_tag_ids, array[]::uuid[]))
  on conflict do nothing;

  foreach v_name in array coalesce(p_new_tag_names, array[]::text[]) loop
    v_name := btrim(v_name);
    if char_length(v_name) between 1 and 30 then
      insert into public.tags (name) values (v_name)
      on conflict do nothing;
      insert into public.record_tags (record_id, tag_id)
      select p_record_id, id from public.tags where lower(name) = lower(v_name)
      on conflict do nothing;
    else
      raise exception using errcode = '22023', message = 'invalid_tag_name';
    end if;
  end loop;
end;
$$;

create or replace function public.create_day_record_with_tags(
  p_record_date date,
  p_title text,
  p_content text,
  p_weather text,
  p_location text,
  p_tag_ids uuid[] default array[]::uuid[],
  p_new_tag_names text[] default array[]::text[]
)
returns public.day_records
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_record public.day_records;
begin
  if not public.is_allowed_user() then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  insert into public.day_records (
    record_date, relationship_day, title, content, weather, location, created_by
  ) values (
    p_record_date,
    public.relationship_day_for(p_record_date),
    left(coalesce(p_title, ''), 200),
    coalesce(p_content, ''),
    nullif(left(btrim(coalesce(p_weather, '')), 50), ''),
    nullif(left(btrim(coalesce(p_location, '')), 200), ''),
    auth.uid()
  ) returning * into v_record;
  perform public.replace_record_tags(v_record.id, p_tag_ids, p_new_tag_names);
  return v_record;
end;
$$;

create or replace function public.update_day_record_with_tags(
  p_record_id uuid,
  p_original_updated_at timestamptz,
  p_record_date date,
  p_title text,
  p_content text,
  p_weather text,
  p_location text,
  p_tag_ids uuid[] default array[]::uuid[],
  p_new_tag_names text[] default array[]::text[]
)
returns public.day_records
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_record public.day_records;
begin
  if not public.is_allowed_user() then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  update public.day_records set
    record_date = p_record_date,
    relationship_day = public.relationship_day_for(p_record_date),
    title = left(coalesce(p_title, ''), 200),
    content = coalesce(p_content, ''),
    weather = nullif(left(btrim(coalesce(p_weather, '')), 50), ''),
    location = nullif(left(btrim(coalesce(p_location, '')), 200), '')
  where id = p_record_id and updated_at = p_original_updated_at
  returning * into v_record;
  if v_record.id is null then
    if exists (select 1 from public.day_records where id = p_record_id) then
      raise exception using errcode = '40001', message = 'record_conflict';
    end if;
    raise exception using errcode = 'P0002', message = 'record_not_found';
  end if;
  perform public.replace_record_tags(v_record.id, p_tag_ids, p_new_tag_names);
  return v_record;
end;
$$;

revoke all on function public.relationship_day_for(date) from public, anon;
revoke all on function public.replace_record_tags(uuid, uuid[], text[]) from public, anon;
revoke all on function public.create_day_record_with_tags(date, text, text, text, text, uuid[], text[]) from public, anon;
revoke all on function public.update_day_record_with_tags(uuid, timestamptz, date, text, text, text, text, uuid[], text[]) from public, anon;
grant execute on function public.relationship_day_for(date) to authenticated;
grant execute on function public.replace_record_tags(uuid, uuid[], text[]) to authenticated;
grant execute on function public.create_day_record_with_tags(date, text, text, text, text, uuid[], text[]) to authenticated;
grant execute on function public.update_day_record_with_tags(uuid, timestamptz, date, text, text, text, text, uuid[], text[]) to authenticated;

commit;
