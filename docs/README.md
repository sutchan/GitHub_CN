# 文档索引

> 版本：**v2.6.1** ｜ 版本权威源：`src/userscript/version.js`（`package.json` 为 `scripts/check-version-consistency.cjs` 与 CI 发布读取的权威槽位，7 槽位须一致）

`docs/` 是本项目规范文档的**唯一权威正文**；根目录 `README.md` 面向使用者，`PROMPT.md` 是接力执行指令，`.github/` 存放社区与协作入口。

## 目录

- [1. 规范体系总览](#1-规范体系总览)
- [2. 单一权威来源（SSOT）](#2-单一权威来源ssot)
- [3. 全量文档清单与文档地图](#3-全量文档清单与文档地图)
- [4. 统一术语表](#4-统一术语表)
- [5. 按任务找文档](#5-按任务找文档)
- [6. 文档维护义务](#6-文档维护义务)

## 1. 规范体系总览

### 1.1 适用范围

本规范体系覆盖仓库内全部**源码、配置、文档与工程流程**：

| 范围 | 适用规范 |
|------|----------|
| `src/`、`server/`、`scripts/`（含 `scripts/collect-tests/*.test.cjs`） | 编码风格全部章节（[coding-style.md](./coding-style.md)） |
| `prototype/*.html`（自包含静态原型） | §14 语义化 id、§15 页脚展示、§11 可访问性；其余 JS/CSS 规则参照执行 |
| `docs/`、根 `README.md`、`PROMPT.md`、`.github/` 文档 | 本文件的 SSOT 纪律与 §1.4 文档编写规范 |
| 提交 / 分支 / PR / 审查 / 发版流程 | [development.md](./development.md)、[code-review/PROCESS.md](./code-review/PROCESS.md) |
| `build/` 产物、`node_modules/`、`.next/`、`.tmp/` 生成内容 | **不适用**（构建或工具生成，不手工编辑） |

### 1.2 约束等级

每条规范标注以下等级；未标注时按「推荐」理解：

| 等级 | 含义 | 违反后果 |
|------|------|----------|
| **强制（MUST）** | 必须遵守，无例外或例外须维护者书面批准 | CI／门禁阻断，或 PR 不予合并 |
| **推荐（SHOULD）** | 默认遵守；确有必要可例外，但须在 PR 说明理由 | 审查意见，不自动阻断 |
| **可选（MAY）** | 工具偏好、示例写法，供参考 | 无 |

### 1.3 优先级（冲突裁决）

同一事项出现多份说法时，按以下顺序取用，**就高不就低**：

1. **安全红线与硬门禁**（`coding-style.md` §17、`package.json` scripts、`scripts/check-file-length.cjs`、ESLint/tsconfig 实况）——配置与代码是最终事实来源；
2. **SSOT 正文**（§2 所列权威文件）——规范语义以它为准；
3. **派生清单与模板**（`CHECKLIST.md`、PR / Issue 模板、`tasks-done.md`）——只可引用，不得与 SSOT 冲突；
4. **示例、历史记录与项目记忆**——仅作线索；与仓库内 SSOT 冲突时，以 SSOT 为准并回改线索文件。

> 「文档说 A、代码做 B」时，先改文档（除非代码确有 bug）；「记忆说旧规则、文档说新规则」时，先改记忆。

### 1.4 文档编写规范

| 项 | 约定 |
|----|------|
| 标题层级 | 统一 `#` 文档标题 + `## N. 一级章` + `### N.M 二级节`；目录统一用无编号的 `## 目录`；不使用五级以上标题 |
| 版本行 | 规范类文档首行引用块：`> 版本：**vX.Y.Z** ｜ 版本权威源：\`src/userscript/version.js\``；任务类追加 `｜ 更新日期：YYYY-MM-DD` |
| 章节引用 | 仓库内相对路径 + 章节号，如 `coding-style.md` §15；跨目录须相对跳转（如 `../CHANGELOG.md`） |
| 术语 | 一律使用 §4 统一术语表的标准称谓；旧称仅在历史叙述或产品专名引用中括注 |
| 命令 | 使用反引号；命令清单以 `package.json` 的 `scripts` 为唯一事实来源 |
| 代码块 | 标注语言（`bash` / `json` / `javascript` / `markdown` / `text` / `html`），示例中版本号用 `vX.Y.Z` 占位 |
| 表格 | 三列以内为佳；表头与分隔行格式统一；单元格内路径与代码用反引号 |
| 数据 | 用例数、文件数、体积等须实跑或实时统计；无法稳定时标注「以 vX.Y.Z 实测为准」，禁止硬编码 |

## 2. 单一权威来源（SSOT）

同一主题只允许在一处定义；其他文档、PR 模板、贡献指南一律引用，不再复制正文。发现冲突时按 §1.3 的优先级裁决，并以本表所列权威文件为准。

| 主题 | 权威文件 | 说明 |
|------|----------|------|
| 项目定位、目录结构、量化指标 | [project.md](./project.md) | 指标以 `/overview` 页服务端实时统计为准 |
| 架构、技术选型、数据流 | [architecture.md](./architecture.md) | 两条交付链路（用户脚本 + 词典采集工作台） |
| 编码风格、命名、目录组织、注释、安全红线、临时文件管理 | [coding-style.md](./coding-style.md) | 代码规范的唯一正文；临时文件统一 `.tmp/`（§19） |
| 分支、提交、审查流程、发布、测试、命令表 | [development.md](./development.md) | 流程规范的唯一正文 |
| 发版操作步骤、发布检查清单、GreasyFork 渠道同步 | [release-process.md](./release-process.md) | 派生自 development.md §8 的操作手册 |
| 原型与页面设计 | [prototype.md](./prototype.md) | 原型文件本身在 `prototype/` |
| API 接口契约 | [api.md](./api.md) + [openapi.yaml](./openapi.yaml) | 流式接口、错误码与 OpenAPI 定义 |
| 部署与安装 | [deployment.md](./deployment.md) | 本地 / Node 自托管 / serverless / Pages 与分发 |
| 无浏览器采集（自托管服务）部署与接入 | [collect-service.md](./collect-service.md) | 自托管 `server/collect-service` 的部署、接口、接入与排查 |
| 活动任务清单 | [tasks.md](./tasks.md) | 唯一任务清单（只放未完成/进行中/阻塞项） |
| 接力状态 | [STATE.md](./STATE.md) | 每轮状态 / 下一步 / 已知坑，不维护任务清单或历史日志 |
| 已交付任务归档 | [tasks-done.md](./tasks-done.md) | 已交付任务追溯，归档后只读 |
| 接力执行指令 | [../PROMPT.md](../PROMPT.md) | 唯一执行者每轮流程与验收命令；与 CI 门禁对齐 |
| 代码审查标准 / 清单 / 流程 | 见 §2.1 | 三个文件分工见下表 |
| 版本变更记录 | [../CHANGELOG.md](../CHANGELOG.md) | 历史记录不可篡改；`[Unreleased]` 记纯文档变更 |
| 项目入口与快速上手 | [../README.md](../README.md) | 面向使用者 |
| AI 阅读入口 | [../llms.txt](../llms.txt) | 面向大模型的仓库摘要，派生自本索引与 `README.md` |
| 社区贡献 / 行为 / 安全 / 支持 | 见 §2.2 | `.github/` 只做导航与社区入口说明，不重复规范正文 |
| npm 命令 | `package.json` 的 `scripts` | 命令表由 [development.md §2](./development.md) 镜像 |
| CI 作业 | [../.github/workflows/ci-cd.yml](../.github/workflows/ci-cd.yml) | 文档只描述，不复制 YAML |
| 审查者分配 | `.github/CODEOWNERS` | 文档只描述，不复制配置 |
| PR 描述结构 | [../.github/pull_request_template.md](../.github/pull_request_template.md) | 文档只引用 |

### 2.1 代码审查模块分工

| 文件 | 职责 |
|------|------|
| [code-review/STANDARDS.md](./code-review/STANDARDS.md) | 审查标准（各类问题的判定依据）——审查语义的唯一权威 |
| [code-review/CHECKLIST.md](./code-review/CHECKLIST.md) | 由标准派生的可执行检查清单 |
| [code-review/PROCESS.md](./code-review/PROCESS.md) | 审查角色、流程、SLA、健康度指标 |

### 2.2 社区与协作入口分工

| 文件 | 职责 |
|------|------|
| [../.github/CONTRIBUTING.md](../.github/CONTRIBUTING.md) | 贡献入口与词典词条贡献说明，规范正文指向 `docs/` |
| [../.github/CODE_OF_CONDUCT.md](../.github/CODE_OF_CONDUCT.md) | Contributor Covenant 2.1 中文版行为准则与执行指南 |
| [../.github/SECURITY.md](../.github/SECURITY.md) | 漏洞私下报告渠道与响应承诺 |
| [../.github/SUPPORT.md](../.github/SUPPORT.md) | 用户求助路径与文档导航 |
| [../.github/ISSUE_TEMPLATE/bug_report.md](../.github/ISSUE_TEMPLATE/bug_report.md) | Bug 报告模板（环境信息含用户脚本版本） |
| [../.github/ISSUE_TEMPLATE/feature_request.md](../.github/ISSUE_TEMPLATE/feature_request.md) | 功能请求模板 |
| [../.github/pull_request_template.md](../.github/pull_request_template.md) | PR 描述、测试计划与作者自检清单 |

## 3. 全量文档清单与文档地图

全仓库共 26 份 Markdown 文档 + `docs/openapi.yaml`（接口契约）、`llms.txt`（AI 阅读入口）与 `.github/workflows/ci-cd.yml`（CI 定义）；全部相对链接与配图引用（`docs/assets/social-preview.jpg`）经遍历核查均有效。

### 3.1 根目录（4 项，含非 Markdown 入口）

| 文件 | 定位与 SSOT 角色 |
|------|------------------|
| [../README.md](../README.md) | 使用者入口：核心特性、安装、使用、配置项、FAQ、命令；版本槽位之一 |
| [../CHANGELOG.md](../CHANGELOG.md) | 版本变更记录；`## [2.6.1]` 为 Release Notes 抽取源 |
| [../PROMPT.md](../PROMPT.md) | 接力执行指令、验收命令与已知基线；受 `check-prompt-alignment.cjs` 校验 |
| [../llms.txt](../llms.txt) | 面向大模型的精简仓库说明，派生自 `README.md` 与本索引 |

### 3.2 `docs/`（17 项，含 `openapi.yaml`）

| 文件 | 定位与 SSOT 角色 |
|------|------------------|
| [README.md](./README.md) | 本文件：文档索引、术语表、SSOT 分工、维护义务 |
| [project.md](./project.md) | 项目定位、目录结构与量化指标 SSOT |
| [architecture.md](./architecture.md) | 双链路架构、技术选型与数据流 SSOT |
| [coding-style.md](./coding-style.md) | 编码风格、命名、安全红线与临时文件规范 SSOT |
| [development.md](./development.md) | 开发、审查、测试、发版流程与命令表 SSOT |
| [release-process.md](./release-process.md) | 发版操作步骤、Release / GreasyFork 同步操作手册 |
| [prototype.md](./prototype.md) | 原型与页面设计说明 |
| [api.md](./api.md) | 采集服务流式接口、SSE 事件、错误码与示例 |
| [openapi.yaml](./openapi.yaml) | 采集服务 OpenAPI 契约（与 `api.md` 成对） |
| [deployment.md](./deployment.md) | 工作台部署、用户脚本分发与 Pages 说明 |
| [collect-service.md](./collect-service.md) | 自托管无浏览器采集服务部署、接入与排查 |
| [tasks.md](./tasks.md) | 唯一活动任务清单（当前 T74） |
| [STATE.md](./STATE.md) | 当前接力状态（上轮完成 / 下一步 / 已知坑） |
| [tasks-done.md](./tasks-done.md) | 已交付任务归档与进度日志，归档后只读 |
| [code-review/STANDARDS.md](./code-review/STANDARDS.md) | 审查判定标准 SSOT |
| [code-review/CHECKLIST.md](./code-review/CHECKLIST.md) | 可执行审查清单（派生） |
| [code-review/PROCESS.md](./code-review/PROCESS.md) | 审查角色、流程与 SLA |

### 3.3 `.github/`（8 项，含 CI 定义）

| 文件 | 定位与 SSOT 角色 |
|------|------------------|
| [CONTRIBUTING.md](../.github/CONTRIBUTING.md) | 贡献入口、本地门禁速览与词典词条贡献说明 |
| [CODE_OF_CONDUCT.md](../.github/CODE_OF_CONDUCT.md) | 行为准则与执行阶梯 |
| [SECURITY.md](../.github/SECURITY.md) | 安全漏洞私下报告渠道 |
| [SUPPORT.md](../.github/SUPPORT.md) | 用户支持和求助路径 |
| [ISSUE_TEMPLATE/bug_report.md](../.github/ISSUE_TEMPLATE/bug_report.md) | Bug 报告模板 |
| [ISSUE_TEMPLATE/feature_request.md](../.github/ISSUE_TEMPLATE/feature_request.md) | 功能请求模板 |
| [pull_request_template.md](../.github/pull_request_template.md) | PR 描述与作者自检模板 |
| [workflows/ci-cd.yml](../.github/workflows/ci-cd.yml) | CI 作业定义（唯一事实来源） |

### 3.4 目录与交叉引用

```text
README.md              使用者入口（核心特性 / 安装 / 使用 / 配置项 / 常见问题 / 命令）
CHANGELOG.md           版本变更记录
PROMPT.md              接力执行指令（唯一执行者每轮流程与验收命令）
llms.txt               面向大模型的仓库摘要
docs/
├── README.md          本索引 + 术语表 + SSOT
├── project.md         项目结构与量化指标
├── architecture.md    架构与技术选型
├── coding-style.md    编码规范
├── development.md     开发流程规范
├── release-process.md 发版操作手册：release workflow 机制、GitHub Release / GreasyFork 同步步骤与检查清单
├── api.md             流式接口、错误码与示例（契约见 openapi.yaml）
├── openapi.yaml       OpenAPI 接口契约
├── deployment.md      安装部署指南（本地 / Node / serverless / Pages / 分发）
├── collect-service.md 无浏览器采集自托管部署与接入
├── prototype.md       原型与设计
├── tasks.md           活动任务清单
├── STATE.md           每轮接力状态（上轮完成 / 下一步 / 已知坑）
├── tasks-done.md      已交付任务归档
├── code-review/       审查标准 / 清单 / 流程
└── assets/            文档配图（social-preview.jpg）
data/
└── collect-history.json  采集历史数据（由 scripts/collect-history.cjs 写入）
prototype/             prototype.html / wireframes.html / app.html（自包含静态预览）
.github/               CI、PR / Issue 模板、CODEOWNERS、SECURITY、SUPPORT、CONTRIBUTING、CODE_OF_CONDUCT
```

## 4. 统一术语表

同一概念在所有文档、代码注释、PR 描述中必须使用「标准称谓」；括注内的旧称仅用于解释历史，不得作为主称。

| 标准称谓 | 含义 | 禁止混用 |
|----------|------|----------|
| 用户脚本（Userscript） | `build/GitHub_zh-cn.user.js` 单文件产物，运行于 Tampermonkey 等脚本管理器 | 插件、浏览器扩展、油猴脚本 |
| 词典采集工作台（简称「工作台」） | `src/app` 下的 Next.js 16 App Router 应用 | 采集工具、Next 工作台、字符串采集工作台 |
| 词典 | 中英词条映射数据（`src/dictionaries/`，28 分册，以 `registry.js` 为清单 SSOT） | 词条字典；「词库」仅为页面专名 |
| 词库管理台 | 专名，指 `/dictionary/manage` 页面 | 不得用来泛指词典数据 |
| 词典助手 | 专名，指 `/dictionary` 页面 | — |
| 脚本注入器（ScriptInjector） | 组件 `src/components/ScriptInjector.tsx` | 「探针组件」 |
| 探针脚本（probe script） | 注入器复制到剪贴板、用于采集 GitHub 文本的代码 | 探针注入、ScriptInjector |
| 覆盖率看板 | 专名，指 `/coverage` 页面 | 覆盖率·缺口看板 |
| 质量流水线 | `npm test`（lint → 行数门禁 → 词典/翻译校验 → 27 个 `node:test` 单测 → `next build`） | 完整质量流水线、自动检查 |
| 产物一致性校验 | `npm run validate`（词典完整性 + 翻译抽样 + `test:unit` + `check-artifact` 内存重建逐字节比对与 `node --check`） | 仅词典校验、仅单测 |
| 行数门禁 | `npm run lint:length` | 长度门禁 |
| CI 流水线 | `.github/workflows/ci-cd.yml` 的 6 个作业（lint / build / security / release / deploy-pages / notify） | CI/CD（可泛指，但描述步骤时用全称） |
| 单一版本源 | `src/userscript/version.js` 的 `VERSION`；`package.json` 为 CI 与 `check-version-consistency.cjs` 读取的发布权威槽位 | 版本权威源（仅作为同义注释） |

> **产品专名例外**：用户脚本头部的 `@name`「GitHub 汉化插件（离线词典·不动机翻）」、`@description`、根 `README.md` 标题与页面 brand 文案属于对外产品专名，引用原文时保留原字，不按上表「禁止混用」改写；在说明性文字、Issue、PR 描述中一律使用「用户脚本（Userscript）」。
>
> 大小写与语言：提交信息 `type` 一律小写；`CHANGELOG.md` 小节标题沿用 Keep a Changelog 的 `### Added / Fixed / Changed` 首字母大写形式，二者用途不同，不视为冲突。

## 5. 按任务找文档

| 我要…… | 看哪里 |
|---------|--------|
| 安装并使用用户脚本 | `README.md` §安装说明 |
| 搭建本地开发环境 | `development.md` §1、§2 |
| 新建一个模块 / 决定文件放哪 | `coding-style.md` §1、§2 |
| 确认命名、注释、格式 | `coding-style.md` §2–§4 |
| 提交代码 / 起分支名 / 写 PR | `development.md` §3、§4；`.github/CONTRIBUTING.md` |
| 发起或执行代码审查 | `code-review/PROCESS.md` + `CHECKLIST.md` + `STANDARDS.md` |
| 发版、同步版本号 | `development.md` §8；操作步骤与检查清单见 `release-process.md` |
| 了解 CI 为什么失败 | `development.md` §6 + `.github/workflows/ci-cd.yml` |
| 对接采集 API 或排查错误码 | `api.md` + `openapi.yaml` |
| 部署工作台 / 分发用户脚本 | `deployment.md` |
| 部署 / 接入自托管采集服务 | `collect-service.md` |
| 查看原型与设计令牌 | `prototype.md` + `prototype/*.html` |
| 报告 Bug / 提交功能请求 / 寻求支持 | `.github/ISSUE_TEMPLATE/`、`.github/SUPPORT.md`、`.github/SECURITY.md` |
| 查看当前任务 | `tasks.md` |
| 查看上轮状态与已知坑 | `STATE.md`（接力规则见根目录 `PROMPT.md`） |
| 查看已交付任务追溯 | `tasks-done.md` |

## 6. 文档维护义务

1. **改代码必改文档**：改动公开行为、命令、目录、API、环境变量时，同步对应的 SSOT 文件，并在 `CHANGELOG.md` 新增小节。
2. **版本号**：发版时按 [development.md §8.2](./development.md) 的 7 个版本槽位同步（由 `node scripts/check-version-consistency.cjs` 校验）；代码文件头 `@version` 仅更新**本次实际改动**的文件，禁止全仓库批量刷写。
3. **禁止复制规范正文**：新增文档、PR 模板、Issue 模板时引用 SSOT，不复制提交格式、分支策略、命名规则、审查清单。
4. **数据型描述**：「文件数 / 产物体积 / lint 错误数」等须实跑或实时统计后填写，不得凭记忆手写；无法稳定时标注「以 vX.Y.Z 实测为准」。
