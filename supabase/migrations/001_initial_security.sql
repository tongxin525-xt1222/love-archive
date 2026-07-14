-- Love Archive / Phase 1
-- 在 Supabase SQL Editor 中以项目管理员身份完整执行本文件。
-- 本文件会创建业务表、白名单函数、RLS、私有 Bucket 与 Storage RLS。

begin;

create extension if not exists pgcrypto;

-- 仅由项目管理员通过 SQL Editor 维护。前端没有写入策略。
create table if not exists public.allowed_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner', 'partner')),
  created_at timestamptz not null default now(),
  constraint allowed_users_email_unique unique (email),
  constraint allowed_users_email_lowercase check (email = lower(email))
);

create table if not exists public.day_records (
  id uuid primary key default gen_random_uuid(),
  record_date date not null unique,
  relationship_day integer not null check (relationship_day > 0),
  title text not null default '' check (char_length(title) <= 200),
  content text not null default '',
  weather text check (weather is null or char_length(weather) <= 50),
  location text check (location is null or char_length(location) <= 200),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.media_items (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.day_records(id) on delete cascade,
  media_type text not null check (media_type in ('image', 'video')),
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 500),
  mime_type text not null check (
    mime_type in (
      'image/jpeg', 'image/png', 'image/webp',
      'video/mp4', 'video/quicktime', 'video/webm'
    )
  ),
  file_size bigint not null check (file_size > 0 and file_size <= 209715200),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  duration numeric check (duration is null or duration >= 0),
  sort_order integer not null default 0 check (sort_order >= 0),
  uploaded_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  constraint media_items_storage_path_format check (
    storage_path ~ '^records/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|mp4|mov|webm)$'
  )
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 30),
  created_at timestamptz not null default now()
);

