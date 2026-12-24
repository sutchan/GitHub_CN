# 项目接力状态（Handoff State）

> 版本：**v2.0.3** ｜ 更新日期：2026-12-24 ｜ 配套：[tasks.md](./tasks.md)（唯一活动任务清单）、[tasks-done.md](./tasks-done.md)（已交付归档）

> 本文件仅记录**当前状态**：上轮做了什么、下一步、已知坑。禁止在此维护任务清单、已完成项或历史进度日志；历史日志归入 `tasks-done.md`。接力执行规则见根目录 [`PROMPT.md`](../PROMPT.md)。

## 上轮完成

- 2026-12-24：P0 采集接口修复（`/api/collect` 进程内词典分析、`/api/batch-collect` 无浏览器 fetch 回退、错误文案脱敏）与 P1 SEO / 静态资源（页面级 canonical / Open Graph / Twitter、站点图标 `icon.svg`、`manifest.webmanifest`、关闭导航预取），版本升至 `2.0.3`；283 单测、10 集成测试、Next 构建与门禁通过，版本与文档同步由 `3299182` 发布并与 `origin/main` 一致。
- 2026-12-24：校准根目录 `PROMPT.md` 的实测基线并新建本状态文件，同步 `docs/README.md` 索引（纯文档变更，记入 `CHANGELOG.md [Unreleased]`，不升版本号）。

## 下一步

1. 按 `docs/tasks.md` 取第一条「未完成且未被阻塞」的任务；当前仅剩 **T74**（GreasyFork #610968 同步，GF 仍为 1.17.2，仓库已 2.0.3），2026-12-24 复核确认经代理可达，**待用户选择执行路径**（手动上传 / 配置自动同步 / 暂不推进），不擅自发布。
2. 只剩待拍板项时停下如实汇报，不自行造任务；需用户拍板（技术选型、范围取舍、是否发布等）时用弹窗选项给出 2~4 个互斥方案，等待明确选择。

## 已知坑

- `npm run format:check` 已全量转绿（2026-12-24 清理 47 个历史文件）；后续提交须保持通过，不要回退为局部格式化基线。
- `docs/tasks.md` 只保留未完成任务；完成项与进度日志须完整移入 `docs/tasks-done.md`，禁止两处并存。
- 本机无法直连 `github.com:443` 与 `greasyfork.org`，经本地代理可达（不改 git config）；GF 发布仍需账号登录态与 reCAPTCHA，缺凭据时停下报告，不绕过、不伪造。
- 会话间隙常有外部/并行会话提交或推送；每轮开始必须实查 `git log`、`git status` 与 `package.json` 版本，不依赖旧快照。
- 修改后须按需同步 7 个版本槽位（`node scripts/check-version-consistency.cjs`）并重建 `build/GitHub_zh-cn.user.js`；本文件自身由 `node scripts/check-handoff-state.cjs` 在 CI 校验版本行、小节、链接与「不重复任务清单」；未经用户明确要求不 commit、不 push。
