# 项目任务清单（Task Registry）

> 版本：**v2.4.1** ｜ 更新日期：2026-12-25 ｜ 单一来源：`docs/tasks.md`
> 本文件**仅登记未完成任务**；已交付任务一律归档至 [`docs/tasks-done.md`](./tasks-done.md)（含里程碑索引、验收留痕与进度日志）。

---

## 未完成任务（Open）

> 优先级：P0 / P1 / P2 / P3；工作量：S（<0.5d）/ M（0.5–2d）/ L（>2d）。

- [ ] **T74** 同步 GreasyFork #610968 到 v2.4.1：将 GF 脚本由 1.17.2 更新至当前版本 2.4.1。首选按 [`release-process.md`](./release-process.md) §4.3 配置自动同步，源地址为 `https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js`（v2.4.1 目前仅本地提交未推送，推送 main 后 raw 产物为 2.4.1，Release v2.4.1 由推送触发 CI 自动发布）；自动同步不可用时按 §4.2 手动上传 `build/GitHub_zh-cn.user.js` 并填写 `CHANGELOG.md` 2.4.1 更新日志 ｜ P1 ｜ 状态：待推送 v2.4.1 并待用户登录 GreasyFork 后配置（2026-12-25：本机直连超时、经代理可达；GF 脚本页当前 1.17.2；origin/main raw 当前为 2.4.0，待推送 v2.4.1 后更新；IDE 内置浏览器访问 GF 显示「登录」、无可用登录态，代配置已停止。完成标准：GF 脚本页版本为 2.4.1，安装与更新直链可用，核对版本号、大小与安装直链后移出本清单并归档）。

> 登记格式：`- [ ] **编号** 任务描述 ｜ 优先级 ｜ 状态`。任务完成后从本清单移除，并在 `docs/tasks-done.md` 补一条交付记录。