create table if not exists public.record_tags (
  record_id uuid not null references public.day_records(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (record_id, tag_id)
);

create index if not exists day_records_record_date_idx on public.day_records (record_date desc);
create index if not exists day_records_relationship_day_idx on public.day_records (relationship_day);
create index if not exists media_items_record_sort_idx on public.media_items (record_id, sort_order, created_at);
create index if not exists media_items_created_at_idx on public.media_items (created_at desc);
create index if not exists record_tags_tag_id_idx on public.record_tags (tag_id);

-- SECURITY DEFINER 绕过 allowed_users 自身的 RLS，避免策略递归。
-- 固定空 search_path 并使用完整限定名，避免 search_path 劫持。
create or replace function public.is_allowed_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.allowed_users au
    where au.id = auth.uid()
      and au.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select au.role
  from public.allowed_users au
  where au.id = auth.uid()
    and au.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  limit 1;
$$;

revoke all on function public.is_allowed_user() from public, anon;
revoke all on function public.current_user_role() from public, anon;
grant execute on function public.is_allowed_user() to authenticated;
grant execute on function public.current_user_role() to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists day_records_set_updated_at on public.day_records;
create trigger day_records_set_updated_at
before update on public.day_records
for each row execute function public.set_updated_at();

-- Storage 写入校验：UUID 路径、扩展名/MIME 对应、单文件大小。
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
  select
    object_name ~ '^records/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|mp4|mov|webm)$'
    and coalesce(object_metadata ->> 'size', '') ~ '^[0-9]+$'
    and (object_metadata ->> 'size')::bigint between 1 and 209715200
    and (
      (object_name ~ '\.(jpg|jpeg)$' and object_metadata ->> 'mimetype' = 'image/jpeg')
      or (object_name ~ '\.png$' and object_metadata ->> 'mimetype' = 'image/png')
      or (object_name ~ '\.webp$' and object_metadata ->> 'mimetype' = 'image/webp')
      or (object_name ~ '\.mp4$' and object_metadata ->> 'mimetype' = 'video/mp4')
      or (object_name ~ '\.mov$' and object_metadata ->> 'mimetype' = 'video/quicktime')
      or (object_name ~ '\.webm$' and object_metadata ->> 'mimetype' = 'video/webm')
    );
$$;

revoke all on function public.is_valid_love_media_object(text, jsonb) from public, anon;
grant execute on function public.is_valid_love_media_object(text, jsonb) to authenticated;

alter table public.allowed_users enable row level security;
alter table public.day_records enable row level security;
alter table public.media_items enable row level security;
alter table public.tags enable row level security;
alter table public.record_tags enable row level security;

-- 白名单：用户只能读取与当前 Auth id + JWT email 同时匹配的自己那一行。
-- 没有 INSERT / UPDATE / DELETE policy，故只能由管理员在 SQL Editor 维护。
drop policy if exists allowed_users_select_self on public.allowed_users;
create policy allowed_users_select_self on public.allowed_users
for select to authenticated
using (
  id = auth.uid()
  and email = lower(coalesce(auth.jwt() ->> 'email', ''))
  and public.is_allowed_user()
);

-- day_records：所有操作都要求当前会话在白名单中；新增行必须记录真实创建者。
drop policy if exists day_records_select_allowed on public.day_records;
create policy day_records_select_allowed on public.day_records
for select to authenticated using (public.is_allowed_user());

drop policy if exists day_records_insert_allowed on public.day_records;
create policy day_records_insert_allowed on public.day_records
for insert to authenticated
with check (public.is_allowed_user() and created_by = auth.uid());

drop policy if exists day_records_update_allowed on public.day_records;
create policy day_records_update_allowed on public.day_records
for update to authenticated
using (public.is_allowed_user())
with check (public.is_allowed_user());

drop policy if exists day_records_delete_allowed on public.day_records;
create policy day_records_delete_allowed on public.day_records
for delete to authenticated using (public.is_allowed_user());

-- media_items：所有操作要求白名单；新增行必须记录真实上传者。
drop policy if exists media_items_select_allowed on public.media_items;
create policy media_items_select_allowed on public.media_items
for select to authenticated using (public.is_allowed_user());

drop policy if exists media_items_insert_allowed on public.media_items;
create policy media_items_insert_allowed on public.media_items
for insert to authenticated
with check (public.is_allowed_user() and uploaded_by = auth.uid());

drop policy if exists media_items_update_allowed on public.media_items;
create policy media_items_update_allowed on public.media_items
for update to authenticated
using (public.is_allowed_user())
with check (public.is_allowed_user());

drop policy if exists media_items_delete_allowed on public.media_items;
create policy media_items_delete_allowed on public.media_items
for delete to authenticated using (public.is_allowed_user());

-- tags：白名单用户共同维护标签。
drop policy if exists tags_select_allowed on public.tags;
create policy tags_select_allowed on public.tags
for select to authenticated using (public.is_allowed_user());

drop policy if exists tags_insert_allowed on public.tags;
create policy tags_insert_allowed on public.tags
for insert to authenticated with check (public.is_allowed_user());

drop policy if exists tags_update_allowed on public.tags;
create policy tags_update_allowed on public.tags
for update to authenticated
using (public.is_allowed_user()) with check (public.is_allowed_user());

drop policy if exists tags_delete_allowed on public.tags;
create policy tags_delete_allowed on public.tags
for delete to authenticated using (public.is_allowed_user());

-- record_tags：白名单用户共同维护记录与标签的关联。
drop policy if exists record_tags_select_allowed on public.record_tags;
create policy record_tags_select_allowed on public.record_tags
for select to authenticated using (public.is_allowed_user());

drop policy if exists record_tags_insert_allowed on public.record_tags;
create policy record_tags_insert_allowed on public.record_tags
for insert to authenticated with check (public.is_allowed_user());

drop policy if exists record_tags_update_allowed on public.record_tags;
create policy record_tags_update_allowed on public.record_tags
for update to authenticated
using (public.is_allowed_user()) with check (public.is_allowed_user());

drop policy if exists record_tags_delete_allowed on public.record_tags;
create policy record_tags_delete_allowed on public.record_tags
for delete to authenticated using (public.is_allowed_user());

-- 允许 authenticated 角色访问表；RLS 仍逐行决定是否真正可操作。
grant select on public.allowed_users to authenticated;
grant select, insert, update, delete on public.day_records to authenticated;
grant select, insert, update, delete on public.media_items to authenticated;
grant select, insert, update, delete on public.tags to authenticated;
grant select, insert, update, delete on public.record_tags to authenticated;

-- 建立/修正私有 Bucket。allowed_mime_types 与 file_size_limit 是额外的 Bucket 层保护。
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

-- Storage SELECT 控制下载与 Signed URL 创建；匿名/非白名单均无法通过。
drop policy if exists love_media_select_allowed on storage.objects;
create policy love_media_select_allowed on storage.objects
for select to authenticated
using (bucket_id = 'love-media' and public.is_allowed_user());

-- Storage INSERT 同时校验白名单、私有 Bucket、UUID 路径、MIME 与大小。
drop policy if exists love_media_insert_allowed on storage.objects;
create policy love_media_insert_allowed on storage.objects
for insert to authenticated
with check (
  bucket_id = 'love-media'
  and owner_id = auth.uid()::text
  and public.is_allowed_user()
  and public.is_valid_love_media_object(name, metadata)
);

-- Storage UPDATE 仅允许白名单用户处理自己的对象，并保持安全路径格式。
drop policy if exists love_media_update_allowed on storage.objects;
create policy love_media_update_allowed on storage.objects
for update to authenticated
using (
  bucket_id = 'love-media'
  and owner_id = auth.uid()::text
  and public.is_allowed_user()
)
with check (
  bucket_id = 'love-media'
  and owner_id = auth.uid()::text
  and public.is_allowed_user()
  and public.is_valid_love_media_object(name, metadata)
);

-- 两位白名单用户都能删除对象，支持共同维护记录和完整清理 Storage。
drop policy if exists love_media_delete_allowed on storage.objects;
create policy love_media_delete_allowed on storage.objects
for delete to authenticated
using (bucket_id = 'love-media' and public.is_allowed_user());

commit;
