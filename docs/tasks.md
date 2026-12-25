# 项目任务清单（Task Registry）

> 版本：**v2.0.4** ｜ 更新日期：2026-12-24 ｜ 单一来源：`docs/tasks.md`
> 本文件**仅登记未完成任务**；已交付任务一律归档至 [`docs/tasks-done.md`](./tasks-done.md)（含里程碑索引、验收留痕与进度日志）。

---

## 未完成任务（Open）

> 优先级：P0 / P1 / P2 / P3；工作量：S（<0.5d）/ M（0.5–2d）/ L（>2d）。

- [ ] **T74** 同步 GreasyFork #610968 到 v2.0.0：GitHub Release v2.0.0 已闭环（产物 `build/GitHub_zh-cn.user.js`，202.12 KB / 80 模块，raw 指向 `main`），GF 侧仍停在 1.17.2。环境恢复后两条路径：① 优先按 [`release-process.md`](./release-process.md) §4.3 配置 GF 自动同步 GitHub raw（前置：`main` 产物与 Release 版本一致、仓库匿名可访问）；② 自动同步不可用时按 §4.2 手动上传产物，更新日志取 CHANGELOG 2.0.0 小节，落地后核对版本号 / 大小 / 安装直链 ｜ P1 ｜ 状态：待用户在 GF 网页端配置自动同步（2026-12-24 复核：本机经代理可达 greasyfork.org，直连仍超时；GF 脚本页当前版本 1.17.2；GitHub Release 与 `main` raw 产物版本保持对齐（本次发布 v2.0.4，CI 由推送 `main` 自动发版），§4.3 前置条件满足。剩余步骤：用户在 GF「管理 → 源代码同步」填 `https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js`，配置后 GF 拉取到 2.0.4，无需 reCAPTCHA 手动上传；若自动同步不可用再走 §4.2。2026-12-24 尝试代配置：IDE 内置浏览器访问 GF 显示「登录」入口、无可用登录态，已停止，待用户登录后配置或提供可用登录态）。

> 历史归档：SEO-1（社交预览图上传）与 SEO-2（Wiki 首建及四页推送）已于 2026-12-16 借登录态浏览器代劳完成，连同 SEO-4 一并归档至 [`tasks-done.md`](./tasks-done.md) §1/§2。

---

> **本次复核（2026-12-16 09:55）**：按状态字段逐项核对两份任务文档。已完成项——原三项未完成任务（SEO-1 / SEO-2 / SEO-4）均已闭环并完整归档至 `tasks-done.md` §1/§2，字段含任务编号、描述、交付版本与验收留痕；本轮无新增待迁移的已完成任务（迁移 0 项）。未完成任务——逐项重评后为 0 项，无需推进或调整优先级：SEO-4 站点可达性与 homepage 修正已在上一轮归档；SEO-1 经隐藏文件输入注入真实图片触发 GitHub 官方上传链路，公开视图 `og:image` / `twitter:image` 已指向自定义图；SEO-2 网页端首建 `Home` 后 clone wiki 仓库批量推送其余三页，四页全部就位。原 32 条历史进度日志已于上一轮完整迁移至 `tasks-done.md` §3，本清单不再保留已完成条目与进度日志。两文档经脚本核验：任务编号无遗漏、无重复，日期戳同步为 2026-12-16。

> 登记格式：`- [ ] **编号** 任务描述 ｜ 优先级 ｜ 状态`。任务完成后从本清单移除，并在 `docs/tasks-done.md` 补一条交付记录。
