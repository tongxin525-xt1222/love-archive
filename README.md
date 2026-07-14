# 笑笑和菜卷的恋爱档案馆

Love Archive · Version 0.52

这是一个只允许两位指定成员登录的私人恋爱记录网站。当前仓库已完成第二阶段：在第一阶段权限基础上加入恋爱日历、纯文字记录增删改、标签事务、详情与相邻记录导航。媒体文件上传属于第三阶段。

## 安全边界

GitHub Pages 页面地址可能被任何人访问，私有 Git 仓库也不代表网页地址不可访问。知道地址的人最多应看到不含私人数据的登录页。真正保护内容的是 Supabase Auth、`allowed_users` 白名单、数据库 RLS 和私有 Storage。

“秘密网址”不能代替权限控制。前端 Hash 路由守卫只改善体验，不能承担数据保护；本项目的数据库和 Storage 策略会再次验证身份。任何已授权用户仍可通过截图或下载保存内容，这一点无法从技术上完全阻止。

前端只使用 Supabase anon key。绝不能添加 service role key、数据库密码、邮箱密码或其他私密 Token。项目不含公开分享、游客模式、第三方统计、广告、评论或匿名查询。

## 本地启动

要求 Node.js 20.17 或更高版本。

```bash
npm install
copy .env.example .env
npm run dev
```

在 PowerShell 中也可使用：

```powershell
Copy-Item .env.example .env
npm run dev
```

编辑 `.env`：

```env
VITE_SUPABASE_URL=https://你的项目编号.supabase.co
VITE_SUPABASE_ANON_KEY=你的-ANON-KEY
VITE_BASE_PATH=/
VITE_RELATIONSHIP_START_DATE=2026-05-25
VITE_APP_TIMEZONE=Asia/Shanghai
```

恋爱开始日期使用 `YYYY-MM-DD`，修改 `VITE_RELATIONSHIP_START_DATE` 后重启开发服务器。日期计算把开始当天算作 Day 0，次日为 Day 1，并以纯日历日期运算，避免 UTC 导致偏移。

本地质量检查：

```bash
npm run type-check
npm run lint
npm run test
npm run build
```

## Supabase 创建与初始化

1. 在 Supabase 创建项目，保存 Project URL 和 anon/public key。
2. 打开 SQL Editor，依次完整执行 `001_initial_security.sql`、`002_records_features.sql`、[`supabase/migrations/003_media_features.sql`](supabase/migrations/003_media_features.sql)、[`supabase/migrations/004_deployment_fixes.sql`](supabase/migrations/004_deployment_fixes.sql) 与 [`supabase/migrations/005_day_zero_convention.sql`](supabase/migrations/005_day_zero_convention.sql)。
3. 到 Storage 确认存在 `love-media`，并确认 Public 为关闭。SQL 已创建/修正该私有 Bucket。
4. 到 Authentication > Providers > Email，启用 Email Provider 与 Email OTP。
5. 本项目请求 OTP 时设置了 `shouldCreateUser: false`，不会开放网页注册。因此先在 Authentication > Users 中由管理员创建两位 Auth 用户。
6. 在 SQL Editor 查询两位用户 UUID，然后参照 [`supabase/seed.example.sql`](supabase/seed.example.sql) 写入白名单。真实 UUID 与邮箱只在 Supabase 控制台执行，不要保存到仓库。

第四个迁移会把 `app_settings` 中的正式恋爱开始日期统一为 `2026-05-25`；第五个迁移会把开始日设为 Day 0，并同步修正已有记录的 Day 数。前端环境变量必须保持一致：

```sql
update public.app_settings
set relationship_start_date = date '你的-YYYY-MM-DD', updated_at = now()
where singleton = true;
```

`app_settings` 对网页只有白名单读取权限，没有前端修改策略。数据库 RPC 会用这里的日期安全计算 `relationship_day`，不接受表单传入的恋爱天数。

添加白名单示例：

```sql
insert into public.allowed_users (id, email, role)
values
  ('第一位-auth-user-uuid', lower('第一位邮箱'), 'owner'),
  ('第二位-auth-user-uuid', lower('第二位邮箱'), 'partner');
```

`id` 必须和 `auth.users.id` 一致，邮箱必须和 Auth 用户邮箱一致且为小写。前端没有 `allowed_users` 写策略，白名单只能由管理员 SQL/Dashboard 维护。

### 邮箱 OTP 模板

在 Authentication > Email Templates > Magic Link 中确保模板包含验证码变量（Supabase 当前模板通常使用 `{{ .Token }}`）。登录页接收 6–8 位数字验证码，而不是公开注册或密码登录。

### Site URL 与 Redirect URLs

在 Authentication > URL Configuration 配置：

