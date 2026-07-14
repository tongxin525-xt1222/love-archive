# Love Archive 第五阶段上线报告

生成日期：2026-07-15
版本：Love Archive Version 0.52

## 1. 日期统一结果

- 正式恋爱开始日期已统一为 `2026-05-25`。
- 系统计算仍采用“开始当天为 Day 1”的产品规则。
- 用户录入 5 月 25 日晚上的记录时，可以把标题写成“Day 0 · 故事开始的晚上”；这只是纪念文案，不改变数据库和首页计数。
- `2026-05-25` 是 Day 1。
- `2026-07-15` 是 Day 52。
- `2026-07-16` 是 Day 53。
- Version 0.52 仍是永久纪念版本号，不随日期改变。
- `.env`、`.env.example`、README、测试和 GitHub Actions 配置已更新。
- `002_records_features.sql` 仍保留历史默认值 `2026-05-24`，因为已执行的历史迁移不能修改；004 会在新项目和现有项目中覆盖它。
- 日期测试覆盖 Day 1、Day 2、Day 52、Day 53，以及日历只在 `2026-07-15` 标记 Day 52。

## 2. 004 migration

文件：[`supabase/migrations/004_deployment_fixes.sql`](supabase/migrations/004_deployment_fixes.sql)

迁移内容：

1. 如果数据库存在早于 `2026-05-25` 的记录，则中止并回滚，避免生成 Day 0 或负数。
2. 将 `app_settings.relationship_start_date` 更新为 `2026-05-25`。
3. 重新计算已有记录的 `relationship_day`。
4. 让 Storage 校验函数同时识别上传预检的 `metadata.contentLength` 和上传完成后的 `metadata.size`。
5. 重新确认 `love-media` 是 private Bucket，并保留 200 MB 与 MIME 白名单。
6. 重建四条 Storage Policy，继续要求 authenticated、双人白名单、对象 owner、严格 UUID 路径、MIME 与大小校验。

当前环境没有数据库管理员凭据或 Supabase CLI，因此没有自动执行 SQL。请在 Supabase Dashboard → SQL Editor 中打开并完整执行 004 文件。执行前可先检查：

```sql
select record_date, relationship_day, title
from public.day_records
where record_date < date '2026-05-25'
order by record_date;
```

必须返回 0 行。如果有结果，先确认是否为测试数据；不要绕过 004 的保护检查。

执行 004 后验证：

```sql
select singleton, relationship_start_date, timezone
from public.app_settings;

select record_date, relationship_day
from public.day_records
order by record_date;

select public.is_valid_love_media_object(
  'records/11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.jpg',
  '{"mimetype":"image/jpeg","contentLength":1024}'::jsonb
) as standard_upload_preflight_is_valid;

select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'storage' and tablename = 'objects'
order by policyname;
```

预期日期为 `2026-05-25`，示例校验返回 `true`，并存在 `love_media_select_allowed`、`love_media_insert_allowed`、`love_media_update_allowed`、`love_media_delete_allowed`。

## 3. 上传 403 根因和修复

真实失败条件是旧函数读取了错误的预检字段：

- 前端使用 `supabase.storage.from('love-media').upload(...)`，Bucket、路径、扩展名和 MIME 都正确。
- 实际请求带 authenticated Bearer JWT；此前白名单检查已经确认 Auth UUID、邮箱与 owner 行匹配。
- 当前 Supabase Storage 在执行真正上传前会用一条临时 INSERT 测试 RLS。此时 metadata 是 `{ mimetype, contentLength }`。
- 001 的 `is_valid_love_media_object()` 只要求 `metadata.size`，因此得到空字符串并返回 false。
- 曾去除 `owner_id` 条件后 403 仍存在；修正 metadata 字段后真实浏览器上传成功，所以 owner_id 不是该次失败条件。
- 当前 Storage 源码在预检 INSERT 前也会把 JWT owner 写入 `owner_id`，004 因此保留 owner 校验。

对应官方依据：

