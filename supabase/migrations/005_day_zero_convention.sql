-- Love Archive: 2026-05-25 is Day 0, so 2026-07-16 is Day 52.
-- Safe to run after 001-003, whether or not 004 has already run.
-- This migration does not alter RLS or Storage policies.
begin;

insert into public.app_settings (singleton, relationship_start_date, timezone, updated_at)
values (true, date '2026-05-25', 'Asia/Shanghai', now())
on conflict (singleton) do update
set relationship_start_date = excluded.relationship_start_date,
    timezone = excluded.timezone,
    updated_at = now();

do $$
begin
  if exists (
    select 1
    from public.day_records records
    join public.app_settings settings on settings.singleton = true
    where records.record_date < settings.relationship_start_date
  ) then
    raise exception using
      errcode = '22008',
      message = 'record_before_relationship_start_date';
  end if;
end;
$$;

alter table public.day_records
  drop constraint if exists day_records_relationship_day_check;

alter table public.day_records
  add constraint day_records_relationship_day_check
  check (relationship_day >= 0);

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
  from public.app_settings
  where singleton = true;

  if v_start_date is null then
    raise exception using errcode = 'P0001', message = 'missing_app_settings';
  end if;

  if p_record_date < v_start_date then
    raise exception using errcode = '22008', message = 'date_before_relationship';
  end if;

  return p_record_date - v_start_date;
end;
$$;

update public.day_records records
set relationship_day = records.record_date - settings.relationship_start_date
from public.app_settings settings
where settings.singleton = true
  and records.relationship_day is distinct from records.record_date - settings.relationship_start_date;

revoke all on function public.relationship_day_for(date) from public, anon;
grant execute on function public.relationship_day_for(date) to authenticated;

commit;
