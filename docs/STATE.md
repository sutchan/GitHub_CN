# 项目接力状态（Handoff State）

> 版本：**v2.6.1** ｜ 更新日期：2026-12-30 ｜ 配套：[tasks.md](./tasks.md)（唯一活动任务清单）、[tasks-done.md](./tasks-done.md)（已交付归档）

> 本文件仅记录**当前状态**：上轮做了什么、下一步、已知坑。禁止在此维护任务清单、已完成项或历史进度日志；历史日志归入 `tasks-done.md`。接力执行规则见根目录 [`PROMPT.md`](../PROMPT.md)。

## 上轮完成

- 2026-12-30：全面审查 P0 + 15 项 P1 修复并升至 `2.6.1`：SSRF DNS 解析与 IP 钉扎（出网 fail-closed）、跨跳 Cookie 剥离、采集服务默认回环与强制令牌、限流活动桶不淘汰；增量批次整句对账、跳过规则收窄（设置页语义 slug 误伤 293→3）、监听清理；采集导出/入库 schema 兼容与 `done.data.terms` 完整下发；配置面板焦点管理/Esc、重置默认三态一致、拖动抑制区分键盘激活、文本对比度 ≥4.5:1；新增 `scripts/collect-tests/` 27 个单测与产物一致性/版本硬门禁。7 槽位一致，产物 111 模块 / 374.64 KB / `@version 2.6.1`。
- 2026-12-27：v2.6.0 合并悬浮胶囊与文档/冗余/死代码清理，已推送 `origin/main`（`540aa29`，本地无领先提交）。

## 下一步

1. **T74 剩余人工步骤**：`main` 已推送至 `db8237d`（与 `origin/main` 一致，本地无领先提交，`v2.6.1` 已推送）；本地可见 `v2.6.0` tag，远端 `v2.6.1` tag / GitHub Release 与 GreasyFork #610968 实际版本**未验证**（本地 `git tag` 列表不能推断远端是否存在）。待用户登录 GF 网页端按 [`release-process.md`](./release-process.md) §4.5 复核 raw 产物 `@version 2.6.1` 与 Release 并配置源代码同步地址 `https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js`（或按 §4.2 手动上传），配置后复核 GF 脚本页版本与安装直链；GF 无可用登录态，代配置已停止。
2. 按 `docs/tasks.md` 取第一条「未完成且未被阻塞」的任务；只剩待拍板项时停下如实汇报，需用户拍板时用弹窗选项给出 2~4 个互斥方案。

## 已知坑

- 悬浮胶囊容器是整颗拖动柄且含内部按钮：不要对容器调用 `setPointerCapture`（会吞掉内部按钮点击）；拖动期间在 `window` 监听指针事件，抑制标记由 50ms 定时器自动复位，捕获阶段只吞 `event.detail > 0` 的合成 `click`（键盘 Enter/Space 的 `detail === 0` 不吞）。
- 首页为 `force-dynamic` 以注入 CSP nonce（`x-nonce`）；`script-src` 不能恢复 `'strict-dynamic'`，否则静态资源/内联脚本会被拦截。
- `docs/tasks.md` 只保留未完成任务；完成项与进度日志须完整移入 `docs/tasks-done.md`，禁止两处并存。
- 本机无法直连 `github.com:443` 与 `greasyfork.org`（经本地代理可达）；GF 发布需账号登录态，缺凭据时停下报告，不绕过、不伪造。
- 会话间隙常有外部/并行会话提交或推送；每轮开始必须实查 `git log`、`git status` 与 `package.json` 版本，不依赖旧快照；未经用户明确要求不 commit、不 push。
- 修改后须同步 7 个版本槽位（`node scripts/check-version-consistency.cjs`）并重建 `build/GitHub_zh-cn.user.js`；`docs/STATE.md` 由 `node scripts/check-handoff-state.cjs` 校验版本行、小节、链接与「不重复任务清单」。
- `npm run format:check` 须保持全量通过（作用于 `src/**/*.{js,ts,tsx}` 与 `scripts/**/*.cjs`）。
- 采集核心单测纳入版本库（`scripts/collect-tests/*.test.cjs`，`npm run test:unit` 27 用例），并经 `npm run validate` 纳入 CI；词典基线为 `data/dictionary-baseline.json`（当前 `total=uniqueKeys=2295`），由 `npm run lint:dict` 校验。
- `npm run check:temps`（`scripts/check-tracked-temps.cjs`）拦截 `~syncthing~*`、`*.sync-conflict-*`、`.tmp/` 与 `*.tmp` 被跟踪；仓库名已为 `sutchan/GitHub_CN`，旧名扫描由 `scripts/check-repo-name.cjs` 校验（`CHANGELOG.md`、`docs/tasks-done.md`、`docs/STATE.md` 按历史豁免），用户脚本 `@namespace` 已为新名，旧用户需重装。
- `npm audit --audit-level=high` 当前 0 漏洞；npmmirror 审计端点返回 404，审计需直连官方 registry（清空失效的 `HTTPS_PROXY`/`HTTP_PROXY` 环境变量）。
