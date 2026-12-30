# 代码风格规范

> 版本：**v2.6.1** ｜ 版本权威源：`src/userscript/version.js`

本文是**编码风格、命名约定、目录组织、注释、错误处理、日志、React / TypeScript、API 路由、CSS、可访问性与安全红线的唯一权威正文**。数值型约束（行数、参数、复杂度）以 `eslint/rules/*.js` 与 `scripts/check-file-length.cjs` 的实际配置为准，本文如实转述；两者冲突时以配置文件为准并回改本文。流程类规范见 [development.md](./development.md)；自托管采集服务配置与边界见 [collect-service.md](./collect-service.md)。

适用范围、约束等级与优先级定义见 [docs/README.md §1](./README.md)；下表给出本章节的落地速查（「强制」违反即阻断合并，「推荐」例外须在 PR 说明）：

| 章节 | 等级 | 适用范围 | 约束要点 / 例外 |
|------|------|----------|-----------------|
| §1 目录组织、§2 命名约定 | 推荐 | `src/`、`server/`、`scripts/` | 历史路径保留；**新增**文件必须遵循 |
| §3 格式化与 Lint、§13 行数与拆分 | 强制 | `.js/.cjs/.mjs/.ts/.tsx/.css` | CI 门禁阻断；`.md` 与原型 HTML 不适用行数门禁 |
| §4 注释规范 | 推荐（文件头 `@version` 为强制） | 源代码文件 | 文件头版本号仅随实际改动更新 |
| §5 import、§6 错误处理与日志、§7 异步、§8 TS/React、§9 API、§10 CSS、§11 a11y、§12 性能 | 推荐；其中 §6.2 日志脱敏、§9 鉴权/SSRF 为**强制** | 对应技术域 | 外部请求与用户可控输入无例外 |
| §14 语义化 id、§15 页脚版本信息 | 强制 | UI 组件与 `prototype/*.html` | id 一律 kebab-case；页脚格式恒定不可手写 |
| §16 依赖引入 | 推荐 | `package.json` | 新增运行时依赖须在 PR 说明用途与体积 |
| §17 安全红线 | 强制 | 全仓 | 违反阻断合并，无例外 |
| §18 工具使用 | 参考 | 命令清单 | 以 `package.json` 的 `scripts` 为准 |
| §19 临时文件管理 | 强制 | 全仓瞬时产物 | 一律 `.tmp/`；持久产物例外见 §19 |

## 目录

