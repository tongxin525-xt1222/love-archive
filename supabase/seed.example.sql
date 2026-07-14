-- 先在 Supabase Dashboard > Authentication > Users 创建两位用户，
-- 再从 auth.users 查询其 id。不要把真实邮箱提交到 Git。

-- 查询刚创建用户的 UUID（只在 SQL Editor 中运行）：
select id, email, created_at
from auth.users
order by created_at desc;

-- 将占位值替换为真实 Auth UUID 和小写邮箱后运行：
insert into public.allowed_users (id, email, role)
values
  ('00000000-0000-0000-0000-000000000001', 'owner@example.com', 'owner'),
  ('00000000-0000-0000-0000-000000000002', 'partner@example.com', 'partner')
on conflict (id) do update
set email = excluded.email, role = excluded.role;

-- 可选：预置常用标签。只有管理员 SQL 或已登录白名单用户可写入。
insert into public.tags (name)
values ('花'), ('网球'), ('吃饭'), ('旅行'), ('礼物'), ('纪念日'), ('日常'), ('想念'), ('电影'), ('特调')
on conflict (name) do nothing;
