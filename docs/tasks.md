# 项目任务清单（Task Registry）

> 版本：**v1.17.2** ｜ 更新日期：2026-12-15 ｜ 单一来源：`docs/tasks.md`
> 本文件**仅登记未完成任务**；已交付任务一律归档至 [`docs/tasks-done.md`](./tasks-done.md)（含里程碑索引、验收留痕与进度日志）。

---

## 未完成任务（Open）

> 优先级：P0 / P1 / P2 / P3；工作量：S（<0.5d）/ M（0.5–2d）/ L（>2d）。

### SEO-4 修复 Pages 自定义域名解析 ｜ P1 ｜ 待域名后台操作

GitHub Pages 仍绑定自定义域名 `github.appti.cn`，但该子域在 DNS 中**不存在**（`appti.cn` 的 A 记录指向 `123.207.17.15`，无 `github` 子域记录），导致 `sutchan.github.io/GitHub_Chinese` 被 301 到不可达地址、站点整体打不开，`sitemap.xml` 与 `robots.txt` 爬虫无法取得。二选一：① 在 `appti.cn` 的 DNS 后台为 `github` 添加 CNAME → `sutchan.github.io`，并开启 Pages 的 HTTPS；② 删除 Pages 自定义域名（`PUT /repos/sutchan/GitHub_Chinese/pages` 置空 `cname`），退回 `https://sutchan.github.io/GitHub_Chinese`。验收：站点 200 可达，`/sitemap.xml` 与 `/robots.txt` 返回的绝对地址与 canonical 一致。代码侧兜底值已对齐 `https://github.appti.cn`（见 `docs/seo-geo.md` §3.2）。域名恢复可达后再把仓库 About 的 `homepage` 字段设为该地址（当前留空，是避免 About 区出现死链）。

> **状态评估（2026-12-15 复核）**：优先级 P1 维持，状态更新为「待人工核验残余项」。本次只读实测：`github.appti.cn` DNS 已正常解析（CNAME → `vercel-dns-017.com`）、HTTPS 返回 200，`/sitemap.xml` 与 `/robots.txt` 的绝对地址已与 canonical 统一为 `https://github.appti.cn`，即原「站点整体打不开」的核心验收标准**实际已达成**，但站点已由 GitHub Pages 迁至 Vercel 托管（原方案①/②的 Pages 语境已过时），`sutchan.github.io/GitHub_Chinese` 实测返回 404、不可作为退回目标。剩余人工核验项：在仓库 About 页面确认 `homepage` 是否设为 `https://github.appti.cn`（匿名 API 与带 token API 的仓库元信息均因重定向/凭证问题未能确证）；确认 Vercel 项目域名绑定稳定。以上均需平台网页操作，无代码侧 API 可代劳，故不标记完成、保留 Open。

### SEO-1 上传仓库社交预览图 ｜ P1 ｜ 待网页操作

把 `docs/assets/social-preview.jpg`（1280×640 / 74.9 KB）上传到 GitHub：仓库 Settings → Social preview → Edit → Upload。GitHub 未提供该设置的 API，只能网页操作。验收：分享仓库链接时卡片显示自定义图。

> **状态评估（2026-12-15 复核）**：优先级 P1 维持，状态仍为「待网页操作」。本次复核确认该设置无任何 GitHub REST/GraphQL API，且当前会话无 GitHub 登录态（`github.com/settings` 重定向至登录页），无法代码代劳；素材 `docs/assets/social-preview.jpg` 已就绪，仅待人工网页端上传。

### SEO-2 创建 Wiki 首个页面 ｜ P1 ｜ 待网页操作

Wiki 已启用（`has_wiki: true`），但 `.wiki.git` 只有在网页端「Create the first page」后才初始化。步骤：打开 `https://github.com/sutchan/GitHub_Chinese/wiki` → Create the first page → 页面标题 `Home` → 粘贴 `docs/wiki/Home.md` 内容 → Save。之后即可 clone wiki 仓库，把 `docs/wiki/` 下另外三页批量推送。

> **状态评估（2026-12-15 复核）**：优先级 P1 维持，状态仍为「待网页操作」。本次实测 `git ls-remote .../GitHub_Chinese.wiki.git` 返回 `Repository not found`，确认 Wiki 尚未初始化；带凭证推送认证失败、会话无登录态，无法代劳首建。首建后即可按原步骤批量推送 `docs/wiki/` 四页。

---

> **本次复核（2026-12-15）**：逐项重评上述三项未完成任务——均为平台侧手动操作（DNS / GitHub 网页设置），无代码侧 API 可稳定代劳，故保持 Open，并在各条目补充「状态评估」段记录实测依据与残余人工步骤；原 32 条历史进度日志已完整迁移至 [`tasks-done.md`](./tasks-done.md) §3，本清单不再保留已完成条目与进度日志。

> 登记格式：`- [ ] **编号** 任务描述 ｜ 优先级 ｜ 状态`。任务完成后从本清单移除，并在 `docs/tasks-done.md` 补一条交付记录。