- [1. 目录组织](#1-目录组织)
- [2. 命名约定](#2-命名约定)
- [3. 格式化与 Lint](#3-格式化与-lint)
- [4. 注释规范](#4-注释规范)
- [5. import 与模块组织](#5-import-与模块组织)
- [6. 错误处理与日志](#6-错误处理与日志)
- [7. 异步编程](#7-异步编程)
- [8. TypeScript 与 React](#8-typescript-与-react)
- [9. API 路由规范](#9-api-路由规范)
- [10. CSS 组织](#10-css-组织)
- [11. 可访问性](#11-可访问性)
- [12. 性能预算](#12-性能预算)
- [13. 文件行数与拆分](#13-文件行数与拆分)
- [14. 语义化 id](#14-语义化-id)
- [15. 页脚版本信息](#15-页脚版本信息)
- [16. 依赖引入](#16-依赖引入)
- [17. 安全红线](#17-安全红线)
- [18. 工具使用](#18-工具使用)
- [19. 临时文件管理](#19-临时文件管理)
- [20. 词典归属规则](#20-词典归属规则)
- [21. 分层与依赖方向（userscript）](#21-分层与依赖方向userscript)

---

## 1. 目录组织

### 1.1 顶层结构

```
src/                        应用与脚本源码
├── app/                    词典采集工作台（Next.js 16 App Router）
│   ├── api/                API 路由（collect / batch-collect / dictionary/suggest）
│   ├── coverage/           覆盖率看板页
│   ├── dictionary/         词典助手页 + dictionary/manage 词库管理台
│   ├── overview/           量化指标页
│   ├── styles/             工作台样式（模块化 CSS，见 §10）
│   ├── layout.tsx / page.tsx / proxy 级错误与加载文件
│   └── robots.ts / sitemap.ts
├── components/             工作台组件（服务端外壳 + 'use client' 客户端岛）
├── hooks/                  工作台状态 Hook（useCollector 等）
├── lib/                    工作台服务端逻辑（collect/ 采集内核、dictionary/ 词典与指标、http/ 守卫与 SSE；共享 build-id / temp-paths / download-json）
├── dictionaries/           翻译词典（registry 分册清单 + common[+common/ 分册] + explore + settings* 页面分册）
├── types/                  类型声明（如 puppeteer-core.d.ts）
├── userscript/             用户脚本引擎（见 1.2）
├── utils/                  双端共用工具（string/、tools/ 分片 + entryRules.js 词条口径）
└── proxy.ts                安全响应头（Next 16 取代 middleware）
prototype/                  高保真原型（自包含 HTML，内联 JS/CSS，不参与 lint 与构建）
scripts/                    构建依赖图、行数门禁、版本一致性、词典采集工具链（.cjs）
scripts/build/              用户脚本构建器（入口 src/userscript/main/index.js）
server/collect-service/     独立采集服务（自托管 Node 服务）
build/                      用户脚本构建产物（纳入版本控制）
data/                       运行期生成数据（collect-history.json，纳入版本控制）
docs/                       规范文档唯一权威正文
```

### 1.2 用户脚本引擎（src/userscript/）

```
userscript/
├── main/                   入口与生命周期编排（index.js、lifecycle.js）
├── core/                   基础设施（LRU 缓存、错误处理、Trie、页面生命周期）
├── translation-core/       翻译核心（词典管理、元素翻译、部分匹配、性能监控）
├── page-monitor/           页面监控（DOM / 路径监听）
├── ui/                     配置面板（configUI/ 门面 index.js + store/renderer/bootstrap 分片）
│   └── styles/configUI/    样式门面 index.js + base/buttons/components 分片
├── config/                 全局配置与配置分片
├── versionChecker/         版本更新检查
├── updateNotification/     更新通知 UI
├── version.js              单一版本源（VERSION）
└── versionUtils.js         版本工具
```

**门面约定（强制）**：一个域拆分为多个文件时，必须收敛在同名目录内，且门面固定命名为 `index.js`；
配置命名 `config.js`、常量命名 `constants.js`。禁止「门面文件在目录外 + 同名目录」（如门面 `foo.js` 与 `foo/` 目录并存）
以及纯转发的中间层（如只做 re-export 的 `foo.utils.js`）。跨模块只允许 import 门面或明确的具体分片。

### 1.3 新文件归属

| 要放的东西 | 放哪里 |
|-----------|--------|
| 页面 / 路由 / API | `src/app/<segment>/page.tsx`、`route.ts` |
| 跨页 UI 组件 | `src/components/`（复杂组件再建同名子目录） |
| 客户端状态 Hook | `src/hooks/` |
| 仅服务端业务逻辑 | `src/lib/` |
| 双端通用纯函数 | `src/utils/`（超 200 行拆 `string/`、`tools/` 子目录） |
| 用户脚本功能模块 | `src/userscript/<域>/`，并保证从 `main/index.js` **可达**（构建器按依赖图打包，未被入口引用的模块不会进入产物，如 `src/utils/logger.js`） |
| 词典数据 | `src/dictionaries/` |
| 测试 | `scripts/collect-tests/`（`<模块名>.test.cjs`，Node `node:test`；27 个用例 / 8 个文件，见 [development.md §7](./development.md#7-测试规范)） |
| 一次性运维脚本 | `scripts/*.cjs`（CommonJS） |

---

## 2. 命名约定

| 对象 | 规则 | 示例 |
|------|------|------|
| 目录 | kebab-case；`src/userscript/` 既有 camelCase 目录（`configUI/`、`errorHandler/`、`updateNotification/`、`versionChecker/`）冻结为历史例外，新建目录一律 kebab-case | `translation-core/`、`collect-service/` |
| `src/userscript/`、`src/utils/` 文件 | camelCase | `dictionaryManager.js`、`string/regex.js` |
| `src/lib/` 文件 | kebab-case | `api-guard.ts`、`sse-stream.ts` |
| `src/app/` 路由与特殊文件 | Next 约定小写 | `page.tsx`、`route.ts`、`layout.tsx`、`not-found.tsx` |
| 组件文件与导出 | PascalCase | `ScriptInjector.tsx`、`DataCenter.tsx` |
| Hook | `use` 前缀 camelCase | `useCollector.ts` |
| 类 / 接口 / 类型 | PascalCase | `ErrorHandler`、`CollectErrorCode` |
| 变量 / 函数 | camelCase，动词开头（get/set/is/has/handle/init…） | `findAllMatches()` |
| 常量 | UPPER_SNAKE_CASE | `MAX_COLLECT_URLS`、`MIN_BUNDLE_SIZE` |
| 布尔值 | `is` / `has` / `can` 前缀 | `isLoaded`、`canProceed` |
| CSS 类 | kebab-case | `.collector-topbar` |
| 语义化 id | kebab-case（见 §14） | `data-center-input` |
| 测试文件 | `<模块名>.test.cjs`（见 [development.md §7](./development.md#7-测试规范)） | `url-guard.test.cjs` |
| 分支名 | kebab-case（见 development.md §3） | `feature/add-projects-translation` |

私有成员以下划线前缀仅为标识（可选）；ESLint 忽略 `_` 开头的未用变量 / 参数 / 捕获错误。

---

## 3. 格式化与 Lint

### 3.1 Prettier（权威配置内嵌于 `package.json` 的 `"prettier"` 字段，无独立 `.prettierrc`）

```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "useTabs": false,
  "trailingComma": "all",
  "bracketSpacing": true,
  "arrowParens": "always",
  "printWidth": 100,
  "endOfLine": "lf",
  "quoteProps": "as-needed",
  "jsxSingleQuote": true
}
```

### 3.2 ESLint（flat config：`eslint.config.js` 组装 `eslint/rules/{core,bestPractices,quality}.js`）

格式化规则全部交由 Prettier，ESLint 只管质量与安全。关键规则（实际值）：

| 规则 | 级别 | 值 |
|------|------|-----|
| `max-lines-per-function` | warn | **150**（忽略空行与注释） |
| `max-params` | warn | **5** |
| `complexity` | warn | **30** |
| `eqeqeq` | error | `always`，`null` 比较例外 |
| `curly` | error | `multi-line`（**单行 if 允许省略大括号，多行必须加大括号且与条件同行**） |
| `no-var` / `prefer-const` | error | 必须用 `const`，可变的用 `let` |
| `no-debugger` | error | 禁止 |
| `no-console` | warn | 允许 `log` / `warn` / `error`（日志约定见 §6） |
| `no-throw-literal` / `prefer-promise-reject-errors` | error | 只抛 `Error` 对象 |
| `no-return-await` / `no-async-promise-executor` | error | — |
| `no-eval` / `no-implied-eval` / `no-script-url` | error | 防代码注入 |
| `no-unused-vars` | warn | `_` 前缀豁免 |
| `.ts/.tsx` | — | `no-undef` / `no-unused-vars` 等交由 `tsc`（strict）处理 |

> 行数门禁独立于 ESLint：`scripts/check-file-length.cjs`（见 §13）。

### 3.3 代码结构

- 行宽 ≤ 100（Prettier 自动换行）。
- 文件末尾留空行（LF）。
- 函数 / 逻辑块之间留空行。
- 多行结构必须尾随逗号；数组括号内无多余空格。

---

## 4. 注释规范

### 4.1 文件头注释

每个源代码文件必须包含文件头注释（实际项目格式）：

```javascript
/**
 * GitHub Chinese 简体中文主入口
 * @file src/userscript/main/index.js
 * @version 1.13.24
 * @date 2026-11-04
 * @author Sut
 * @description 整合所有模块并初始化脚本
 */
```

> `@version` 仅在文件**实际被改动**时同步为当前发布版本；未改动文件保持原值，**禁止全仓库批量刷写**（发布清单见 [development.md §8](./development.md)）。

### 4.2 函数 / 方法注释

导出函数与复杂函数使用 JSDoc：功能描述、`@param`、`@returns`，必要时 `@throws`。

```javascript
/**
 * 节流函数，用于限制高频操作的执行频率
 * @param {Function} func - 要节流的函数
 * @param {number} limit - 限制时间（毫秒）
 * @param {Object} [options] - 配置项
 * @param {boolean} [options.leading=true] - 是否在开始时执行
 * @returns {Function} 节流后的函数
 */
```

### 4.3 内联注释

- 使用 `//`，注释解释「为什么」而非「做什么」。
- 关键逻辑必须有中文注释；注释与代码之间留一个空格。
- TODO 格式：`// TODO: 描述` 或 `// TODO(作者): 日期 描述`。

---

## 5. import 与模块组织

### 5.1 import 顺序

1. Node 内置模块（`node:fs`、`node:path`…）
2. 第三方依赖（`next`、`react`、`ws`…）
3. 别名导入：工作台 TS/TSX 使用 `@/*`（`tsconfig.json` 的 `paths`，指向 `src/*`）
4. 相对路径导入（`./`、`../`）

分组之间留一个空行；组内按字母序不作强制。

### 5.2 扩展名与边界

- ESM 源码显式写扩展名（`.js` / `.mjs`）；CommonJS 工具脚本（`scripts/*.cjs`）用 `require`。
- **用户脚本侧（`src/userscript/`、`src/utils/`）只用相对路径导入**——构建器从 `src/userscript/main/index.js` 递归解析依赖图，`@/*` 别名在产物中不可用。
- 禁止循环依赖：发现 `a → b → a` 时抽取公共模块下沉到更底层目录。
- 一个文件一个主要功能 / 类；文件内顺序：import → 常量 → 工具函数 → 主功能 → 导出。

---

## 6. 错误处理与日志

### 6.1 错误处理

- 可能抛错的调用必须 `try-catch` 包裹；捕获后要么处理（降级返回 `null` / 默认值 / 兜底 UI），要么**带上上下文重新抛出**，禁止吞错。
- 用户脚本侧统一走 `ErrorHandler.handleError(描述, error, 类型)`（`src/userscript/core/`）。
- 工作台侧捕获 `unknown` 后用 `describeError(error): string` 归一化为消息（见 §8）。
- 错误码集中定义并冻结：`src/lib/collect/collect-codes.js` 的 `CollectErrorCode`（覆盖超时、SSRF、浏览器不可用等关键场景，取值唯一）。
- SSE 链路错误以 `{type:'error', ...}` 事件下发，不中断流；单页失败记错误事件后续跑，不中断整批。
- **错误可见性**：SSE / API 对外错误统一复用 `src/lib/collect/collect-errors.js` 的 `safeCollectorError`（隐藏内部异常详情，保留 `CollectErrorCode`），原始异常只写服务端脱敏日志；`server/collect-service/sse.js` 与 `src/lib/collect/fetch-collector.js` 已按此契约收敛。禁止把令牌、Cookie、Authorization 头与带凭据 URL 写入响应或日志（见 §6.2）。
- API 层错误响应返回明确状态码与 JSON 错误体（见 §9）。

### 6.2 日志

- ES Lint 允许 `console.log/warn/error`（warn 级），但**禁止提交调试遗留的 `console.log` 与 `debugger`**（PR 自检项）。
- 正式诊断输出：用户脚本侧带统一前缀（如 `[GitHub Chinese]`）；服务端使用带时间戳与错误码的结构化输出；测试与工具脚本（`.cjs`）不受限。
- **禁止在日志中输出敏感信息**：令牌、Cookie、Authorization 头、完整带凭据 URL。

---

## 7. 异步编程

- 使用 `async/await`，禁止无处理的裸 Promise 链（`require-await` 关闭，但创建后必须消费）。
- `await` 必须 `try-catch` 或由上层统一捕获；Promise executor 内禁止 async（ESLint error）。
- 用户交互触发的请求使用 `AbortController`：组件卸载 / 新请求替换旧请求时 `abort()`，并在 `finally` 中**仅在当前请求仍是活动请求时**复位 loading 状态（防竞态，见 `src/hooks/useCollector.ts`）。
- 外部请求设置超时（如词典建议 15s，见 §12），超时后 `abort()` 并给出「请求超时」提示，与网络错误区分。
- 竞态敏感的共享状态更新必须校验「结果仍属于当前上下文」。

---

## 8. TypeScript 与 React

### 8.1 TypeScript

- `tsconfig.json` 开启 `strict`；`npm run typecheck` 必须零错误。
- **禁止 `any`**：用 `unknown` + 类型收窄，或定义明确接口。
- 外部可选依赖无类型时，写最小 `declare module`（见 `src/types/puppeteer-core.d.ts`），并收敛在 `src/types/`。
- 类型只做声明用途：`src/lib/` 存量以 `.js` + JSDoc 为主，**新文件优先 TS**；公共数据结构类型放 `src/hooks/collector-types.ts` 等就近模块。
- **同域后缀约定（强制）**：同一业务域不得出现 `foo.js` 与 `foo-bar.ts` 的成对文件，也不得靠后缀区分职责；
  拆分为目录门面（`lib/http/request-body/index.js` + `limit.ts`），由 `index.js` 表达域入口。

### 8.2 React（Next.js 16 App Router）

- 服务端组件默认；需要状态 / 副作用 / 浏览器 API 的组件文件顶部加 `'use client'`。
- 客户端组件 props 用显式 TS 类型（`type Props = { … }`），回调命名 `onXxx`。
- Hook 顺序固定：状态 → ref → 派生值 → 副作用 → 回调；`useEffect` 必须返回清理函数（订阅、定时器、进行中的 `AbortController`）。
- 列表渲染提供稳定 `key`（业务 id，禁用数组下标）；频繁重渲染的子树用 `memo` / `useMemo` / `useCallback` 按需优化。
- 组件文件 ≤ 200 行，超出时拆子组件到同名子目录（既有实践：`components/data-center/`、`components/dictionary/`）。
- 错误边界：页面级 `error.tsx` / 全局 `global-error.tsx` 必须存在且提供恢复操作。

---

## 9. API 路由规范

适用于 `src/app/api/**/route.ts` 与 `server/collect-service/`。

- 声明 `export const runtime = 'nodejs'`（依赖 Node API 与可选 puppeteer-core）。
- **请求体先校验后使用**：复用 `src/lib/http/request-body/`；请求体上限 1 MiB。用户可控 URL 必须经 `src/lib/collect/url-guard.js` 的字面量校验（`guardUrl`）与 `src/lib/collect/url-guard-resolve.js` 的出网前解析校验（`resolveAndGuardUrl`，拒绝解析到内网 / 回环 / 链路本地 / 元数据 / 保留地址与非 http(s) 协议）；畸形输入返回 `400` + 明确错误体，服务端逻辑不做二次假设。
- 鉴权与限流统一走 `src/lib/http/api-guard.ts`：默认按客户端 IP 限流（60s 30 次，`COLLECT_RATE_LIMIT` / `COLLECT_RATE_WINDOW_MS` 可调），默认**不信任任何代理头**，仅在可信边缘后显式配置 `COLLECT_TRUSTED_IP_HEADER`（仅接受单值合法 IP，拒绝逗号分隔 XFF 首段伪造）；桶数量上限 5000，**超限拒绝新桶而非淘汰活动桶**（防限流重置绕过）。限流命中返回 `429` + `Retry-After`；限流先于鉴权，失败令牌同样计入配额。当前为进程内内存计数，多实例部署须换用分布式计数。
- 独立采集服务鉴权与访问控制见 [collect-service.md](./collect-service.md)：`COLLECT_SERVICE_TOKEN` 恒定时间比对 `Authorization: Bearer`，`/health` 探活始终放行；默认仅监听 `127.0.0.1`，绑定非回环地址必须配置令牌，否则拒绝启动；`/api` 另经 `server/collect-service/guard.js` 的来源白名单（精确 IP / IPv4 / IPv6 CIDR，非法条目 fail-closed）、每 IP 限流与 `cookies` / `data` 字段校验。
- SSE 响应：事件统一 `{type:'log'|'error'|'progress'|'done'|'term'}`；写入前检查客户端是否已断开，`controller.enqueue` 需自包 try/catch。
- 错误响应：`{error: string, code?: CollectErrorCode}`；上游失败 `502`，参数非法 `400`，未授权 `401`，限流 `429`。

---

## 10. CSS 组织

- 工作台样式全部在 `src/app/styles/`，当前 17 个模块：`base / buttons / cards / cards-data-center / cards-probe / code / coverage / dictionary / dictionary-manage / footer / layout / progress / showcase / terminal / terms / toast / topnav`。
- 命名 kebab-case，与页面 / 组件域对应；**新增样式优先落入既有模块**，模块超出 200 行时按业务域拆分新文件并在 `src/app/layout.tsx` 注册 import（由 Next 构建打包）。
- 设计令牌（颜色、圆角、阴影、间距）定义在 `base.css` / `globals.css`，原型侧同源令牌见 `prototype/wireframes.html`；业务样式引用令牌变量，禁止散落魔法值。
- 不使用 Tailwind 运行时类写工作台核心布局（依赖已声明但样式以模块化 CSS 为准）；类名禁止与语义化 id 混用。
- 单个 CSS 文件同样受 200 行门禁约束。

---

## 11. 可访问性

- 交互控件使用语义化标签（`button` / `nav` / `main` / `aside`），补齐 `aria-*` 与 `aria-labelledby/describedby` 关联；关联目标必须是**真实存在**的 id（见 §14）。
- 键盘可操作：可点击元素可 Tab 聚焦、Enter / Space 触发；弹层提供 Esc 关闭与焦点管理。配置面板弹层（`aria-modal="true"`）必须使用 `src/userscript/ui/configUI/panelFocus.js` 的 `createPanelFocusManager`：激活时记录并转移焦点（优先聚焦关闭按钮）、Esc 触发关闭回调、Tab / Shift+Tab 在可聚焦控件间循环、关闭后还原焦点并解绑监听。
- 文本对比度满足 WCAG AA（**正文 ≥ 4.5:1**），工作台令牌见 `src/app/styles/base.css`（`--faint` 与品牌绿文字令牌均已按 4.5:1 校准）。
- 原型与静态页面无障碍：**不得引入 serious / critical 违规**；不纳入 CI 门禁。

---

## 12. 性能预算

以下为当前预算基线（实时值以 `/overview` 页统计为准）：

| 指标 | 预算 | 守护方式 |
|------|------|----------|
| 用户脚本产物体积 | 构建输出为准（无硬阈值） | `npm run build:userscript` 产物与 `/overview` 实时统计 |
| 批量采集 URL 数 | ≤ 20 / 批 | `MAX_COLLECT_URLS` 常量（`lib/http/request-body/index.js`） |
| 无头浏览器并发 | 槽位 2（超出排队）；单批页并发 ≤ 3 | `collect/browser-semaphore.js` / `collect/batch-collector.js` |
| 请求超时 | 词典建议 15s；采集页 30s | `AbortController` + `setTimeout` |
| 限流窗口 | 60s 30 次 / IP（可配） | `api-guard.ts` |
| 行数 | 单文件 ≤ 200 行 | 行数门禁 |

新增功能不得突破预算；确需调整时修改对应常量与本文，并在 CHANGELOG 说明。

---

## 13. 文件行数与拆分

- 单个**源代码文件** ≤ 200 行，覆盖 `.js / .cjs / .mjs / .ts / .tsx / .css`，由 `npm run lint:length` 强制（门禁 fail 即流水线失败）。
- 超出时按职责拆分：UI 组件 / hooks / 工具函数 / 类型 / 常量分别成文件；**拆分不得改变外部导出契约**。
- 文档（`.md`）与原型 HTML 不适用该规则，必须保持完整连贯。
- 既有拆分实践（新拆分参照）：`utils/string/*`、`translation-core/elementTranslator/*`、`translation-core/selectorUtils/*`、`translation-core/engine/*`、`core/errorHandler/*`、`ui/configUI/*`、`ui/styles/configUI/*`、`lib/http/request-body/*`、`lib/collect|dictionary/*`、`scripts/build/*`、`src/app/styles/*`。
- 门面固定为目录内 `index.js`（见 §1.2）；删除纯转发层，调用方直接 import 实际分片。

---

## 14. 语义化 id

为主要容器与交互控件添加语义化 `id`（kebab-case，表达用途），便于调试、无障碍关联与测试定位：

```html
<div id="collector-workspace">
  <aside id="collector-nav">…</aside>
  <main id="collector-main">
    <textarea id="data-center-input"></textarea>
    <button id="data-center-run-btn">开始分析</button>
  </main>
</div>
```

- 命名统一 **kebab-case**（含 JS 动态创建的元素，如 `proto-toast`），禁止 camelCase / 无意义命名（`div1`、`box`、`wrapper2`）。
- 重命名 id 时必须**上下文感知**地同步所有引用：`id` 属性、`getElementById('…')`、`$('#…')`、CSS `#…` 选择器、`aria-*` 关联——禁止盲目字符串替换（会误伤同名 JS 标识符，如 `const dictBody`）。
- 改动原型 HTML 后校验：id 引用可解析、id 唯一、内联 JS 语法通过（`node --check`）。

---

## 15. 页脚版本信息

应用页脚展示**版本号 + build 编号**，格式固定为 `V<语义版本>· build <10 位编号>`，例如 `V1.2.3· build 2611051259`（取代旧「更新日期」展示）：

- 版本号取自单一版本源 `src/userscript/version.js` 的 `VERSION`，**禁止硬编码**，前缀大写 `V`；
- build 编号格式为 **`yymmddhhmm`（10 位）**：两位年 + 月 + 日 + 时 + 分，例如 `2611051259` 表示 2026-11-05 12:59（旧的 12 位 `yyyymmddhhmm` 已废弃）；
- 生成逻辑的唯一实现是 `src/lib/build-id.js` 的 `createBuildId()`；`next.config.mjs` 在 dev / build 启动时自动注入 `NEXT_PUBLIC_BUILD_ID`，`Shell.tsx` 在注入缺失时按同一规则即时生成兜底，保证格式恒定、无需手工维护；
- 页脚容器带语义化 id（`site-footer` / `app-footer`），版本号与 build 编号元素分别带 `site-footer-version` / `site-footer-build`，便于 e2e 定位与无障碍关联；
- 原型（`prototype/*.html`）为静态页面，页脚按同一格式展示，build 编号由内联脚本依 `document.lastModified` 生成，版本号由发版流程同步。

```html
<footer id="site-footer">
  <span>GitHub 中文 · 采集工作台</span>
  <span id="site-footer-version">V1.13.30·</span>
  <span id="site-footer-build">build 2611071030</span>
</footer>
```

> 展示效果：`V1.13.30· build 2611071030`。

---

## 16. 依赖引入

- 运行时依赖（`dependencies`）保持最小：当前仅 `@babel/core`、`chokidar`、`express`、`next`、`puppeteer-core`、`react`、`react-dom`、`recharts`、`ws`。新增运行时依赖须在 PR 说明用途、体积与替代方案，经审查同意。
- `puppeteer-core` 为**可选运行时**：不随用户脚本打包，仅在采集工作台批量 URL 采集使用；相关导入须容错（浏览器缺失时返回明确提示，其余功能不受影响）。
- 工具链一律用 Node 内置模块优先（`node:fs`、`node:path`、`node:vm`），避免为一次性脚本引入依赖；采集核心单测使用 Node 内置 `node:test`，纳入版本库并经 `npm run validate` 执行（见 §18、[development.md §7](./development.md#7-测试规范)）。

---

## 17. 安全红线

以下为 **error 级硬约束**，违反即阻断合并：

1. 禁止 `eval` / `new Function` / `javascript:` URL（ESLint `no-eval` / `no-implied-eval` / `no-script-url` / `no-new-func`）。
2. 只抛 `Error` 对象，禁止 `throw` 字面量（`no-throw-literal`）。
3. **SSRF 与 DNS rebinding 防护**：用户可控 URL 必须经 `src/lib/collect/url-guard.js` 字面量校验（协议白名单 + 内网 / 元数据地址拒绝），出网前再经 `src/lib/collect/url-guard-resolve.js` 的 `resolveAndGuardUrl` 解析全部 A/AAAA 并拒绝任何私网 / 回环 / 链路本地 / 元数据 / 保留地址；Node fetch 路径由 `src/lib/collect/fetch-pinned.js` 的 `pinnedFetch` 通过 `lookup` 回调将连接钉扎到已校验公网 IP（缺 pin fail-closed），Chromium 路径由 `src/lib/collect/browser-pool.js` 的 `--host-resolver-rules="MAP <host> <ip>, MAP * ~NOTFOUND"` 限制解析（fail-closed）。自定义 `fetchImpl` 注入不得绕过钉扎（当前 `fetch-transport.js` 的注入分支仅保留解析校验，属内部信任边界，禁止对外暴露）。
4. **重定向 Cookie 边界**：`src/lib/collect/fetch-transport.js` 每跳按当前 URL 重算 `buildCookieHeader(target, cookies, originHost)`；无 domain 的 host-only cookie 仅绑定初始主机，域限定 cookie 必须落在点边界，跨域跳转主动清空 Cookie。
5. 请求体必须校验后使用（含 1 MiB 上限、`cookies` / `data` 字段校验）；SSE / API 输出前转义与脱敏，原型内插值使用 `esc()` 助手防 XSS（见 §6.1）。
6. 禁止提交任何密钥、令牌、Cookie、内网地址；鉴权令牌只经环境变量注入，日志脱敏（见 §6.2）。
7. **鉴权、限流与来源控制**：公网部署必须配置 `COLLECT_SERVICE_TOKEN`（两端同值）；`server/collect-service/index.js` 默认仅监听 `127.0.0.1`，绑定非回环地址无令牌即拒绝启动；`server/collect-service/guard.js` 提供来源 IP / IPv4 / IPv6 CIDR 白名单（非法条目 fail-closed）、每 IP 限流（桶满拒绝新桶）、cookies / data 校验，Express 未启用 `trust proxy`（来源 IP 不可伪造）；`src/lib/http/api-guard.ts` 拒绝逗号分隔 XFF 与非合法 IP，限流不得信任未配置的代理头（见 §9 与 [collect-service.md](./collect-service.md)）。
8. **响应头与 CSP**：`src/proxy.ts` 对 matcher 覆盖的响应下发基于 128-bit 随机 nonce 的 Content-Security-Policy（`script-src 'self' 'nonce-${nonce}'`、`frame-ancestors` 预览容器白名单等），不得移除 `upgrade-insecure-requests` 或放宽 `object-src 'none'` / `base-uri 'self'` / `form-action 'self'`。
9. 校验门禁（`npm run validate`）必须在发布前通过：词典完整性、翻译抽样、`npm run test:unit`（`scripts/collect-tests/` 的 27 个 `node:test` 用例）与 `npm run check:artifact`（用户脚本产物完整性、语法与版本一致性，见 §18）。

---

## 18. 工具使用

```bash
npm run lint            # ESLint 检查
npm run lint:fix        # ESLint 自动修复
npm run format          # Prettier 格式化
npm run format:check    # Prettier 校验（CI 门禁）
npm run lint:length     # 行数门禁（js/cjs/mjs/ts/tsx/css ≤ 200 行）
npm run typecheck       # tsc --noEmit（strict）
npm run test:unit       # Node 内置 node:test 单测（scripts/collect-tests/，27 个用例）
npm run check:artifact  # 用户脚本产物完整性、语法与版本一致性校验
npm run validate        # 词典完整性 + 翻译抽样 + test:unit + check:artifact（CI 门禁）
npm test                # 质量流水线：lint → lint:length → lint:dict → lint:i18n → test:unit → build
```

### Git 钩子

`.husky/pre-commit` 执行 `npx lint-staged`：对暂存的 `*.{js,cjs,mjs,ts,tsx}` 依次 `eslint --fix` + `prettier --write`（配置见 `package.json` 的 `lint-staged`）。提交前检查失败会中止提交；完整流程见 [development.md §4.4](./development.md)。

---

## 19. 临时文件管理

**唯一约定**：所有瞬时产物（日志、缓存、中间产物、测试输出、下载文件、临时数据）一律写入项目根 `.tmp/`；
**禁止在项目根目录或 `.tmp/` 之外创建任何临时文件**。目标是让临时文件的产生、存放与清理行为一致且可预期。

- **路径来源唯一**：ESM 使用 `src/lib/temp-paths.js`，CommonJS 使用 `scripts/temp-paths.cjs`；
  二者的 `TEMP_ROOT` 必须一致（修改时同步）。**不得**自行拼接
  `process.cwd()` / `__dirname` / `os.tmpdir()` 构造临时路径。
- **自动创建**：落盘前调用 `ensureTempDir()`（幂等）；并发场景用 `makeTempPath(prefix, ext)` 取唯一路径，
  避免请求间互相覆盖；用 `tempPath(...segments)` 解析 `.tmp/` 内路径。
- **易于清理**：`npm run clean:tmp` 清空 `.tmp/`；`npm run clean` 一并清理。CI 复用同一命令。
- **被版本控制忽略**：`.gitignore` 已覆盖 `.tmp/`，临时文件一律不提交。
- **持久产物例外**：`build/GitHub_zh-cn.user.js`（发布产物）、`data/collect-history.json`（采集历史数据）、
  `docs/untranslated-terms.txt`（由采集工具生成，已忽略、不入库）不是临时文件，
  维持现有路径与版本控制策略，不迁入 `.tmp/`。

| 错误做法 | 正确做法 |
|----------|----------|
| `fs.writeFileSync('debug.log', ...)`（根目录） | `fs.writeFileSync(tempPath('debug.log'), ...)` |
| `path.join(process.cwd(), '.tmp-x.json')` | `tempPath('integration-history.json')` |
| `path.join(os.tmpdir(), ...)`（散落系统临时目录） | `makeTempPath('raw', '.txt')` |
| CI 在根目录 `mkdir -p release` | 输出到 `.tmp/release/`，zip 落在 `.tmp/` |

CI 发布链路已按本规范对齐：`scripts/extract-release-notes.cjs` 写 `.tmp/release-notes.md`；
发布包在 `.tmp/release/` 组装，zip 落在 `.tmp/`；`softprops/action-gh-release` 的 `body_path` 指向 `.tmp/release-notes.md`，
`files` 包含 `.tmp/` 内的 zip 与 `build/GitHub_zh-cn.user.js` 发布产物。

---

## 20. 词典归属规则

**单一清单**：分册只有 `src/dictionaries/registry.js` 一处登记。合并顺序、覆盖率看板统计、
门禁校验都读这份清单；新增分册只改这一处 + 新建文件，不再改 `index.js` 的 import 列表。

| 分册 | 收什么 | 不收什么 |
|------|--------|----------|
| `common/nav` | 全局导航、搜索、菜单、页脚链接 | 页面专有文案 |
| `common/repo` | 仓库首页 / 文件页 / 设置页 | 通用动作按钮 |
| `common/pr` | Pull Request 页专有 | Issue/仓库页共用词 |
| `common/issue` | Issue 页专有 | 同上 |
| `common/miscOrganization` | 组织 / 团队 / 计费页面 | 页面营销文案 |
| `common/miscMarketing` | 首页、产品、解决方案营销区块 | 通用 UI 动作 |
| `common/miscActions` | 通用动作按钮、状态、错误提示 | 任一页面专有文案 |
| `common/repoUi` | 仓库操作、提交与目录文案 | 页面专有营销文案 |
| `common/profileActivity` | 个人页贡献图与活动辅助文案 | 其他页面通用动作 |
| `common/marketingFooter` | 全站页脚、法务与社交链接 | 页面主体营销文案 |
| `explore` | Explore 页专有营销区块 | 其他页面也出现的通用词 |
| `marketplace` | Marketplace 分类、筛选与搜索 | 通用 UI 动作 |
| `docsSite` | docs.github.com 导航、语言与页脚 | github.com 界面文案 |
| `marketingPages` | 营销页通用区块、FAQ 与法务文案 | 定价 / Copilot 专有方案文案 |
| `pricingCopilot` | Pricing / Copilot 方案与功能对比 | 页面主体长文案 |
| `pricingFeatures` | Pricing 对比表与方案说明长句 | Copilot 产品页文案 |
| `copilotPage` | Copilot 产品页长文案与 FAQ | Pricing 页面文案 |
| `settingsProfile` | 设置侧栏 / 公开资料 / 账户 | 其他设置子页专有文案 |
| `settingsPreferences` | 外观 / 无障碍 / 邮箱 | 其他设置子页专有文案 |
| `settingsSecurity` | 通知 / 密码与身份验证 / 会话 / SSH 与 GPG / 审核限制 / 已保存的回复 | 通用动作按钮 |
| `settingsBilling` | 账单和套餐 | 其他设置子页专有文案 |
| `settingsWorkspace` | 组织与企业 / 仓库 / 代码空间 / Copilot | 开发者设置 |
| `settingsDeveloper` | 开发者设置与应用 | 通用动作按钮 |
| `securityPages` | 仓库安全页（安全概览 / 安全政策 / 私有漏洞报告 / 安全公告 / Dependabot 与代码扫描警报） | 其他页面专有文案 |
| `repoSettings` | 仓库设置导航 / 常规 / 访问与审核 | 分支保护与自动化设置 |
| `repoSettingsProtection` | 分支保护 / 规则集 / 标签保护 / 部署密钥 | 自动化与密钥设置 |
| `repoSettingsAutomation` | Actions / 运行器 / Webhook / 环境 / 代码空间 | 仓库设置其他子页 |
| `repoSettingsPages` | Pages / 密钥与变量 / 安全扩展 / GitHub 应用 | 仓库设置其他子页 |

**硬约束**

1. 同一个键（大小写不敏感）只能出现在一个分册。`npm run lint:dict` 会拦跨册重复；
   仅大小写不同的变体同样算重复，只保留语义所属分册的那一条。
2. 键保持页面原文原样（大小写、空格、标点不改），值不得为空或纯空白。
3. 分册文件 ≤ 200 行（§13）；超出按主题继续拆，拆分后必须在 `registry.js` 登记。
4. 词条总数基线（`data/dictionary-baseline.json`，纳入版本控制）：只新增不减少；有意合并需
   `node scripts/check-dictionary.cjs --update` 并说明原因。
5. `npm run lint:i18n` 用真实 `dictionaryManager` 跑 18 条抽样，锁住精确命中、大小写不敏感、
   未命中返回 `null`、长文本不做部分匹配四类行为。

---

## 21. 分层与依赖方向（userscript）

用户脚本按「底座 → 业务 → 适配 → 装配」单向依赖，**下层不得 import 上层**：

| 层 | 目录 | 允许依赖 |
|----|------|----------|
| 底座 | `core/`（`cacheManager` / `trie` / `errorHandler` / `pageLifecycle` / `pageModeDetector`）、`config/`、`version.js` | 仅同层与 `src/utils`、`src/dictionaries` |
| 业务 | `translation-core/` | 底座 + `src/dictionaries` |
| 适配 | `page-monitor/`、`ui/`、`updateNotification/`、`versionChecker/` | 底座 + 业务（仅限注入后的回调） |
| 装配 | `main/` | 全部 |

三条硬性约束：

1. **底座不得 import 业务**：`core/` 若需要业务能力（如重建词典），用钩子注入——参考 `ErrorHandler.registerDictionaryRecovery(fn)`，由 `translationCore.init()` 注册。
2. **适配层不直连业务门面**：页面监控、配置界面、性能面板通过 `main/lifecycle.js` 注入的回调（`setTranslateActions` / `setTranslateAction` / `setPerformanceSource`）取能力，禁止 `import { translationCore }`，也禁止读 `window.GitHub_i18n` 之类的隐式全局。
3. **全局状态只允许一个事实源**：跨域共享的运行状态（如「页面是否正在卸载」）必须放在 `core/` 并由模块级变量持有；各域用只读 getter 或查询函数读取，不得各自维护副本。

> 门面（`*/index.js`）只允许保留生命周期、真实能力与对外契约；纯转发方法若无外部调用即删除。

---

## 相关文档

- [development.md](./development.md) — 分支 / 提交 / 审查 / 测试 / 发布流程
- [architecture.md](./architecture.md) — 架构设计与数据流
- [collect-service.md](./collect-service.md) — 自托管采集服务部署、鉴权与安全边界
- [project.md](./project.md) — 目录结构与量化指标
- [README.md](./README.md) — 文档索引、SSOT 与术语表
- [code-review/STANDARDS.md](./code-review/STANDARDS.md) — 审查判定标准
