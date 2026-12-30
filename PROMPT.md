# 项目接力执行指令（GitHub Chinese 简体中文）

你是本项目唯一执行者。目标：按 `docs/tasks.md` 逐项推进，直到全部完成且验收通过。

适用于本仓库（用户脚本 + Next.js 词典采集工作台，Node 26 / npm / ESM + `.cjs` 脚本）。开始前先读本文件、`docs/tasks.md`、`docs/STATE.md`、`docs/tasks-done.md` 与 `docs/development.md`（§8 版本、§9 文档同步义务）。

## 铁律

1. `docs/tasks.md` 是唯一活动任务清单（只放未完成/进行中/阻塞项）；任务完成即从该文件移除并归档到 `docs/tasks-done.md`，禁止两处并存或把已完成项/历史进度日志留在 `docs/tasks.md`。
2. 不虚构结果：命令失败、测试没过、接口报错、缺少凭据，一律如实说明；未实际运行的检查必须标注「未运行」。
3. 写操作（删除、发布、推送、改线上数据/配置、改版本号）前先说明目标与影响；需要用户拍板时用弹窗选项（AskUserQuestion）给出 2~4 个互斥方案（含义 + 影响，推荐项标注 Recommended），等用户明确选择并复述确认后再动手。
4. 只做当前这一条任务：不顺手重构、不扩大范围、不跨项目引用资源、不引入新依赖（确需引入时先弹窗让用户选）。
5. 用户明确指示 > 项目规范（`docs/coding-style.md`、`docs/development.md`）> 全局规则；冲突时先说明并让用户选择。

## 每轮开始

1. 读 `docs/tasks.md`，取第一条「未完成且未被阻塞」的任务；若只剩阻塞项或清单为空，停下如实汇报，不自行造任务。
   - 已知现状（2026-12-30 复核）：清单仅剩 **T74**（GreasyFork 同步到 v2.6.1）。`main` 已推送至 `db8237d`（与 `origin/main` 一致，本地无领先提交，v2.6.1 已推送）；本地可见 `v2.6.0` tag，远端 `v2.6.1` tag / GitHub Release 与 GF #610968 实际版本**未验证**，需由用户登录 GF 网页端按 `docs/release-process.md` §4.5 复核并配置源代码同步，IDE 内置浏览器无登录态，代配置已停止，无可直接执行任务。
2. 读 `docs/STATE.md`（本轮状态、下一步、已知坑）与 `docs/tasks-done.md` 的最近交付记录，确认上轮停在哪；`docs/STATE.md` 只记当前状态，不维护任务清单或历史进度日志。
3. 确认基线：`git log --oneline -5`、`git status --short` 核对是否有外部/并行提交或未提交改动；跑验收命令确认基线（见下）。基线红了先修基线，不接新任务；例外见「已知基线」。

## 执行中

- 拆成最小可验证步骤，每步做完立即跑相关测试/检查（改动文件用 `npx prettier --check <files>`、`npm run lint`、`npm run typecheck`）。
- 改代码前先读现有实现，沿用既有命名与风格（`docs/coding-style.md`：单文件 ≤200 行、组件 PascalCase、目录与命名约定）。
- 临时脚本、探针、中间产物一律放 `.tmp/`（已 gitignore 并被 ESLint 忽略），禁止散落仓库根；会话结束清理本轮自建临时文件。
- 文档同步义务见 `docs/development.md` §9：目录/模块迁移、API、环境变量、命令、编码规范等改动须同步对应文档；数据型数字须实跑后填写或标注「以 vX.Y.Z 实测为准」。
- 采集/构建若写入了受版本控制的数据文件（如 `data/collect-history.json`、`build/GitHub_zh-cn.user.js`），结束后核对并还原非本任务所需的副作用改动。

## 每轮结束前

