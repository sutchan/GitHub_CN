# 开发流程规范

> 版本：**v2.6.1** ｜ 版本权威源：`package.json`（发布 / 门禁）、`src/userscript/version.js`（构建内联）
> 7 个版本槽位由 `node scripts/check-version-consistency.cjs` 统一校验（清单见 [§8.2](#82-版本同步清单)）。

本文是**分支策略、提交信息、代码审查流程、质量门禁、测试与发布流程的唯一权威正文**。编码风格与命名见 [coding-style.md](./coding-style.md)，文档权威来源分工见 [docs/README.md](./README.md)。

**适用范围**：全部贡献者、维护者与 CI 流水线（`.github/workflows/ci-cd.yml`）。
**约束等级**（定义见 [docs/README.md §1.2](./README.md#12-约束等级)）：§3 分支保护、§4 提交格式、§6 质量门禁、§8 发布清单为**强制**；§5 审查响应 SLA 与 §7 测试编写建议为**推荐**（其中「CI 全绿 + 1 approval」为强制合并前置）；§2 命令表为**参考**，以 `package.json` 的 `scripts` 为准。
**优先级**：冲突时按 [docs/README.md §1.3](./README.md#13-优先级冲突裁决) 裁决；配置文件（CI / ESLint / 门禁脚本）是最终事实来源。

## 目录

- [1. 环境与前置要求](#1-环境与前置要求)
- [2. 命令速查](#2-命令速查)
- [3. 分支管理](#3-分支管理)
- [4. 提交信息格式](#4-提交信息格式)
- [5. 代码审查流程](#5-代码审查流程)
- [6. 质量门禁与 CI](#6-质量门禁与-ci)
- [7. 测试规范](#7-测试规范)
- [8. 版本发布流程](#8-版本发布流程)
- [9. 文档同步义务](#9-文档同步义务)
- [10. 相关文档](#10-相关文档)

---

## 1. 环境与前置要求

| 项 | 要求 | 依据 |
|----|------|------|
| Node.js | `>=26 <27`（26 主版本，Active LTS） | `package.json` 的 `engines.node`；CI 各作业固定 `26` |
| 包管理器 | npm（仓库提供 `package-lock.json`，用 `npm ci` 安装） | CI 各作业 |
| 浏览器 | 系统已安装 Chrome / Edge（可选：批量 URL 采集优先用浏览器渲染，无浏览器自动回退服务端 fetch） | `puppeteer-core` 为可选运行时依赖 |
| Git 钩子 | `npm ci` 触发 `prepare: husky` 安装 `.husky/pre-commit` | 提交前自动执行 `lint-staged` |

```bash
git clone https://github.com/sutchan/GitHub_CN.git
cd GitHub_CN
npm ci
npm run dev        # http://localhost:3000
```

### 1.1 环境变量

完整部署配置见 [deployment.md](./deployment.md) 与 [collect-service.md](./collect-service.md)。

| 变量 | 用途 | 默认 |
|------|------|------|
| `COLLECT_SERVICE_HOST` | 独立采集服务监听地址；绑定非回环地址必须配 `COLLECT_SERVICE_TOKEN`，否则拒绝启动 | `127.0.0.1` |
| `COLLECT_SERVICE_PORT` | 独立采集服务监听端口 | `8787` |
| `COLLECT_SERVICE_URL` | 配置后工作台把采集请求代理到自托管服务并透传 SSE（可选；未配置时无浏览器自动回退服务端 fetch） | 未配置→本地采集 |
| `COLLECT_SERVICE_TOKEN` | 采集服务鉴权密钥；**非回环部署时两端必须配置同一个值** | 未配置→不鉴权（仅回环） |
| `COLLECT_SERVICE_ALLOW_IPS` | 采集服务来源 IP / IPv4 CIDR 白名单（逗号分隔）；不匹配返回 `403` | 未配置→不限制来源 |
| `COLLECT_SERVICE_RATE_LIMIT` / `COLLECT_SERVICE_RATE_WINDOW_MS` | 采集服务每 IP 限流次数与窗口（桶满拒绝新桶） | `30` 次 / `60000` ms |
| `COLLECT_SERVICE_STRICT` | 为 `1` / `true` 时上游代理失败不回退本地，直接透传错误（`502`） | 未配置→失败回退本地 |
| `COLLECT_PINNED_HOSTS` | 浏览器池启动前额外预钉扎的主机名（逗号分隔），供 `--host-resolver-rules` 使用 | 常用 GitHub 主机已内置 |
| `GITHUB_ZH_COOKIES` | 采集服务抓取登录态页面的 cookie JSON 数组（敏感凭据，勿入库） | 未配置 |
| `COLLECT_RATE_LIMIT` / `COLLECT_RATE_WINDOW_MS` | 采集 / 词典接口每 IP 限流次数与窗口 | `30` 次 / `60000` ms |
| `COLLECT_TRUSTED_IP_HEADER` | 仅在可信边缘（Cloudflare / EdgeOne / Nginx）之后设置，如 `cf-connecting-ip`；仅接受单值合法 IP | 未配置→不信任任何代理头 |
| `COLLECT_API_TOKEN` | 配置后 `collect` / `batch-collect` / `dictionary/suggest` 三个 API 路由要求 `Authorization: Bearer <token>`（恒定时间比对）；未配置→不鉴权（仅限流保护） | 未配置→不鉴权 |
| `GHZH_LLM_KEY` | 词典建议的可选 LLM 增强（OpenAI 兼容接口）；无密钥或调用失败均降级跳过，仅走翻译记忆 | 未配置→仅翻译记忆 |
| `NEXT_PUBLIC_SITE_URL` | 覆盖站点绝对地址兜底值（`src/lib/seo/site.ts` 统一读取，用于 `metadataBase`、canonical、OG / Twitter、robots 与 sitemap） | `https://github.appti.cn` |
| `NEXT_PUBLIC_BUILD_ID` | 构建时自动注入的 `yymmddhhmm`（10 位）build 编号，页脚按 `V<版本>· build <编号>` 展示 | 缺失→`createBuildId()` 即时生成 |

---

## 2. 命令速查

下表镜像 `package.json` 的 `scripts`（权威源），**不得使用表中不存在的命令**。

| 命令 | 作用 |
|------|------|
| `npm ci` | 按锁文件安装依赖，并触发 `prepare` 安装 Husky 钩子 |
| `npm run dev` | 启动 Next.js 工作台开发服务器 |
| `npm run build` / `build:web` | 构建 Next.js 工作台（`next build`） |
| `npm run build:userscript` | 构建用户脚本 → `build/GitHub_zh-cn.user.js`（须纳入版本控制） |
| `npm run start` | 启动已构建的 Next.js 生产服务 |
| `npm run lint` / `lint:fix` | ESLint 检查 / 自动修复（`src/ scripts/ server/`） |
| `npm run lint:length` | 行数门禁：所有 js/cjs/mjs/ts/tsx/css 文件 ≤ 200 行 |
| `npm run typecheck` | `tsc --noEmit -p tsconfig.json`（strict 模式） |
| `npm run format` / `format:check` | Prettier 格式化 / 格式校验 |
| `npm run lint:dict` | 词典完整性校验（`scripts/check-dictionary.cjs`） |
| `npm run lint:i18n` | 翻译抽样校验（`scripts/check-translation.cjs`） |
| `npm run test:unit` | 采集核心单测（`scripts/collect-tests/` 的 27 个 `node:test` 用例） |
| `npm run check:artifact` | 产物完整性校验：源码内存重建 + 工作区 / HEAD 产物逐字节比对 + `node --check` + `@version` |
| `npm run validate` | 词典完整性 + 翻译抽样 + `test:unit` + `check:artifact` |
| `npm test` | 质量流水线：`lint` → `lint:length` → `lint:dict` → `lint:i18n` → `test:unit` → `build` |
| `npm run check:temps` | 禁止临时文件（`~syncthing~*`、`*.tmp`、`.tmp/`）被 Git 跟踪 |
| `npm run dict:collect -- <文件>` | 从文本文件采集待翻译词条 |
| `npm run collect-service` | 启动独立采集服务 |
| `npm run clean` | 清理 `build/` `dist/` `coverage/` `.next/` `.tmp/` |
| `npm run clean:tmp` | 清空统一临时目录 `.tmp/`（日志 / 缓存 / 中间产物 / 测试输出） |
| `npm run prepare` | 由 `npm ci` 自动调用（husky），一般不手工执行 |

> 发布前建议额外跑：`npm run typecheck`、`npm run format:check`、`node scripts/check-version-consistency.cjs`、`npm run validate`、`npm run build:userscript`。

---

## 3. 分支管理

### 3.1 分支清单

| 分支 | 用途 | 规则 |
|------|------|------|
| `main` | 唯一稳定发布分支 | 禁止直接 push；必须经 PR + 1 个 approval + CI 全绿后合并 |
| `dev` | 集成分支（仓库仅保留 `main` / `dev` 两条长期分支） | CI 的 push 触发包含它；功能分支合入后先落 `dev`，再经 PR 到 `main`；不得绕过 `main` 保护 |
| `feature/<描述>` | 新功能 | 从 `main`（或 `dev`）创建 |
| `fix/<描述>` | 缺陷修复 | 同上 |
| `refactor/<描述>` | 重构 | 同上 |
| `docs/<描述>` | 文档变更 | 同上 |
| `test/<描述>` / `chore/<描述>` | 测试 / 构建与依赖 | 同上 |
| `hotfix/<描述>` | 紧急生产修复 | 从 `main` 创建，修复后优先 PR 回 `main` |

分支名一律**小写 kebab-case**，禁止中文、下划线与大写。示例：`feature/add-projects-translation`、`fix/dropdown-menu-translation`。

### 3.2 工作流

```
feature/* ──PR──▶ dev ──PR──▶ main
    ▲                 │
    │                 ├─ push main      → CI 全量 + 部署 Pages + 全绿自动发布 Release
    └─ 从 main 创建    ├─ push tag v*    → CI 全量 + 发布 Release（版本须与 package.json 一致）
                      └─ PR 到 main     → CI 全量（不含发布/部署）
```

步骤：
1. 从 `main` 创建功能分支；
2. 在分支上开发并提交（遵循 §4）；
3. 本地跑 `npm test`，必要时补跑 §2 的附加命令；
4. 推送分支，创建 PR 到 `main`，填写 `.github/pull_request_template.md`；
5. 通过 §5 审查与 §6 CI 后，以 **merge commit** 合并（保留提交历史，不做 squash，便于快速回滚）；
6. 删除已合并的功能分支。

---

## 4. 提交信息格式

采用 [Conventional Commits](https://www.conventionalcommits.org/)，**scope 可选**：

```
<type>(<scope>): <description>

[可选正文]

[可选页脚]
```

### 4.1 type（小写，固定 11 类）

| type | 用途 |
|------|------|
| `feat` | 新功能 |
| `fix` | 缺陷修复 |
| `docs` | 文档更新 |
| `style` | 代码风格 / 格式调整（不影响功能） |
| `refactor` | 重构 |
| `perf` | 性能优化 |
| `test` | 测试相关 |
| `chore` | 构建 / 依赖 / 配置变更 |
| `ci` | CI/CD 配置变更 |
| `build` | 构建系统相关变更 |
| `revert` | 回滚提交 |

### 4.2 其余字段

- `scope`：可选，kebab-case，标识模块，如 `userscript`、`translation-core`、`dictionaries`、`collector`、`api-guard`、`docs`。**不得使用 camelCase**。
- `description`：中文、动词开头、≤ 50 字符、无句号结尾。
- 正文：每行 ≤ 72 字符，说明变更原因与影响。
- 页脚：引用 issue（`Closes #123`）、标注破坏性变更，并注明版本号（如 `Version: v2.6.1`）。

### 4.3 示例

```
fix: 修复 SSE 连发请求时按钮提前解锁

旧请求被新请求中断后仍会重置 isProcessing，
导致采集按钮在流未结束时可再次点击。
仅当请求仍是当前活动请求时才解锁。

Closes #123
Version: v2.6.1
```

> `CHANGELOG.md` 小节标题使用 `### Added / Fixed / Changed` 等首字母大写形式（Keep a Changelog 惯例），与提交信息的小写 `type` 用途不同，不冲突。

### 4.4 Git 钩子

`.husky/pre-commit` 执行 `npx lint-staged`：对暂存的 `*.{js,cjs,mjs,ts,tsx}` 依次运行 `eslint --fix` 与 `prettier --write`（配置见 `package.json` 的 `lint-staged`）。钩子失败则提交中止。跳过钩子须在 PR 中说明理由，且 CI 仍会校验格式。

---

## 5. 代码审查流程

细则见 [code-review/PROCESS.md](./code-review/PROCESS.md) 与 [CHECKLIST.md](./code-review/CHECKLIST.md)；本节给出必须遵守的硬性要求。

| 角色 | 职责 |
|------|------|
| Author | 自检清单、跑通 §2 门禁、填写 PR 描述、及时回应评论 |
| Reviewer | 依据 [STANDARDS.md](./code-review/STANDARDS.md) 判定问题，按严重级别标注 |
| Maintainer | 合并、处理争议、维护 `CODEOWNERS` 与分支保护 |

- 所有改动经 PR 进入 `main`；至少 **1 个 approval**；`CODEOWNERS` 默认分配 `@sutandkb`。
- CI 全绿是合并前置条件；审查意见未闭环不得合并。
- 审查响应 SLA：工作日 1 个工作日内首次回应；紧急 `hotfix/*` 优先。
- 合并方式：merge commit（不 squash、不 rebase 已推送分支）。
- PR 描述结构以 `.github/pull_request_template.md` 为准，不在其他文档复制模板。

---

## 6. 质量门禁与 CI

### 6.1 本地质量流水线

`npm test` = `npm run lint` → `npm run lint:length` → `npm run lint:dict` → `npm run lint:i18n` → `npm run test:unit` → `npm run build`。全部通过方可提交 PR。

> 采集核心单测纳入版本库（`scripts/collect-tests/*.test.cjs`，27 个 `node:test` 用例，Node 内置运行器），由 `npm run test:unit` 执行并经 `npm run validate` 纳入 CI 门禁；`npm run validate` 额外执行 `npm run check:artifact`（用户脚本产物完整性校验）。

### 6.2 CI 流水线（`.github/workflows/ci-cd.yml`）

触发条件：`push` 到 `main` / `dev`、推送 `v*` tag、`pull_request` 到 `main`。**workflow 级不设置 `cancel-in-progress: true`**——它会连 `release` 作业一起取消，导致连推 `main` 时已验证版本丢失 Release；`release` 使用独立并发组 `release-<ref>`、`deploy-pages` 使用 `pages` 并发组，二者均为 `cancel-in-progress: false`，排队执行。

| 作业 | 依赖 | 内容 |
|------|------|------|
| `lint` | — | `lint`、`format:check`、`lint:length`、`typecheck`、`check-version-consistency`、`check-handoff-state`、`check-tracked-temps`、`check-prompt-alignment`、`check-repo-name` |
| `build` | `lint` | `next build` → `build:userscript` → `validate`（词典完整性 + 翻译抽样 + 27 个采集单测 + 产物内存重建与 HEAD 逐字节比对 + `node --check` + `@version`）→ 上传用户脚本产物 |
| `security` | `lint` | `npm audit --audit-level=high` |
| `release` | `build`+`security` | **自动发布**：`push main` 且两个检查作业全绿后自动创建 GitHub Release；`push v*` tag 亦可触发（版本须与 `package.json` 一致） |
| `deploy-pages` | `build`+`security` | 仅 `push main`：部署仓库内容到 GitHub Pages（`pages` 并发组不取消在途） |
| `notify` | `build`+`security` | 汇总 `build` / `security` 结果，任一失败即报错 |

- 所有作业固定 Node `26`；`engines.node` 锁定 `26` 主版本（`>=26 <27`，Active LTS），CI 与托管运行时一致。
- **托管平台 Node 版本选择**：Vercel / EdgeOne 等平台的项目 Node 版本须选 `26.x`，与 `engines`、CI 对齐。按平台规则 `engines.node` 优先于项目设置；二者大版本一致时无冲突提示。若平台项目设置被改成其它大版本，部署会出现「项目设置版本不生效、改用 `engines` 指定版本」的告知性警告（构建不阻断），把项目设置改回 `26.x` 即可消除。
- **升降级到新大版本 Node 的前置条件**：先把 CI 各作业 `node-version` 升到目标版本并全绿、`@types/node` 同步升级、本地重装依赖跑通门禁，再放开 `engines` 区间并在平台项目设置选对应大版本；不允许只改平台设置或只改 `engines` 造成运行时与 CI 版本漂移。
- **自动发布**：`release` 作业不依赖手动打 tag——推送到 `main` 且 `build` / `security` 全部成功后自动发布。版本号取自 `package.json` 的 `version`（发布 / 门禁权威源，并经 `check-version-consistency.cjs` 校验 7 槽位一致，含 CHANGELOG 顶部）；发布时在当前 commit 自动创建 `v<版本号>` tag 并上传用户脚本产物与发布包（`GitHub_zh-cn_v<版本号>.zip`）。
- **幂等护栏**：`release` 作业以「`v<版本号>` tag 是否已存在」判断该版本是否已发布——分支 push 时已存在则整体跳过；tag push 时因 tag 必然已存在，跳过已发布判断直接发布。要发布新内容必须按 §8 升级版本号；tag 版本与 `package.json` 不一致直接失败。
- **发布并发安全**：`release` 作业使用独立并发组（`release-<ref>`，不取消在途作业、排队执行），连续推送 `main` 时不会因取消而丢失发布。
- 手工在 GitHub 上创建 Release 不会触发本工作流，也不受其管理，禁止手工创建。
- 产物校验由 `npm run validate` 执行（`scripts/check-dictionary.cjs`、`scripts/check-translation.cjs`、`npm run test:unit`、`npm run check:artifact`）；`build` 作业先构建用户脚本，再由 `check-artifact-integrity.cjs` 在内存按源码重建并与工作区及已提交产物逐字节比对、做 `node --check` 语法校验并核对 `@version`，确保提交产物与源码一致。

---

## 7. 测试规范

> **现状**：采集核心单测纳入版本库，统一放 `scripts/collect-tests/`，共 8 个文件 / 27 个用例，命名 `<模块名>.test.cjs`，由 `npm run test:unit` 执行并经 `npm run validate` 纳入 CI 门禁。测试文件受 `.gitignore` 白名单（`!/scripts/collect-tests/`）放行，正常入库。

- 框架：Node 内置 `node:test` + `node:assert/strict`，不引入 Jest / Vitest；纯函数与外部依赖 mock 优先，禁止真实网络与真实浏览器进入单测。
- 编写要求：用例独立、Mock 外部依赖，禁止真实网络与真实浏览器进入单测；断言边界输入（`null` / `undefined` / 空数组 / 非法 JSON）。
- 覆盖范围：URL 字面量归一化、Cookie 域边界、URL 解析上限、SSE 流解析与取消、错误脱敏、文本归一化与占位符、HTML 提取、浏览器并发信号量；新增安全修复与采集闭环行为应同步补充单测。
- 当前**未设置覆盖率门禁**；不得在文档中声称「发布前覆盖率达标」。
- 合并前门禁为 `npm test` + `npm run typecheck` + `npm run format:check`，CI 全绿方可合并。

---

## 8. 版本发布流程

### 8.1 版本语义（SemVer）

`MAJOR.MINOR.PATCH`：不兼容变更 → MAJOR；向后兼容新增 → MINOR；修复 / 文档 / 重构 / 样式 / 配置 → PATCH。每次改动至少 bump 一次 PATCH。

### 8.2 版本同步清单

**版本权威源分工**：`package.json` 的 `version` 是**发布 / 门禁权威源**（CI 解析发布版本号并以此比对全部槽位）；`src/userscript/version.js` 的 `VERSION` 是**构建内联源**（供 `scripts/build/build.cjs` 写入用户脚本头部与运行时）；7 个槽位由 `node scripts/check-version-consistency.cjs` 统一校验，任一不一致即硬失败。

发版时必须逐项核对以下 7 个槽位：

| # | 槽位 | 说明 |
|---|------|------|
| 1 | `package.json` 的 `version` | 发布 / 门禁权威源 |
| 2 | `package-lock.json` 的 `version` | 锁文件顶层版本 |
| 3 | `package-lock.json` 的 `packages[""].version` | 锁文件根包版本 |
| 4 | `src/userscript/version.js` 的 `VERSION` | 构建内联源 |
| 5 | `CHANGELOG.md` 顶部 `## [x.y.z]` | Release Notes 抽取源 |
| 6 | `README.md`「当前版本：**vx.y.z**」 | 使用者入口展示 |
| 7 | `build/GitHub_zh-cn.user.js` 头部 `// @version` | 已提交产物版本（缺失即硬失败） |

此外同步（不属 7 槽位校验，但须保持口径一致）：

1. `README.md`、`docs/*.md` 顶部版本行，以及用户可见页面 / 组件中的版本展示；
2. `prototype/*.html` 的标题 / 品牌 / 页脚 / 文件头展示位；
3. 代码文件头 `@version`：**仅更新本次实际改动的文件**，未改动文件保持原值，禁止全仓库批量刷写；
4. 重建用户脚本产物：`npm run build:userscript`（产物须纳入版本控制），再跑 `npm run check:artifact` 验证与源码及 HEAD 一致。

`CHANGELOG.md` 中的历史版本号属于历史记录，不得改写；示例文本与占位符 `vX.Y.Z` 不参与批量替换。

### 8.3 CHANGELOG 小节格式

```markdown
## [2.6.1] - 2026-12-30

### Added
- 新增能力

### Fixed
- 修复项

### Changed
- 行为变更

---
```

### 8.4 发布步骤

发布为**全自动**：`main` 分支 CI 全绿后自动创建 GitHub Release，无需手动打 tag。

1. 确认 `main` 为最新，`npm test` 与 §2 附加命令全部通过；
2. 按 §8.2 同步版本、写 CHANGELOG、重建产物并 `npm run check:artifact` 校验，提交（提交信息页脚注明版本号）；
3. 推送 `main`；CI 自动全量检查并部署 Pages；
4. `build` / `security` 两个作业全部成功后，`release` 作业自动执行：解析版本 → `check-version-consistency.cjs` 7 槽位校验 → 幂等护栏（分支 push 时 tag 已存在则跳过）→ 下载 `build` 作业已校验产物 → 抽取 Release Notes → 创建 `v<版本号>` tag 与 GitHub Release；
5. 发布失败时，修复后重新推送 `main` 即可重试（版本未发布过会再次进入发布流程）。

> 各作业执行顺序、GitHub Release 资产、GreasyFork 渠道同步步骤与逐项检查清单，见 [release-process.md](./release-process.md)。

---

## 9. 文档同步义务

改动下列内容时必须同步对应文档（权威来源见 [docs/README.md](./README.md)）：

| 改动 | 必须同步 |
|------|----------|
| npm 脚本、依赖、Node 版本 | 本文 §1、§2；`README.md` 命令表 |
| 目录结构、模块迁移 | `project.md`、`architecture.md`、本文 §2 |
| API 路由、环境变量 | `architecture.md`、`README.md`、本文 §1、`deployment.md` |
| 分支 / 提交 / 审查 / CI | 本文 §3–§6、`.github/` 模板 |
| 编码风格、命名、行数门禁 | `coding-style.md` |
| 原型页面、设计令牌 | `prototype.md` + `prototype/*.html` |
| 任何改动 | `CHANGELOG.md` 新小节；任务状态变化同步 `tasks.md` |

数据型描述（用例数、文件数、产物体积、lint 错误数）须实跑后填写，或标注「以 vX.Y.Z 实测为准」。

---

## 10. 相关文档

- [docs/README.md](./README.md) — 文档索引、SSOT 与术语表
- [coding-style.md](./coding-style.md) — 编码风格与命名
- [architecture.md](./architecture.md) — 架构设计
- [project.md](./project.md) — 项目结构与指标
- [deployment.md](./deployment.md) — 安装部署与采集服务安全配置
- [release-process.md](./release-process.md) — 发版操作手册与 GreasyFork 同步
- [code-review/PROCESS.md](./code-review/PROCESS.md) — 审查流程细则
- [code-review/CHECKLIST.md](./code-review/CHECKLIST.md) — 审查快速清单
- [code-review/STANDARDS.md](./code-review/STANDARDS.md) — 审查判定标准
- [../.github/CONTRIBUTING.md](../.github/CONTRIBUTING.md) — 贡献入口
