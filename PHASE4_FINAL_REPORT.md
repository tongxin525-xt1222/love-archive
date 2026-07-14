# 第四阶段最终收口报告

日期：2026-07-14

## 1. 新增和修改文件

新增测试：

- `src/components/calendar/MobileDayPreviewDrawer.test.ts`
- `src/components/layout/AppHeader.test.ts`
- `src/components/records/RecordEditor.test.ts`
- `src/pages/NewRecordPage.test.ts`

主要修改：

- `src/components/calendar/CalendarDayCell.vue`
- `src/components/calendar/LoveCalendar.vue`
- `src/components/calendar/DayPreviewPopover.vue`
- `src/components/calendar/MobileDayPreviewDrawer.vue`
- `src/components/common/DeleteConfirmDialog.vue`
- `src/components/layout/AppHeader.vue`
- `src/components/media/ImageLightbox.vue`
- `src/components/media/MediaGallery.vue`
- `src/components/media/MediaUploader.vue`
- `src/components/records/RecordEditor.vue`
- `src/pages/RecordDetailPage.vue`
- `src/pages/NewRecordPage.vue`
- `src/pages/EditRecordPage.vue`
- `src/stores/ui.ts`
- `src/styles/main.css`
- `tailwind.config.ts`

补充修改的既有测试：

- `src/components/calendar/LoveCalendar.test.ts`
- `src/components/common/DeleteConfirmDialog.test.ts`
- `src/components/media/ImageLightbox.test.ts`
- `src/stores/ui.test.ts`

项目没有可用 Git 元数据，因此文件清单以实际内容和本轮修改记录为准。

## 2. 日历升级

- 保留月份切换、周一开始、六行网格、日期新增、已有记录打开等既有逻辑。
- 今天、开始日、Day 52、已有记录分别使用描边、文字/形状徽记、缩略图和记录点表达，不只依赖颜色。
- 相邻月份降低透明度；Hover 仅轻微抬升。
- 桌面显示标题、标签和媒体数量；窄屏收敛为日期、形状标记、缩略图和记录点。
- 320px 真实浏览器检查后，将 Day 52 的移动端标识收敛为菱形徽记，避免窄格文字竖排。
- 图片请求失败后隐藏损坏缩略图，日期按钮和详情入口仍可使用。
- 没有增加无记录日期的媒体请求，也没有修改 Signed URL 缓存接口。

## 3. Hover 预览与移动抽屉

桌面纪念卡现在包含完整日期、星期、Day、标题、摘要、最多三张图片、标签、媒体数量和“查看当天”。保留 140ms 延迟关闭，鼠标移入卡片会取消关闭；支持 ESC、卡片键盘 Enter 和屏幕边缘碰撞处理。

移动抽屉现在具备：

- 最多三张缩略图和单图/双图/三图自适应布局。
- 日期、星期、Day、标题、摘要、标签和媒体数量。
- 查看详情、编辑、关闭。
- 遮罩关闭、ESC、焦点循环与触发元素焦点恢复。
- 原 body overflow 状态保存与恢复。
- `88vh` 回退和 `88dvh` 增强、安全区底部 padding、内部纵向滚动。

## 4. 详情页与编辑页视觉

详情页改为电子日记结构：返回日历、突出 Day 与日期、标题、舒适阅读宽度正文、天气/地点、媒体画廊、上一篇/下一篇和底部次要管理操作。正文继续使用文本插值和 `whitespace-pre-line`，未使用 `v-html`。查询、相邻记录、删除与 Storage 清理逻辑未修改。

新增页标题改为“写下今天”，编辑页改为“修改这一天的故事”。RecordEditor 按“文字记录”和“照片和视频”分组，采用自然字段文案；保留原校验、标签、上传队列、重试、排序、保存顺序和未保存离开守卫。移动端保存区吸底并适配安全区，桌面恢复普通文档流。

## 5. Lightbox 触摸

- 左滑发出下一张，右滑发出上一张。
- 60px 阈值并要求横向位移明显大于纵向位移。
- 小幅移动、垂直移动和 touch cancel 不切换。
- MediaGallery 继续通过取模实现首尾循环，复用已有 Signed URL。
- 保留左右键、ESC、遮罩关闭和焦点循环。
- 保存并恢复打开前焦点与 body overflow。
- 控件使用安全区定位，图片高度同时支持 `vh` 回退与 `dvh`。

## 6. 导航与页面过渡

- 移动菜单增加完整 Tab 焦点循环、ESC、遮罩关闭、路由变化关闭、滚动锁和触发按钮焦点恢复。
- 修复路由变化时错误聚焦隐藏菜单按钮的问题。
- 当前路由继续由 Vue Router active class 表达。
- 页面切换保持 240ms 淡入和 8px 轻位移，不影响 Hash Router 或浏览器后退。
- UI Store 会把系统与用户减少动效结果同步到根节点；系统偏好始终优先。

## 7. 响应式检查

使用本地无私人数据视觉夹具和真实 Chrome DevTools 设备尺寸覆盖，检查了以下 CSS 视口：