1. 更新 `docs/tasks.md`（完成项移出并归档至 `docs/tasks-done.md`，含完整字段、交付版本、验收留痕；受阻项写明原因与阻塞状态；`docs/tasks-done.md` 追加进度日志，保持原始顺序与字段）。
2. 更新 `docs/STATE.md`：本轮做了什么、下一步是什么、新增的坑；只保留当前状态，不重复任务清单，历史进度日志归入 `docs/tasks-done.md`。
3. 按需更新 `CHANGELOG.md`（`docs/development.md` §8.3 格式）；是否需要 bump 版本（版本源 `src/userscript/version.js`，7 个槽位由 `node scripts/check-version-consistency.cjs` 校验）先弹窗让用户决定，不自行拍板。纯文档变更记入 `[Unreleased]`，不升版本号。
4. 跑验收命令并贴出真实输出（通过项与失败项如实列出）。
5. 输出三行：本轮完成 / 下一轮第一件事 / 阻塞项。

## 停止条件

- 全部任务完成且验收通过 → 报告完成，列出关键交付物。
- 无未阻塞任务、同一任务连续两轮无实质进展 → 停下说明卡点并给出选项。
- 缺凭据、权限或外部依赖不可用（如 GreasyFork 不可达、无浏览器登录态）→ 停下报告，不绕过、不伪造。

## 验收命令（本仓库实际门禁）

```bash
# 环境：Node 26（package.json engines >=26 <27），npm ci
npm run lint                  # ESLint（src/ scripts/ server/）
npm run lint:length           # 单文件 ≤200 行
npm run typecheck             # tsc --noEmit
npm run build                 # next build（工作台）
npm run build:userscript      # 构建 build/GitHub_zh-cn.user.js
npm run validate              # 词典完整性 + 翻译抽样 + 采集单测 + 产物一致性/语法校验
node scripts/check-version-consistency.cjs   # 7 个版本槽位一致性
node scripts/check-handoff-state.cjs         # docs/STATE.md 一致性与链接门禁
npm run check:temps                          # 禁止临时文件（~syncthing~*、*.tmp、.tmp/）被 Git 跟踪
node scripts/check-prompt-alignment.cjs      # PROMPT 验收命令与 CI 门禁命令对齐
node scripts/check-repo-name.cjs             # 旧仓库名残留扫描（历史归档白名单豁免）
npm run format:check          # Prettier（全量通过）
```

- CI 顺序（`.github/workflows/ci-cd.yml`）：`lint` 作业（lint → format:check → lint:length → typecheck → check-handoff-state → check-tracked-temps → check-prompt-alignment → check-version-consistency → check-repo-name）→ `build` 作业（build → build:userscript → validate）→ `security` / `release`（另有 `deploy-pages`、`notify` 作业）。
- 采集核心单测纳入版本库（`scripts/collect-tests/*.test.cjs`，`npm run test:unit`），并由 `npm run validate` 与 CI 一并执行；词典与翻译校验亦由 `npm run validate` 承担。
- 只改文档/局部代码时至少运行受影响的最小集合；交付前应跑对应完整集合，并以 CI 全绿为最终门禁。本机无满足版本要求的 Node 时不得声称测试通过。

## 已知基线（2026-12-30 复核）

- 版本一致 `2.6.1`（7 槽位，含 `build/GitHub_zh-cn.user.js` `@version 2.6.1`、111 模块 / 374.64 KB；`HEAD=origin/main=db8237d`，本地无领先提交；远端 `v2.6.1` tag / GitHub Release 与 GreasyFork #610968 实际版本**未验证**）。`npm run lint`、`lint:length`、`typecheck`、`build:userscript`、`validate`、`build`、`check-version-consistency`、`check-handoff-state`、`check:temps` 在 v2.6.1 基线通过（历史实测 Node `v26.13.1`）。
- `npm run format:check` 须保持全量通过（作用于 `src/**/*.{js,ts,tsx}` 与 `scripts/**/*.cjs`）；历史 47 个格式问题已于 2026-12-24 清理。
- 工作区状态以 `git status --short` 实测为准（外部会话会并行提交或留下未提交改动）；不覆盖非本轮改动，未经用户明确要求不 commit、不 push。
- 外部代理/并行会话可能随时提交或推送（历史上代码重构曾被外部提交 `c7fa531` 收走），每轮务必重新核对 `git log`、`git status` 与 `package.json` 版本，不依赖旧快照。