- Site URL：`https://你的用户名.github.io/love-archive/`
- Redirect URLs：`http://localhost:5173/**`
- Redirect URLs：`https://你的用户名.github.io/love-archive/**`

本项目优先使用邮箱 OTP，不依赖 Magic Link 跳转，但这些地址仍应配置正确。路由使用 `createWebHashHistory()`，登录后页面形如 `https://你的用户名.github.io/love-archive/#/`。

## SQL 权限说明

初始化 SQL 包含：

- `allowed_users`、`day_records`、`media_items`、`tags`、`record_tags` 完整表结构、约束与索引。
- `is_allowed_user()`：同时核对 `auth.uid()` 和 JWT 邮箱；使用固定 `search_path` 的 `SECURITY DEFINER`，避免查询白名单时发生 RLS 递归。
- `current_user_role()`：只为已认证会话返回白名单角色。
- `set_updated_at()` 与 `day_records_set_updated_at`：自动维护修改时间。
- 所有业务表启用 RLS；匿名用户没有任何表权限。
- `allowed_users` 只有“读取自己的白名单行”策略，没有前端增删改策略。
- 四张业务表分别提供白名单 SELECT、INSERT、UPDATE、DELETE 策略；新增记录还约束创建者/上传者为 `auth.uid()`。
- `love-media` 为 private；Storage 的 SELECT/INSERT/UPDATE/DELETE 都调用白名单函数。
- Storage INSERT/UPDATE 还校验 `records/{recordId}/{uuid}.{ext}`、扩展名与 MIME 对应关系、单文件大小和对象所有者。

数据库级 `ON DELETE CASCADE` 会删除 `media_items` 数据行，但不会自动删除 Storage 对象。第三阶段的删除业务流程必须先收集路径并删除 Storage，再删除数据库记录；数据库保存失败时也必须回滚已上传对象。

## GitHub Pages 部署

1. 在 GitHub 创建名为 `love-archive` 的仓库并推送代码到 `main`。
2. Settings > Pages > Build and deployment，将 Source 设为 **GitHub Actions**。
3. Settings > Secrets and variables > Actions > Variables 添加：
   - `VITE_SUPABASE_URL`：Supabase Project URL
   - `VITE_BASE_PATH`：`/love-archive/`
   - `VITE_RELATIONSHIP_START_DATE`：`2026-05-25`
   - `VITE_APP_TIMEZONE`：`Asia/Shanghai`
