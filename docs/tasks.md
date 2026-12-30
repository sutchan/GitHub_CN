# 项目任务清单（Task Registry）

> 版本：**v2.6.1** ｜ 更新日期：2026-12-30 ｜ 单一来源：`docs/tasks.md`
> 本文件**仅登记未完成任务**；已交付任务一律归档至 [`docs/tasks-done.md`](./tasks-done.md)（含里程碑索引、验收留痕与进度日志）。

---

## 未完成任务（Open）

> 优先级：P0 / P1 / P2 / P3；工作量：S（<0.5d）/ M（0.5–2d）/ L（>2d）。

- [ ] **T74** 同步 GreasyFork #610968 到 v2.6.1：将 GF 脚本更新至当前版本 2.6.1。`main` 已推送至 `5119224`（与 `origin/main` 一致）；远端已验证：`v2.6.1` tag 指向 `db8237d`，GitHub Release `v2.6.1` 已发布（资产 `GitHub_zh-cn.user.js` 383627 字节与本地产物一致，另附 `GitHub_zh-cn_v2.6.1.zip`），raw 源 `build/GitHub_zh-cn.user.js` 的 `@version` 为 2.6.1。剩余仅 GF 网页端：登录后按 [`release-process.md`](./release-process.md) §4.5 配置自动同步（源地址 `https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js`），不可用时按 §4.2 手动上传 `build/GitHub_zh-cn.user.js` 并填写 `CHANGELOG.md` 2.6.1 更新日志 ｜ P1 ｜ 状态：待用户登录 GF 网页端完成同步并核对 GF 脚本页版本（2026-12-30 复核；GF 无可用登录态且代理访问 GF 返回 504，代配置已停止；完成标准：GF 脚本页版本为 2.6.1，安装与更新直链可用，核对版本号、大小与安装直链后移出本清单并归档）。

> 登记格式：`- [ ] **编号** 任务描述 ｜ 优先级 ｜ 状态`。任务完成后从本清单移除，并在 `docs/tasks-done.md` 补一条交付记录。
