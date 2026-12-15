# 项目任务清单（Task Registry）

> 版本：**v1.17.2** ｜ 更新日期：2026-12-16 ｜ 单一来源：`docs/tasks.md`
> 本文件**仅登记未完成任务**；已交付任务一律归档至 [`docs/tasks-done.md`](./tasks-done.md)（含里程碑索引、验收留痕与进度日志）。

---

## 未完成任务（Open）

> 优先级：P0 / P1 / P2 / P3；工作量：S（<0.5d）/ M（0.5–2d）/ L（>2d）。

### SEO-1 上传仓库社交预览图 ｜ P1 ｜ 待网页操作

把 `docs/assets/social-preview.jpg`（1280×640 / 74.9 KB）上传到 GitHub：仓库 Settings → Social preview → Edit → Upload。GitHub 未提供该设置的 API，只能网页操作。验收：分享仓库链接时卡片显示自定义图。

> **状态评估（2026-12-15 复核）**：优先级 P1 维持，状态仍为「待网页操作」。本次复核确认该设置无任何 GitHub REST/GraphQL API，且当前会话无 GitHub 登录态（`github.com/settings` 重定向至登录页），无法代码代劳；素材 `docs/assets/social-preview.jpg` 已就绪，仅待人工网页端上传。

### SEO-2 创建 Wiki 首个页面 ｜ P1 ｜ 待网页操作

Wiki 已启用（`has_wiki: true`），但 `.wiki.git` 只有在网页端「Create the first page」后才初始化。步骤：打开 `https://github.com/sutchan/GitHub_Chinese/wiki` → Create the first page → 页面标题 `Home` → 粘贴 `docs/wiki/Home.md` 内容 → Save。之后即可 clone wiki 仓库，把 `docs/wiki/` 下另外三页批量推送。

> **状态评估（2026-12-15 复核）**：优先级 P1 维持，状态仍为「待网页操作」。本次实测 `git ls-remote .../GitHub_Chinese.wiki.git` 返回 `Repository not found`，确认 Wiki 尚未初始化；带凭证推送认证失败、会话无登录态，无法代劳首建。首建后即可按原步骤批量推送 `docs/wiki/` 四页。

---

> **本次复核（2026-12-16）**：逐项重评原三项未完成任务。SEO-4 经实测站点已迁 Vercel 恢复可达、homepage 经 REST PATCH 修正并复核持久化，验收达成，已移入 [`tasks-done.md`](./tasks-done.md) §1/§2 归档；SEO-1（社交预览图，无 API）与 SEO-2（Wiki 首建，`.wiki.git` 未初始化且带凭证推送认证失败）确认为平台侧手动操作、当前环境无登录态可代劳，保持 Open 并在各条目保留「状态评估」段记录实测依据。原 32 条历史进度日志已于上一轮完整迁移至 `tasks-done.md` §3，本清单不再保留已完成条目与进度日志。

> 登记格式：`- [ ] **编号** 任务描述 ｜ 优先级 ｜ 状态`。任务完成后从本清单移除，并在 `docs/tasks-done.md` 补一条交付记录。