4. Actions > Secrets 添加 `VITE_SUPABASE_ANON_KEY`。anon key 会进入前端构建结果，本质上可公开；把它放 Secret 只是避免在工作流日志和设置页中随手可见，权限仍必须依靠 RLS。
5. 推送 `main` 后，[`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) 会依次执行安装、类型检查、Lint、测试、构建、上传和部署。
6. 工作流成功后访问 `https://你的用户名.github.io/love-archive/#/`。

不要在 GitHub 配置 service role key 或数据库密码。所有 `VITE_` 值都会进入浏览器构建产物。

## 第一阶段权限测试

建议准备三位 Auth 测试用户：白名单 owner、白名单 partner、未加入白名单的第三位用户。第三位用户需要由管理员在 Auth 中创建，但不要写入 `allowed_users`。

1. 未登录打开 `/#/`：应跳到 `/#/login`，页面不发起业务数据读取。
2. owner/partner 获取 OTP：应成功登录，刷新页面后会话恢复，能看到受保护首页。
3. 第三位 Auth 用户获取 OTP：Auth 验证完成后白名单查询无结果，前端立即退出并显示“你没有访问权限”。
4. 退出登录：Pinia 私人状态与 Signed URL 内存缓存会清空，再访问受保护路由会回到登录页。
5. 在浏览器中篡改 Pinia 角色：不会改变数据库或 Storage 权限，因为 RLS 重新检查 JWT 与白名单。
6. 使用 anon key 且不带用户 JWT 请求 REST 表：应返回空结果或权限错误，不能得到业务数据。
7. 用第三位用户 JWT 对 `day_records` 执行 SELECT/INSERT/UPDATE/DELETE：都应被 RLS 拒绝或返回零行。
8. 用第三位用户 JWT 对 `love-media` 上传、创建 Signed URL、下载或删除：都应被 Storage RLS 拒绝。
9. 猜测 `records/{recordId}/{uuid}.jpg`：私有 Bucket 不返回对象；只有白名单用户通过 API 生成的短时 Signed URL 才能读取。

可在 Supabase SQL Editor 用 **RLS policy tester** 或通过客户端分别登录测试。不要把 JWT、邮箱、Signed URL 打印到日志或粘贴进 Issue。

## 故障排查

### 登录失败

- “该邮箱未开通访问账号”：确认已先在 Authentication > Users 创建用户；`shouldCreateUser: false` 会阻止自动注册。
- 收不到验证码：检查 Email Provider、邮件模板里的 `{{ .Token }}`、速率限制和垃圾邮件目录。
- 登录后立刻退出：确认 `allowed_users.id` 与 `auth.users.id` 相同，邮箱完全一致且为小写。
- 正式站回调异常：检查 Site URL、Redirect URLs 和 `VITE_BASE_PATH=/love-archive/`。

### RLS 报错或查询为空

- 确认完整执行迁移且所有表的 RLS 都开启。
- 确认请求携带当前用户 access token，而不是只有 anon key。
- 执行 `select public.is_allowed_user();` 时必须处于真实 authenticated JWT 上下文；SQL Editor 默认管理员上下文不能模拟用户邮箱。
- 不要为排错添加 `using (true)` 或关闭 RLS。

### 图片无法显示 / 上传失败

- 第一阶段尚未提供上传 UI；可用 Supabase 客户端验证策略。
- 确认 Bucket 名严格为 `love-media` 且为 private。
- 路径必须是 `records/{record UUID}/{file UUID}.{ext}`，不能使用原始文件名。
- MIME 和扩展名必须匹配，仅支持 jpg/jpeg/png/webp/mp4/mov/webm；HEIC 会被拒绝。
- 单图建议不超过 15 MB；单视频不超过 200 MB。Bucket SQL 上限为 200 MB，但 Supabase 套餐可能有更低的全局上传限制，应以项目 Dashboard 显示为准。
- Signed URL 设计有效期为 15 分钟，过期后需重新生成，不能写入数据库或永久缓存。

### GitHub Actions 构建失败

- 确认 Variables/Secret 名称拼写完全一致。
- 确认 `package-lock.json` 已提交，工作流使用 `npm ci`。
- 在本地依次运行 `npm run type-check`、`npm run lint`、`npm run test`、`npm run build` 定位失败步骤。
- 仓库名不是 `love-archive` 时，把 `VITE_BASE_PATH` 改为 `/<实际仓库名>/`。

## 上线前检查清单

- [ ] `.env` 未提交，仓库不存在 service role key、数据库密码、真实邮箱或 Token
- [ ] `love-media` 的 Public 为关闭
- [ ] 五张业务表均启用 RLS
- [ ] 匿名与非白名单账号的数据库四种操作均失败
- [ ] 匿名与非白名单账号的 Storage 读取、上传、更新、删除均失败
- [ ] 只有两个 Auth 用户写入白名单，UUID 与邮箱均匹配
- [ ] 登录、刷新恢复、退出、Token 失效后的跳转均验证
- [ ] `robots.txt` 与 `noindex,nofollow,noarchive` 已包含在构建结果
- [ ] Pages base、Site URL、Redirect URLs 均为正式地址
- [ ] Actions 的类型检查、Lint、测试和构建全部通过

## 当前阶段范围

已完成：项目基础、OTP 与白名单权限、Hash 路由、全表 RLS、私有 Storage、Pages 工作流、恋爱信息首页、固定六行月历、桌面 Hover/移动抽屉、纯文字记录新增编辑删除、标签、多请求竞态保护、乐观锁、记录详情和相邻记录。

第三阶段已完成：私有媒体上传、文件级状态进度、失败重试、写库失败补偿删除、Signed URL 内存缓存、媒体排序删除、画廊、Lightbox、视频播放与整记录 Storage 清理。尚未完成：主页照片滚动墙、欢迎动画与复杂视觉动效。

### 媒体上传与孤立文件排查

浏览器会同时校验扩展名、MIME、单文件/总大小、数量、空文件和重复文件，但纯前端不能验证文件内容绝对真实。文件使用 `records/{recordId}/{uuid}.{ext}`，Bucket 始终为 private，数据库只保存路径。

本版使用 Supabase 标准上传 API，并只显示真实的文件级状态进度；不会伪造字节百分比。Supabase 官方建议大于 6MB 或网络不稳定时采用 TUS 可恢复上传，因此大视频在弱网下可能失败，可单项重试，后续可升级 TUS。

Storage 上传成功但数据库写入失败时会立即删除对象。浏览器崩溃、突然断电或补偿删除本身失败时，纯前端无法百分之百杜绝孤立文件；错误会提示管理员，可在 Storage 控制台按 `records/{recordId}/` 与 `media_items.storage_path` 对照排查。不要直接通过 SQL 删除 `storage.objects`。

Signed URL 有效 15 分钟，内存缓存 13 分钟，不写数据库、Pinia 持久化或 localStorage；退出登录会清空。删除采用先删 Storage 再删数据库的策略，优先避免孤立对象；若数据库删除随后失败，页面会要求刷新并重新同步。
