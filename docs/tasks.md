# 项目任务清单（Task Registry）

> 版本：**v2.6.0** ｜ 更新日期：2026-12-27 ｜ 单一来源：`docs/tasks.md`
> 本文件**仅登记未完成任务**；已交付任务一律归档至 [`docs/tasks-done.md`](./tasks-done.md)（含里程碑索引、验收留痕与进度日志）。

---

## 未完成任务（Open）

> 优先级：P0 / P1 / P2 / P3；工作量：S（<0.5d）/ M（0.5–2d）/ L（>2d）。

- [ ] **T74** 同步 GreasyFork #610968 到 v2.6.0：将 GF 脚本由 1.17.2 更新至当前版本 2.6.0。首选按 [`release-process.md`](./release-process.md) §4.3 配置自动同步（每版闭环步骤见 §4.5），源地址为 `https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js`（注意：v2.6.0 尚未推送——本地 HEAD 为 `fffdfb7`，本地领先 `origin/main` 14 个提交：`5fdee1c` / `78b4d51` / `430c584` / `7ee4097` / `44b4507` / `bf7104b` / `90246e4` / `dff5d01` / `04b3db2` / `8c7ff36` / `d35e7f2` / `e238343` / `322f189` / `fffdfb7`，工作区另有拖动手势修正、重建产物与文档同步未提交，清单见 `docs/STATE.md`「下一步」；`origin/main`、raw 产物与 Release 仍为 v2.4.4；需先提交并推送 `main`、确认 raw 产物 `@version 2.6.0` 与 Release v2.6.0 生成后再配置 GF 同步）；自动同步不可用时按 §4.2 手动上传 `build/GitHub_zh-cn.user.js` 并填写 `CHANGELOG.md` 2.6.0 更新日志 ｜ P1 ｜ 状态：待提交推送 v2.6.0 且用户登录 GreasyFork 后配置（2026-12-27：GF 脚本页仍为 1.17.2，IDE 内置浏览器无登录态，代配置已停止；完成标准：GF 脚本页版本为 2.6.0，安装与更新直链可用，核对版本号、大小与安装直链后移出本清单并归档）。

> 登记格式：`- [ ] **编号** 任务描述 ｜ 优先级 ｜ 状态`。任务完成后从本清单移除，并在 `docs/tasks-done.md` 补一条交付记录。