| 宽度 | innerWidth | 页面 scrollWidth | 结果 |
| --- | ---: | ---: | --- |
| 320 | 320 | 320 | 无横向溢出 |
| 375 | 375 | 375 | 无横向溢出 |
| 390 | 390 | 390 | 无横向溢出 |
| 430 | 430 | 430 | 无横向溢出 |
| 768 | 768 | 753 | 无横向溢出 |
| 1024 | 1024 | 1009 | 无横向溢出 |
| 1280 | 1280 | 1265 | 无横向溢出 |
| 1440 | 1440 | 1425 | 无横向溢出 |

额外截图检查：320px 编辑器、日期抽屉和移动导航；390px 详情页与 Lightbox；768px Hover 卡；1440px 详情页。确认表单控件、抽屉操作区、Lightbox 左右按钮、长标题、日历和媒体画廊没有明显重叠或页面级溢出。视觉夹具在检查完成后已从项目源码删除。

## 8. 可访问性修复

- 日期按钮支持 Enter、Space、Hover 和 focus。
- Day 52 移动徽记提供屏幕阅读器文本。
- 抽屉、Lightbox、删除确认框和移动菜单支持 ESC、焦点循环和焦点恢复。
- 弹层保存并恢复原 body overflow，而不是固定恢复为空字符串。
- 日期与新标签错误通过 `aria-invalid`、`aria-describedby` 和 `role="alert"` 关联。
- 上传队列使用可读状态文本和 `aria-live`，错误不只依赖颜色。
- 图片 alt 包含日期、标题与序号；视频提供可理解的 aria-label。
- 自动照片墙的 Hover、focus、触摸暂停和 reduced-motion 降级保持不变。

## 9. 样式与废弃代码

- 新增并复用统一的卡片、主按钮、次按钮、危险按钮、输入框、字段错误、编辑分组、日记翻页和吸底操作区样式。
- 页面宽度、阅读宽度、色彩、圆角、阴影和动画继续集中在 CSS Variables/Tailwind Theme。
- 修正删除确认框中“未来才接入 Storage”的过期文案。
- 没有发现可安全删除的生产组件；未进行无意义目录迁移。
- 本轮使用的临时视觉检查入口和组件已经删除，未进入生产构建。
- 未新增依赖或 UI 框架。

## 10. 测试

最终结果：15 个测试文件、61 项测试全部通过。

新增覆盖包括：

- Hover 打开、保持、延迟关闭、ESC、键盘进入和缩略图失败。
- 抽屉打开、遮罩关闭、ESC、焦点循环、焦点恢复和滚动恢复。
- Lightbox 左滑、右滑、小幅移动、垂直手势、遮罩、焦点与滚动恢复。
- 移动菜单 ESC、路由关闭、焦点循环与恢复。
- 移动吸底保存区、字段错误关联和未保存路由离开提示。
- 用户/系统 reduced-motion 根节点状态。

## 11. 构建与安全

- `npm run type-check`：通过。
- `npm run lint`：通过，0 warnings。
- `npm run test`：通过，15 个文件、61 项测试。
- `npm run build`：通过，Vite 转换 151 个模块。

安全扫描未发现 `service_role`、公开 URL API、公开 Bucket 配置、`v-html`、调试日志或冲突标记。Auth、白名单、RLS、Storage Policy、Hash Router、上传/删除补偿与 Signed URL 服务均未修改。localStorage 仍只保存 UI 布尔偏好。

## 12. 已知限制

- 本轮响应式验证使用本地合成媒体，不等同于真实 Supabase 数据与弱网测试。
- 日历缩略图只使用首页当前已加载的最多 24 项媒体；为遵守“不改变查询逻辑”，旧月份不会为预览额外发起媒体请求。
- iPhone Safari 的软键盘、地址栏收缩和真实 safe-area 仍需真机验收；代码已有 `vh` 回退、`dvh` 和 safe-area 处理。
- 抽屉未实现向下拖动关闭；关闭按钮、遮罩和 ESC 已完整支持。
- Lightbox 不支持双指缩放。
- TUS 按本轮要求暂不实现，大视频继续使用第三阶段标准上传与单项重试。

## 13. 第五阶段真实联调与上线建议

1. 在本地 `.env.local` 配置 Supabase URL、anon key、恋爱开始日期和 Pages base path，不提交真实值。
2. 在 Supabase 测试环境重新应用并核对所有 migration、RLS 与私有 Bucket policy。
3. 使用 owner、partner、非白名单第三个账号分别验证读取、写入、拒绝访问和登出缓存清理。
4. 用真实图片、短视频和大于 6MB 视频验证上传队列、失败重试、排序、Signed URL 过期刷新与同步删除。
5. 在 Chrome Android 和 iPhone Safari 真机验证 OTP、320/375/390/430 布局、软键盘、抽屉、Lightbox、视频和 safe-area。
6. 配置 Supabase Auth Site URL/Redirect URL 与 GitHub Pages 地址，验证 Hash Router 深链和 OTP 回跳。
7. 在 GitHub Actions/Pages 中只配置公开 anon key 和非敏感构建变量，不配置 service role。
8. 上线前再次确认 Bucket 为 private、robots/noindex 有效、无真实邮箱/Token/照片进入仓库。
9. 完成数据库与 Storage 备份方案后再录入唯一真实纪念数据。
