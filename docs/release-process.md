# 发布流程

> 版本：**v2.6.1** ｜ 版本权威源：`package.json`（发布 / 门禁）、`src/userscript/version.js`（构建内联）
> 7 个版本槽位由 `node scripts/check-version-consistency.cjs` 统一校验（清单见 [development.md §8.2](./development.md#82-版本同步清单)）｜ 更新日期：2026-12-30
> 本文是**发版操作手册与检查清单**：说明 CI 自动发布（GitHub Release）的工作机制、产物一致性门禁、外部脚本渠道 GreasyFork 的同步步骤，以及发版前 / 中 / 后的逐项核对清单。版本语义、版本号同步清单、CHANGELOG 格式等规范正文以 [development.md §8](./development.md#8-版本发布流程) 为唯一权威来源，本文不重复定义。

## 目录

- [1. 渠道与产物总览](#1-渠道与产物总览)
- [2. CI release workflow 机制](#2-ci-release-workflow-机制)
  - [2.1 作业流水线](#21-作业流水线)
  - [2.2 `release` 作业执行顺序](#22-release-作业执行顺序)
  - [2.3 关键约束](#23-关键约束)
- [3. 发版操作步骤（GitHub Release）](#3-发版操作步骤github-release)
- [4. GreasyFork 同步步骤](#4-greasyfork-同步步骤)
  - [4.1 平台行为（发布前须知）](#41-平台行为发布前须知)
  - [4.2 手动更新（当前默认方式）](#42-手动更新当前默认方式)
  - [4.3 配置自动同步（可选，建议满足前置条件后再开）](#43-配置自动同步可选建议满足前置条件后再开)
  - [4.4 渠道一致性核对](#44-渠道一致性核对)
  - [4.5 每版同步闭环清单（推送 → CI → raw 校验 → GF 同步 → 归档）](#45-每版同步闭环清单推送--ci--raw-校验--gf-同步--归档)
- [5. 发布检查清单](#5-发布检查清单)
  - [5.1 发版前（分支 / PR 阶段）](#51-发版前分支--pr-阶段)
  - [5.2 发布中（合并 `main` 后）](#52-发布中合并-main-后)
  - [5.3 发布后（渠道与台账）](#53-发布后渠道与台账)
- [6. 故障处理与回滚](#6-故障处理与回滚)
- [7. 相关文档](#7-相关文档)

---

## 1. 渠道与产物总览

本项目对外分发两条渠道，产物同源（均为 `build/GitHub_zh-cn.user.js`）：

| 渠道 | 位置 | 触发方式 | 产物 | 维护状态 |
|------|------|---------|------|---------|
| GitHub Release | 仓库 Releases 页 | CI `release` 作业自动 | 用户脚本单文件 + 发布包 zip | 自动发布，无需手动建 Release |
| GreasyFork | [脚本 #610968](https://greasyfork.org/zh-CN/scripts/610968) | 当前手动上传；可配置自动同步 | 同一用户脚本，GF 托管更新源 | 手动为主，见 §4 |

- **权威产物源**：仓库内 `build/GitHub_zh-cn.user.js`（纳入版本控制）；发布以 Release 页对应版本为准，勿从历史提交直接引用产物。
- **版本一致性**：发版前必须通过 `node scripts/check-version-consistency.cjs`（以 `package.json` 的 `version` 校验 7 个槽位一致，见 [development.md §8.2](./development.md#82-版本同步清单)）。
- **产物一致性门禁**：`npm run validate` 中的 `npm run check:artifact` 在内存中按当前源码重建用户脚本，与工作区产物及 `git show HEAD:build/GitHub_zh-cn.user.js` 逐字节比对，并执行 `node --check` 语法检查与 `@version` 核对；不一致即硬失败，禁止内容漂移的产物进入 Release。
- **发布纪律**：CI 全绿 + 功能完整前不切版本、不打 tag、不发 Release；历史 CHANGELOG 与台账记录不可篡改。

## 2. CI release workflow 机制

工作流文件：`.github/workflows/ci-cd.yml`（文档只描述行为，不复制 YAML）。

### 2.1 作业流水线

| 作业 | 依赖 | 作用 | 触发条件 |
|------|------|------|---------|
| `lint` | — | ESLint、格式检查、行数门禁、类型检查、`check-version-consistency`（含产物存在性）、接力状态 / 临时文件 / PROMPT 对齐 / 旧仓库名门禁 | 全部 CI 触发场景 |
| `build` | `lint` | 构建 Next 站点与用户脚本产物、执行 `npm run validate`（词典完整性 + 翻译抽样 + 27 个采集单测 + 产物内存重建与 HEAD 逐字节比对 + `node --check` + `@version`），上传 `GitHub_zh-cn.user.js` 构件 | 全部 CI 触发场景 |
| `security` | `lint` | `npm audit --audit-level=high` 安全审计 | 全部 CI 触发场景 |
| `release` | `build`、`security` | 解析版本 → 7 槽位校验 → 幂等护栏 → 复用已校验产物 → 抽取 Release Notes → 组装发布包 → 创建 GitHub Release | `push main` 或 `push v*` tag |
| `deploy-pages` | `build`、`security` | 把整个仓库部署到 GitHub Pages | `push main` |
| `notify` | `build`、`security` | 汇总检查作业结果，有失败则非零退出 | `always()` |

### 2.2 `release` 作业执行顺序

1. **解析版本号**：取 `package.json` 的 `version`；若由 `v*` tag 触发，校验 tag 版本与 `package.json` 一致，不一致直接失败。
2. **版本一致性校验**：运行 `node scripts/check-version-consistency.cjs`，确认 7 个槽位一致（含 `build/GitHub_zh-cn.user.js` `@version`；产物缺失即硬失败）。
3. **幂等护栏**：
   - `v*` tag 触发：该 tag 必然已存在（正是触发事件），跳过已发布判断，直接发布；
   - `main` 推送触发：若 `v<版本号>` tag 已存在则整体跳过（避免重复发布）；要发新内容必须先 bump 版本号。
4. **下载已校验产物**：复用 `build` 作业上传的用户脚本构件（已通过 `npm run validate` 与 `npm run check:artifact`），不二次构建（避免非确定性差异）。
5. **抽取 Release Notes**：`scripts/extract-release-notes.cjs v<版本号>` 从 `CHANGELOG.md` 对应版本段落生成 `.tmp/release-notes.md`。
6. **组装发布包**：`zip` 打包用户脚本 + `README.md` + `LICENSE` 为 `GitHub_zh-cn_v<版本号>.zip`。
7. **创建 Release**：`softprops/action-gh-release` 在当前 commit 自动创建 `v<版本号>` tag，上传用户脚本与 zip，正文取 Release Notes。

### 2.3 关键约束

- **并发安全**：workflow 级不设置 `cancel-in-progress: true`（避免连推 `main` 时取消在途 `release` 作业导致丢发布）；`release` 作业使用独立并发组 `release-<ref>`，`deploy-pages` 使用 `pages` 组，均 `cancel-in-progress: false`，排队执行。
- **禁止手工建 Release**：在 GitHub 网页手工创建的 Release 不经过本工作流、不受其管理；发版一律走 CI 自动发布。
- **tag 一致性**：tag 版本必须与 `package.json` 一致，否则 `release` 作业失败。
- **Node 版本**：所有作业固定 Node `26`，与 `engines.node`（`>=26 <27`）、托管平台设置一致。

## 3. 发版操作步骤（GitHub Release）

> 版本号同步、CHANGELOG 小节格式见 [development.md §8.2 / §8.3](./development.md#82-版本同步清单)；本步骤只描述操作顺序。

1. 从 `main` 建功能分支，完成改动并通过本地门禁（清单见 §5.1）。
2. 按 [development.md §8.2](./development.md#82-版本同步清单) 逐项同步版本号，补写 `CHANGELOG.md` 新小节，重建用户脚本产物（`npm run build:userscript`）并通过 `npm run check:artifact`，再提交（提交信息页脚注明版本号）。
3. 推送功能分支并发起 PR → `main`；满足分支保护要求（1 approval + CI 全绿）后合并到 `main`。
4. `main` 推送触发 CI：`lint` / `build` / `security` 检查作业全部通过后，`release` 作业自动创建 `v<版本号>` tag 与 GitHub Release，`deploy-pages` 同步更新 Pages。（仓库无 `integration` 作业。）
5. 发布失败时：定位失败作业日志，修复后重新推送 `main` 重试；版本未发布过时会再次进入发布流程。
6. 发布落地后，按 §4 同步 GreasyFork，并在台账（`docs/tasks-done.md`）与 `CHANGELOG.md` 记录。

## 4. GreasyFork 同步步骤

脚本托管在 GreasyFork：<https://greasyfork.org/zh-CN/scripts/610968>（作者账号 SutCN）。GF 是面向脚本管理器的分发渠道，不参与用户脚本运行时逻辑。

### 4.1 平台行为（发布前须知）

- GF 以自身 `update.greasyfork.org` 域名托管更新源；上传后脚本自带的 `@updateURL` / `@downloadURL` 在托管代码中会被替换移除，属平台正常行为，避免双重更新源冲突。
- 脚本代码必须可读、不得混淆或压缩；描述须准确反映功能；成人内容须主动标记（本脚本不涉及）。
- 元数据（名称、描述、许可、`@match`）从脚本 UserScript 头解析；附加信息支持 Markdown。

### 4.2 手动更新（当前默认方式）

1. 登录 GF 账号，进入脚本页 → 「更新」（`/scripts/610968/versions/new`）。
2. 上传或粘贴新版本 `build/GitHub_zh-cn.user.js` 源码；核对解析出的名称、版本号（`@version`）、描述与仓库一致。
3. 核对 / 更新附加信息（Markdown 介绍）与截图（最多 5 张，PNG / JPEG / GIF / WebP，单张 ≤ 1 MB）；无变更可保留上一版。
4. 语言选「汉语 (中国) (zh-CN)」；确认未误标成人内容。
5. 通过 reCAPTCHA 后点「发布脚本」；落地脚本页后核对版本号、大小、截图、安装直链。

### 4.3 配置自动同步（可选，建议满足前置条件后再开）

在脚本「管理 → 源代码同步」填写 GitHub raw 安装链接，同步方式选「自动」，GF 会定期拉取上游并同步版本。前置条件：

- `main` 已合并，仓库 raw 产物就是待发布版本（避免 GF 拉到落后于 Release 的旧版）；
- raw 链接指向的产物版本号与 GitHub Release 一致；
- 上游仓库可被 GF 匿名访问。

> 在 `main` 合并、产物与 Release 一致之前，保持「手动」同步，不要提前开启自动同步。

### 4.4 渠道一致性核对

每次发版后，GF 脚本页的版本号、功能描述、截图应与 GitHub Release 及仓库 README 一致；若 GF 自动同步未及时拉取，手动触发一次检查或按 §4.2 上传。

### 4.5 每版同步闭环清单（推送 → CI → raw 校验 → GF 同步 → 归档）

适用于每次推送 `main` 后的 GreasyFork 同步（如 T74 类任务），按顺序执行并留存证据：

1. **推送 `main`**：经本机代理推送待发布提交（用 `git log --oneline origin/main..HEAD` 核对提交清单与目标版本号），推送后确认 `git rev-parse origin/main` 与本地 `HEAD` 一致。
2. **等待 CI `release`**：`lint` → `build` → `security` → `release` 依次通过；核对 `v<版本号>` tag 已创建、GitHub Release 正文与 `CHANGELOG.md` 对应段落一致、资产含 `GitHub_zh-cn.user.js` 与 `GitHub_zh-cn_v<版本号>.zip`。
3. **校验远端 raw 产物**：`curl -x <代理> -L https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js` 头部 `@version` 等于目标版本，且与本地 `build/GitHub_zh-cn.user.js` 大小一致（不得以旧缓存或历史提交产物为准）。
4. **GreasyFork 同步**：登录 GF 账号，进入脚本 #610968「管理 → 源代码同步」，源地址填写 `https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js`，同步方式选「自动」（前置条件见 §4.3，`main` 未推送前保持「手动」）；自动同步不可用或需立即生效时，按 §4.2 手动上传本地 `build/GitHub_zh-cn.user.js`。
5. **复核与归档**：GF 脚本页版本号等于目标版本，`update.greasyfork.org` 安装直链可下载且版本、大小与仓库产物一致；在 `docs/tasks-done.md` 记录交付（日期、版本、验证结果），并从 `docs/tasks.md` 移除对应任务。

## 5. 发布检查清单

### 5.1 发版前（分支 / PR 阶段）

- [ ] 版本号 7 槽位一致：`node scripts/check-version-consistency.cjs` 退出 0
- [ ] `CHANGELOG.md` 已新增对应版本小节，Release Notes 可被 `extract-release-notes.cjs` 抽取
- [ ] 本地门禁全绿：`npm run lint`、`npm run format:check`、`npm run lint:length`、`npm run typecheck`、`npm test`、`npm run validate`、`npm run check:artifact`、`npm run test:unit`、`node scripts/check-handoff-state.cjs`、`npm run check:temps`、`node scripts/check-prompt-alignment.cjs`、`node scripts/check-repo-name.cjs`
- [ ] 词典校验通过：`npm run lint:dict`、`npm run lint:i18n`（唯一键数、翻译抽样与基线一致）
- [ ] 用户脚本产物已重建：`npm run build:userscript`，`build/GitHub_zh-cn.user.js` 已纳入版本控制且与源码及 HEAD 逐字节一致、通过 `node --check`
- [ ] 锁文件随依赖变更一并入库；未擅自把仓库改为公开
- [ ] PR → `main`，满足 1 approval，CI 各检查作业全绿

### 5.2 发布中（合并 `main` 后）

- [ ] `release` 作业触发：版本解析与 tag 一致、7 槽位校验通过、幂等护栏通过、Notes 抽取成功
- [ ] GitHub Release 已创建，tag 为 `v<版本号>`，正文与 `CHANGELOG.md` 对应段落一致
- [ ] Release 资产包含用户脚本单文件与 `GitHub_zh-cn_v<版本号>.zip`
- [ ] `deploy-pages` 作业成功（Pages 静态站点更新）
- [ ] `notify` 作业汇总 `build` / `security` 结果并全部成功

### 5.3 发布后（渠道与台账）

- [ ] GitHub Release 页版本号、Release Notes、下载资产正确
- [ ] GreasyFork 已同步到同版本（手动上传完成，或确认自动同步拉取到最新版）
- [ ] GF 脚本页版本号、描述、截图与仓库 README 一致；安装直链可正常下载
- [ ] 台账 `docs/tasks-done.md` 记录本次发布；`docs/tasks.md` 收尾对应任务
- [ ] 仓库 README / 文档顶部版本行与本次版本一致

## 6. 故障处理与回滚

- **CI 检查作业失败**：按 `lint` / `build` / `security` 作业日志定位；`build` 的 `npm run validate` 失败时重点看产物一致性（`npm run check:artifact`）、采集单测（`npm run test:unit`）与词典/翻译校验。修复后重推 `main`，版本未发布过时 `release` 会再次进入流程。
- **产物一致性失败**：工作区或 HEAD 的 `build/GitHub_zh-cn.user.js` 与当前源码重建结果不一致时，先运行 `npm run build:userscript` 重建并提交，再重跑 `npm run check:artifact`；脚本为只读门禁，不会自动改写产物。
- **`release` 判定版本已发布而跳过**：说明 `v<版本号>` tag 已存在；若需重新发布，按 [development.md §8.1](./development.md#81-版本语义semver) bump 版本号，不要复用旧 tag。
- **Release Notes 抽取失败**：`CHANGELOG.md` 缺少对应 `## [x.y.z]` 段落或边界格式有误，补齐后重推。
- **GreasyFork 版本落后**：按 §4.2 手动上传当前 Release 产物；若开了自动同步，检查上游 raw 链接可访问性与版本一致性。
- **版本回滚**：服务器 / 使用者按 [deployment.md §10](./deployment.md#10-升级与回滚) 检出目标 tag 重新部署；GF 可在脚本「历史」中回退到旧版本。词典随仓库，无独立数据迁移。

## 7. 相关文档

- [development.md §8](./development.md#8-版本发布流程) — 版本语义、版本同步清单、CHANGELOG 格式（规范正文）
- [development.md §6](./development.md#6-质量门禁与-ci) — 质量门禁与 CI 流水线
- [deployment.md §8](./deployment.md#8-用户脚本分发) — 用户脚本分发渠道与产物校验
- [CHANGELOG.md](../CHANGELOG.md) — 版本变更记录与 Release Notes 抽取源
- [architecture.md](./architecture.md) — 两条交付链路（用户脚本 + 工作台）
