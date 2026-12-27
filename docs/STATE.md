# 项目接力状态（Handoff State）

> 版本：**v2.6.0** ｜ 更新日期：2026-12-27 ｜ 配套：[tasks.md](./tasks.md)（唯一活动任务清单）、[tasks-done.md](./tasks-done.md)（已交付归档）

> 本文件仅记录**当前状态**：上轮做了什么、下一步、已知坑。禁止在此维护任务清单、已完成项或历史进度日志；历史日志归入 `tasks-done.md`。接力执行规则见根目录 [`PROMPT.md`](../PROMPT.md)。

## 上轮完成

- 2026-12-27：精简文档与清理冗余（版本保持 `2.6.0`，无功能改动）：删除 `.tmp/`、`.next/` 与 sync-conflict 文件；移除过时文档（`docs/refactor-plan.md`、`docs/seo-geo.md`、`docs/releases/`、`docs/wiki/`、`docs/code-review/SETUP_GUIDE.md` 与孤儿截图）、遗留数据层脚本（`review-store.cjs` / `merge-into-dictionary.cjs` / `io-dictionary.cjs` / `term-operations.cjs` / `comprehensive-suite.mjs` / `har-import.cjs`）与死代码（`extract-html-text.js`、`extract-shared.js`、`dictionaries/common.js`、`isCollectServiceEnabled`、`setLogLevel`、`translationModule`、`COMMON_PARTS` / `PAGE_PARTS`）；卸载无引用的 `jsdom`、`axe-core`；按 SSOT 精简 `docs/README`、`docs/project`、`docs/architecture`、`docs/STATE` 并清理 `coding-style` / `development` / `collect-service` / `release-process` 等文档中的失效引用；重建产物（110 模块 / 368.82 KB）。
- 2026-12-27：合并悬浮工具为单一悬浮胶囊（`2.6.0`）：右下角语言切换与设置合并为一颗可拖动胶囊，`dragController.js` 在 `window` 上监听指针事件避免内部按钮失焦，同步版本、文档与产物；已由外部会话提交 `322f189` / `fffdfb7` / `b4417a7`，本地领先 `origin/main`（`e238343`，v2.5.1）3 个提交，尚未推送。

## 下一步

1. **T74 剩余人工步骤**：`origin/main` 已更新至 v2.5.1（`e238343`），本机 v2.6.0 已提交为 `322f189` / `fffdfb7` / `b4417a7`，本地领先 3 个提交、尚未推送；待推送 `main` 并确认 raw 产物 `@version 2.6.0` 与 Release v2.6.0 生成后，由用户在 GreasyFork 网页端登录后「管理 → 源代码同步」填写 `https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js`（完整闭环见 `docs/release-process.md` §4.5；GF 无可用登录态，代配置已停止），配置后复核 GF 脚本页版本与安装直链。
2. 按 `docs/tasks.md` 取第一条「未完成且未被阻塞」的任务；只剩待拍板项时停下如实汇报，需用户拍板时用弹窗选项给出 2~4 个互斥方案。

## 已知坑

- 悬浮胶囊容器是整颗拖动柄且含内部按钮：不要对容器调用 `setPointerCapture`（会吞掉内部按钮点击）；拖动期间在 `window` 监听指针事件，并在容器捕获阶段吞掉拖动后的合成 `click`。
- 首页为 `force-dynamic` 以注入 CSP nonce（`x-nonce`）；`script-src` 不能恢复 `'strict-dynamic'`，否则静态资源/内联脚本会被拦截。
- `docs/tasks.md` 只保留未完成任务；完成项与进度日志须完整移入 `docs/tasks-done.md`，禁止两处并存。
- 本机无法直连 `github.com:443` 与 `greasyfork.org`（经本地代理可达）；GF 发布需账号登录态，缺凭据时停下报告，不绕过、不伪造。
- 会话间隙常有外部/并行会话提交或推送；每轮开始必须实查 `git log`、`git status` 与 `package.json` 版本，不依赖旧快照；未经用户明确要求不 commit、不 push。
- 修改后须同步 7 个版本槽位（`node scripts/check-version-consistency.cjs`）并重建 `build/GitHub_zh-cn.user.js`；`docs/STATE.md` 由 `node scripts/check-handoff-state.cjs` 校验版本行、小节、链接与「不重复任务清单」。
- `npm run format:check` 须保持全量通过（作用于 `src/**/*.{js,ts,tsx}` 与 `scripts/**/*.cjs`）。
- `tests/` 不纳入版本库（`.gitignore` 忽略），`package.json` 与 CI 无测试命令；词典基线为 `data/dictionary-baseline.json`（当前 `total=uniqueKeys=2295`），由 `npm run lint:dict` 校验。
- `npm run check:temps`（`scripts/check-tracked-temps.cjs`）拦截 `~syncthing~*`、`*.sync-conflict-*`、`.tmp/` 与 `*.tmp` 被跟踪；仓库名已为 `sutchan/GitHub_CN`，旧名扫描由 `scripts/check-repo-name.cjs` 校验（`CHANGELOG.md`、`docs/tasks-done.md`、`docs/STATE.md` 按历史豁免），用户脚本 `@namespace` 已为新名，旧用户需重装。
- `npm audit --audit-level=high` 当前 0 漏洞；npmmirror 审计端点返回 404，审计需直连官方 registry（清空失效的 `HTTPS_PROXY`/`HTTP_PROXY` 环境变量）。