- [Storage 上传预检传入 mimetype 与 contentLength](https://github.com/supabase/storage/blob/afcfbfdd507a00f52abfab35074772a6fd2b9c18/src/storage/uploader.ts#L120-L129)
- [Storage INSERT 在策略执行前写入 owner_id 与 metadata](https://github.com/supabase/storage/blob/afcfbfdd507a00f52abfab35074772a6fd2b9c18/src/storage/database/pg.ts#L917-L939)
- [Supabase Storage Ownership](https://supabase.com/docs/guides/storage/security/ownership)
- [Supabase Storage Access Control](https://supabase.com/docs/guides/storage/security/access-control)

004 是最小数据库修复。没有关闭 RLS、没有 `using (true)`、没有 service role，也没有把 Bucket 改为 public。

## 4. 环境变量检查

本地 `.env` 检查结果：

| 变量 | 状态 |
| --- | --- |
| `VITE_SUPABASE_URL` | 存在、非空、Supabase HTTPS URL 格式正确 |
| `VITE_SUPABASE_ANON_KEY` | 存在、非空，未发现 Secret/service_role 标识 |
| `VITE_BASE_PATH` | `/` |
| `VITE_RELATIONSHIP_START_DATE` | `2026-05-25` |
| `VITE_APP_TIMEZONE` | `Asia/Shanghai` |

`.gitignore` 已忽略 `.env`、`.env.local`、`.env.*.local`，并明确保留 `.env.example`。真实 URL、Publishable key 和 Token 均未写入报告或 Git 暂存区。

真实 Supabase 无凭据泄露联调结果：Auth 健康端点可达；匿名读取 `day_records` 返回 401；匿名列出 `love-media` 返回空列表，没有得到私人对象。

## 5. 构建结果

- `npm run type-check`：通过。
- `npm run lint`：通过，0 warnings。
- `npm run test`：16 个测试文件、64 个测试全部通过。
- `npm run build`：通过，151 个模块完成生产构建。
- 使用生产值 `VITE_BASE_PATH=/love-archive/` 再次构建通过。
- 生成的 `dist/index.html` 静态资源路径以 `/love-archive/assets/` 开头。
- `noindex,nofollow,noarchive`、`robots.txt` 与 `Disallow: /` 均保留。
- Router 继续使用 `createWebHashHistory(import.meta.env.BASE_URL)`。

安全扫描：未发现密钥、数据库密码、真实纪念照片、真实邮箱、Token 或 `v-html`。源码只包含测试用 `example.test`/`example.com` 占位邮箱。

## 6. Git 初始化结果

- 项目原先不是 Git 仓库。
- 已在 `outputs/love-archive` 执行 `git init`。
- 当前分支已统一为 `main`。
- `.env` 已确认被忽略。
- 本地安全文件将在本阶段以 `feat: release love archive version 0.52` 提交。

## 7. GitHub 仓库地址

本机未安装 GitHub CLI，无法自动创建远程仓库或推送。仓库地址待用户创建后确定：

```text
https://github.com/<你的GitHub用户名>/love-archive
```

请在 GitHub 网页创建名为 `love-archive` 的空 private 仓库，不要初始化 README、`.gitignore` 或 License。随后在项目目录执行：

```powershell
git remote add origin https://github.com/<你的GitHub用户名>/love-archive.git
git push -u origin main
```

如果 GitHub 使用浏览器凭据管理器，首次 push 时按提示登录即可。

## 8. GitHub Variables/Secrets 状态

尚未配置，因为没有远程仓库和 GitHub CLI。

创建仓库后进入 Repository → Settings → Secrets and variables → Actions：

Variables：

| 名称 | 生产值 |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase Project URL |
| `VITE_BASE_PATH` | `/love-archive/` |
| `VITE_RELATIONSHIP_START_DATE` | `2026-05-25` |
| `VITE_APP_TIMEZONE` | `Asia/Shanghai` |

Secrets：

| 名称 | 生产值 |
| --- | --- |
| `VITE_SUPABASE_ANON_KEY` | Supabase Publishable key 或 anon key |

不要配置 Secret key、service_role、数据库密码或用户 access token。工作流现在会读取全部五个变量。

## 9. GitHub Actions 结果

本地与生产 base 构建均通过，但远程 Actions 尚未运行。推送 `main` 后，`.github/workflows/deploy-pages.yml` 会依次执行：

1. `npm ci`
2. Type check
3. ESLint
4. Vitest
5. Vite production build
6. 上传 `dist`
7. 部署 GitHub Pages

必须等 GitHub Actions 的 build 和 deploy 两个 job 都显示绿色，才能视为部署完成。

## 10. GitHub Pages 正式地址

当前尚未生成。预期地址：

```text
https://<你的GitHub用户名>.github.io/love-archive/
```

推送后进入 Repository → Settings → Pages → Build and deployment → Source，选择 **GitHub Actions**。

Hash Router 页面形如：

```text
https://<你的GitHub用户名>.github.io/love-archive/#/home
```

因为服务器只需要返回根 `index.html`，Hash 子页面刷新不会产生服务器端 404。

## 11. Supabase Site URL 与 Redirect URL

正式 GitHub Pages 地址确定后，进入 Supabase Dashboard → Authentication → URL Configuration：

Site URL：

```text
https://<你的GitHub用户名>.github.io/love-archive/
```

Redirect URLs：

```text
http://localhost:5173/**
https://<你的GitHub用户名>.github.io/love-archive/**
```

即使网站使用数字邮箱 OTP，而不是 Magic Link，也应设置正确的正式 Site URL。

## 12. 尚需手动完成的步骤

按顺序操作：

1. 在 Supabase SQL Editor 检查是否存在 `2026-05-25` 之前的记录。
2. 完整执行 `004_deployment_fixes.sql`，再运行报告第 2 节的验证查询。
3. 在 GitHub 网页创建空的 private `love-archive` 仓库。
4. 添加 remote 并推送 `main`。
5. 配置四个 GitHub Variables 和一个 Secret。
6. 将 Pages Source 设置为 GitHub Actions。
7. 重新运行 Deploy Love Archive to GitHub Pages workflow。
8. 确认正式 Pages URL 后配置 Supabase Site URL 和 Redirect URLs。
9. 完成第 13 节真实验收。

在 004 未执行、Actions 未成功、正式站未完成真实上传前，不能宣称正式上线完成。

## 13. 上线后测试清单

- [ ] 正式首页可通过手机移动网络打开，不依赖电脑或同一 Wi-Fi。
- [ ] 未登录用户只看到登录页，网络请求不返回私人记录或媒体。
- [ ] owner 邮箱能收到 OTP 并进入首页。
- [ ] partner 邮箱能收到 OTP 并进入首页。
- [ ] 已创建但未加入 `allowed_users` 的测试用户会被自动退出。
- [ ] 首页显示 `2026.05.25 — 至今`，7 月 15 日显示 Day 52。
- [ ] Version 0.52 与欢迎动画正常。
- [ ] 新增一条测试记录，数据库 Day 数正确。
- [ ] 上传一张普通 JPG，响应成功并通过 Signed URL 显示。
- [ ] 上传一个浏览器支持编码的短 MP4，能够播放。
- [ ] 单个媒体删除后，Storage 对象和 `media_items` 行都被删除。
- [ ] 删除整条记录后，相关 Storage 对象全部被清理。
- [ ] 退出登录后私人内容消失，Signed URL 内存缓存清空。
- [ ] `/#/home`、详情页和设置页刷新均正常。
- [ ] 浏览器控制台没有未处理异常，Network 没有 401/403/404/500。

## 14. 新增笑笑 partner 用户

不要把真实邮箱或 UUID 写入仓库。

1. Supabase Dashboard → Authentication → Users。
2. 搜索 partner 邮箱；不存在时选择 Add user → Create new user，并开启 Auto Confirm User。
3. 如果 Dashboard 要求密码，使用未共享的长随机密码；本网站仍只使用 OTP。
4. 在 SQL Editor 执行以下模板，把占位邮箱替换为真实小写邮箱：

```sql
insert into public.allowed_users (id, email, role)
select id, lower(email), 'partner'
from auth.users
where lower(email) = lower('partner@example.com')
on conflict (id) do update
set email = excluded.email,
    role = excluded.role;
```

5. 查询 `allowed_users` 与 `auth.users`，确认 id 和 email 都匹配，role 为 `partner`。
6. partner 在网站输入邮箱，获取一次 OTP 并登录。不要连续点击重新发送。

## 15. 数据库回滚

Git 回滚不会自动回滚 Supabase 数据库。如必须回到 001–003 的日期和校验逻辑，可在维护窗口执行下方 SQL。注意：恢复只读取 `metadata.size` 的旧函数会重新引入本次标准上传 403，因此除非 004 引发新的严重问题，否则不建议回滚 Storage 修复。

```sql
begin;

update public.app_settings
set relationship_start_date = date '2026-05-24',
    updated_at = now()
where singleton = true;

update public.day_records
set relationship_day = (record_date - date '2026-05-24') + 1
where relationship_day is distinct from (record_date - date '2026-05-24') + 1;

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

commit;
```

更安全的局部回滚方式是仅恢复日期，同时保留 004 的 Storage 函数；这样不会重新破坏上传。
