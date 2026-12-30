# GitHub_CN 简体中文架构文档

> 版本：**v2.6.1** ｜ 单一版本源：`src/userscript/version.js` ｜ 版本槽位一致性校验基准：`package.json`（见 [check-version-consistency.cjs](../scripts/check-version-consistency.cjs)）

## 目录

- [1. 系统整体架构概述](#1-系统整体架构概述)
- [2. 核心模块说明](#2-核心模块说明)
  - [2.1 翻译核心模块 (translation-core)](#21-翻译核心模块-translation-core)
  - [2.2 页面监控模块 (page-monitor)](#22-页面监控模块-page-monitor)
  - [2.3 翻译词典模块 (dictionaries)](#23-翻译词典模块-dictionaries)
  - [2.4 UI 模块 (ui)](#24-ui-模块-ui)
  - [2.5 核心工具模块 (core)](#25-核心工具模块-core)
  - [2.6 主入口与生命周期编排 (main)](#26-主入口与生命周期编排-main)
  - [2.7 配置界面启动链 (ui/configUI)](#27-配置界面启动链-uiconfigui)
- [3. 数据流和交互流程](#3-数据流和交互流程)
- [4. 技术选型说明](#4-技术选型说明)
- [5. 目录结构](#5-目录结构)
- [6. 开发规范](#6-开发规范)
- [7. 采集工作台架构（Next.js）](#7-采集工作台架构nextjs)
- [8. 版本历史](#8-版本历史)
- [9. 相关文档](#9-相关文档)

## 1. 系统整体架构概述

### 1.1 项目简介

GitHub_CN 简体中文为 GitHub 提供全面的中文本地化支持，采用模块化设计，由两条**无业务逻辑互调**的链路组成。两者仅共享词典数据、版本常量（`@/userscript/version`）与 `src/utils` 通用口径（含词条判定 `src/utils/entryRules.js`）；工作台侧直接 `import { VERSION } from '@/userscript/version'`（`src/components/Shell.tsx:19`、`src/lib/dictionary/project-metrics.ts:11`）。

| 链路 | 交付物 | 构建方式 |
|------|--------|---------|
| A. 用户脚本引擎 | `build/GitHub_zh-cn.user.js` 单文件用户脚本（Userscript） | `scripts/build/build.cjs` 从 `src/userscript/main/index.js` 递归解析依赖图并拼接 |
| B. 词典采集工作台 | Next.js 16 应用（`src/app`） | `next build`（`npm run build`） |

### 1.2 架构特点

- **模块化**：按域拆分（translation-core / page-monitor / ui / core / main），目录门面统一为 `index.js`
- **对账式翻译**：单一状态源（`engine/registry.js`）按当前节点值对账，React 回写英文时以 `current===source` 复用译文恢复，不依赖「已翻译」永久标记
- **增量批次确定性**：`reconcileBatch` 固定按 `elements → subtrees → texts` 顺序执行，避免 React 拆碎的文本节点先于宿主整句组写入造成半翻
- **跳过规则锚定收窄**：实体 / 技术 id 与 class 跳过规则锚定编号后缀、技术哈希与词边界，避免误伤仓库设置页的语义标识
- **高性能**：Trie 部分匹配、LRU 缓存、时间片批处理；无匹配时不修改 DOM
- **构建即校验**：依赖图自动推导 + 跨模块重名冲突检测 + 孤立模块报告 + 产物逐字节一致性门禁
- **质量保障**：ESLint / Prettier / TypeScript 类型检查 / 27 条单元测试 / 产物静态校验

### 1.3 用户脚本引擎架构图

```
main/index.js（薄入口） → main/lifecycle.js（装配根 / 生命周期编排）
  ├── translation-core（翻译核心：engine 对账 + dictionaryManager + partialTranslator）
  │     └── dictionaries（分册清单 registry + 合并入口 index）
  ├── page-monitor（DOM 观察 / 路由监听 / 变更队列）
  ├── ui/configUI（配置面板 / 合并悬浮胶囊 / 焦点管理 / 菜单命令）
  └── core（cacheManager / trie / errorHandler / pageLifecycle / pageModeDetector / languageMode）
```

---

## 2. 核心模块说明

### 2.1 翻译核心模块 (translation-core)

**模块职责**：协调翻译过程的核心控制模块，负责翻译执行、恢复与性能监控；翻译前先做匹配预检查，无匹配时不修改 DOM。

**子模块组成**：

- **engine/**：v2 对账式翻译引擎（单一状态源）
  - `registry.js`：WeakMap 按文本节点记录 `{source, target, applied, groupOwner}`，并登记元素属性、整句组与 `<relative-time>` 原始 `lang`
  - `policy.js`：无状态作用域判定（UI 宿主、正文 `.markdown-body`、跳过标签 / class / id / 用户 Label / itemprop、链接地址保护、属性白名单、读屏辅助文案例外）
  - `textPlan.js`：单节点幂等对账——`current===applied` 直接返回，`current===source` 复用译文恢复，否则重新查词典
  - `groupPlan.js`：整句组（合并句 / 模板句）按当前节点值重建原文再翻译
  - `attributePlan.js`：`placeholder` / `title` / `aria-label` 等属性对账
  - `elementReconcile.js`：`reconcileElement` / `reconcileSubtree` / `reconcileBatch`；批次严格按 `elements → subtrees → texts` 顺序对账
  - `index.js`：`translateDocument()` 12ms 时间片全量对账（runToken 作废旧轮次）
- **selectorUtils/**：跳过规则与匹配器（`patterns` / `matchers` / `skipTags` / `skipIdsEntity` / `skipIdsTechnical`）
  - 实体与技术 id 规则整串锚定到数字实体编号或十六进制哈希后缀；class 规则采用词边界匹配，禁用泛词子串
  - `matchers.js` 提供类型保护与 `github-i18n-`、`hc-linkto-`、`highcharts-`、`-label$` 豁免
- **dictionaryManager.js**：词典加载、哈希索引、Trie 与缓存查询
- **partialTranslator.js**：Trie 部分匹配（词条口径统一走 `src/utils/entryRules.js`）
- **patternDates.js / patternRules.js / patternTranslations.js**：日期与模板规则
- **elementTranslator/**：引擎适配层（保留 `translateElement` 等对外签名，内部委托 `engine`）
- **translator.js / cacheController.js / performanceMonitor.js / stats.js**：翻译门面、缓存治理与性能快照
- **restoreOriginals.js / index.js**：英文原文还原；组合根门面（生命周期、翻译执行、缓存治理与性能快照）

**核心功能**：

- `init()` / `translate()` / `translateCriticalElementsOnly()` / `processElementsInBatches()`
- `cleanCache()` / `clearCache()` / `getPerformanceStats()`（装配根注入 UI 性能面板的数据源）
- `applyLanguageMode()`：切换中文译文 / English 原文

### 2.2 页面监控模块 (page-monitor)

- **domObserver.js**：`document.documentElement` 单一 MutationObserver，观察 childList / characterData / characterDataOldValue / attributes，16ms 批次 150 条
- **mutationQueue.js**：Set 去重的变更队列（文本节点、元素、子树三类）
- **pathListener.js**：监听 URL 路径变化（路由切换整页对账）；popstate 仅注册一次并在 `stop()` 时注销
- **state.js**：页面监控运行状态；页面卸载标记统一读 `core/pageLifecycle`
- **index.js**：装配观察器与对账动作；翻译动作由装配根经 `pageMonitor.setTranslateActions()` 注入

### 2.3 翻译词典模块 (dictionaries)

- **registry.js**：分册清单唯一来源（28 分册；分组 / 顺序 / 合并入口），合并、覆盖率看板、门禁脚本共用
- **index.js**：对外入口（`mergeAllDictionaries()` 扁平合并，2295 条唯一词条）
- **common/**：通用分册（`nav` / `repo` / `pr` / `issue` / `miscOrganization` / `miscMarketing` / `miscActions` / `repoUi` / `profileActivity` / `marketingFooter`）
- 页面分册：`explore` / `marketplace` / `docsSite` / `marketingPages` / `pricingCopilot` / `pricingFeatures` / `copilotPage` / `settings*` / `securityPages` / `repoSettings*`

> 归属规则与新增分册流程见 [`coding-style.md` §20](coding-style.md#20-词典归属规则)；`npm run lint:dict` 会拦未登记分册、跨分册重复键与非法词条。

### 2.4 UI 模块 (ui)

- **configUI/**：配置界面（`index.js` 主入口 + `store.js` 持久化 + `renderer.js` 渲染 + `bootstrap.js` 悬浮胶囊与菜单命令 + `dragController.js` 拖动 + `panelFocus.js` 焦点管理 + `languageSwitch.js` 语言切换 + `settingsForm.js` 设置读写与默认快照）
- **styles/configUI/**：`base.js` 外壳 / `components.js` 内容项 / `metrics.js` 性能面板 / `buttons.js` 底部按钮 / `floating.js` 悬浮胶囊
- **合并悬浮胶囊**：右下角可拖动并记忆位置；左侧「中 / EN」语言分段，右侧齿轮设置入口；`dragController.js` 以 50ms 定时抑制吞掉拖动产生的合成 click，键盘 `event.detail === 0` 点击放行
- **焦点管理**：`panelFocus.js` 为 `aria-modal` 面板提供 Esc 关闭、Tab 焦点循环与关闭后焦点还原
- **页面语言模式**：`core/languageMode.js` + `restoreOriginals.js` + `engine/relativeTime.js`；`localStorage` 键 `github-i18n-language-mode` 持久化，切英文还原已译文本 / 属性 / `<relative-time lang>` 并暂停翻译
- **配置面板**：响应式设计，含页面语言 / 翻译设置 / 性能监控 / 更新设置 / 关于

### 2.5 核心工具模块 (core)

- **cacheManager.js**：LRU 缓存；**trie.js**：Trie 树
- **errorHandler/**：统一错误处理（计数调度 / 类型常量 / 阈值降级 / 重试）；词典恢复经 `registerDictionaryRecovery(fn)` 钩子注入
- **pageLifecycle.js**：页面卸载事件统一注册，全脚本唯一「页面是否正在卸载」状态源
- **pageModeDetector.js**：页面模式探测；**languageMode.js**：页面语言模式

### 2.6 主入口与生命周期编排 (main)

`main/index.js` 为薄入口，编排收敛在 `main/lifecycle.js` 的 `lifecycleManager`：

- `init()`：版本检查 → 翻译核心初始化 → **注入翻译动作与性能数据源** → 启动页面监控 → 首次整页翻译 → 配置界面初始化（先挂观察器再首轮翻译）
- `startScript()`：根据 `document.readyState` 决定立即初始化或等待 `DOMContentLoaded`
- `cleanup()`：停止监控、清理缓存、销毁配置界面、移除事件监听

**装配根（composition root）职责**：`lifecycleManager.init()` 是唯一同时知道全部子系统的位置，以回调形式注入下游能力：

| 下游 | 注入方法 | 注入内容 |
|------|----------|----------|
| page-monitor | `pageMonitor.setTranslateActions()` | `translate(elements)` / `translateCriticalElementsOnly()` / `reconcileBatch(batch)` |
| ui/configUI | `configUI.setTranslateAction()` | 菜单「立即翻译页面」动作 |
| ui/configUI | `configUI.setLanguageAction()` | 页面语言切换动作（`applyLanguageMode`） |
| ui/components/perfPanel | `setPerformanceSource()` | 性能快照数据源（`getPerformanceStats`） |

`main/index.js` 暴露 `window.GitHub_i18n = { translationCore, configUI }`，仅作调试入口。

### 2.7 配置界面启动链 (ui/configUI)

```
lifecycleManager.init()
  ├─ configUI.setTranslateAction()             ← 注入「立即翻译页面」动作
  ├─ configUI.setLanguageAction()              ← 注入「中英文切换」动作
  └─ configUI.init()
      ├─ mergeUserConfig()                     ← 合并 localStorage 中的用户配置
      ├─ configBootstrap.registerMenuCommands() ← 注册菜单命令（打开面板 / 立即翻译 / 切换语言）
      ├─ configBootstrap.createFloatingTool()   ← 右下角合并悬浮胶囊（语言分段 + 设置齿轮）
      ├─ languageSwitch.attachToolbarToggle()   ← 绑定语言分段点击与模式显示
      └─ createPanelFocusManager()              ← 面板 Esc / Tab 焦点管理与焦点还原
```

---

## 3. 数据流和交互流程

### 3.1 初始化流程

1. 脚本加载 → 等待 `DOMContentLoaded`（或已就绪则立即执行）
2. `lifecycleManager.init()`：检查版本更新 → `translationCore.init()`（词典管理器、卸载处理、缓存预热）→ 注入回调 → 启动页面监控（路径监听 + DOM 观察器）→ 首次整页翻译 → `configUI.init()`（合并配置、注册菜单、创建悬浮胶囊）

### 3.2 翻译流程

1. 翻译触发（页面加载 / DOM 变化 / URL 变化）
2. `engine/index.js` 全量对账 `translateDocument()`（12ms 时间片，runToken 作废旧轮次）
   - 检测页面模式并遍历候选元素（UI 宿主 / 正文 `.markdown-body` / 带可译属性的元素）
   - 逐元素 `reconcileElement()`：`policy` 作用域判定 → `textPlan` 原地改写 `nodeValue` / `groupPlan` 整句模板 / `attributePlan` 属性对账
   - 记录性能与恢复计数
3. 节点被 React / turbo 回写为英文后，下一批对账因「当前值 ≠ 上次写入值」重新写入译文；若回写值等于原始 `source`，直接复用注册表中的 `target` 恢复

### 3.3 页面监控流程

1. `pathListener` 监听 URL 变化，`domObserver` 监听 DOM 变化
2. `mutationQueue` 16ms 批次（150 条）分类：
   - 属性变更 / 新增元素 → `reconcileBatch.elements`
   - 子树整体替换 → `reconcileBatch.subtrees`（或退回全量对账）
   - 文本节点 → `reconcileBatch.texts`
   - 路由变化 → 整页对账
3. `reconcileBatch` 固定按 `elements → subtrees → texts` 顺序执行：先由宿主元素与子树建立整句组，再对账裸文本节点，避免 React 拆碎 UI 整句被半翻

### 3.4 模块间交互

```
main/index.js → lifecycle.js（装配根）
├── translationCore（engine / dictionaryManager / elementTranslator / performanceMonitor）
├── pageMonitor（pathListener / domObserver / mutationQueue / state）
├── configUI（ui/）
├── dictionaries（registry + index）
└── core（cache / trie / errorHandler / pageLifecycle / pageModeDetector / languageMode）
```

---

## 4. 技术选型说明

### 4.1 核心技术栈

- **JavaScript (ES6+) + ES Modules**：浏览器原生支持，无需额外编译；构建器负责将依赖图拼接为单文件用户脚本。
- **TypeScript（工作台侧）+ strict**：`npm run typecheck` 零错误。

### 4.2 开发工具与质量门禁

| 工具 | 用途 |
|------|------|
| ESLint（Flat Config） | 代码质量与安全规则（配置见 `eslint.config.js` + `eslint/rules/`） |
| Prettier | 统一格式（配置内嵌 `package.json`） |
| `scripts/check-file-length.cjs` | 单文件 ≤200 行门禁（243 个代码文件） |
| `tsc --noEmit` | 工作台类型检查 |
| `npm run test:unit` | `scripts/collect-tests` 下 8 个测试文件 / 27 条 `node:test` 用例 |
| `npm run check:artifact` | 按当前源码在内存中重建产物，与工作区及 Git HEAD 产物逐字节比对并执行 `node --check` 与 `@version` 核对 |
| `scripts/check-version-consistency.cjs` | 7 个版本槽位一致性硬门禁 |
| `scripts/check-repo-name.cjs` | 旧仓库名残留检查（305 个文件） |

> 质量流水线 `npm test` = lint → lint:length → lint:dict → lint:i18n → test:unit → build；`npm run validate` 另含 `check:artifact`。测试规范详见 [development.md §7](./development.md#7-测试规范)。

### 4.3 性能优化技术

| 技术 | 应用 |
|------|------|
| Trie 树部分匹配 | `partialTranslator.js` |
| LRU 缓存 | `core/cacheManager.js` |
| 对账式状态恢复 | `engine/registry.js` + `textPlan` / `groupPlan` / `attributePlan` |
| 批次与时间片调度 | `domObserver.js` 16ms 批次 150 条；`engine/index.js` 12ms 时间片 |
| 批量对账 | `engine/elementReconcile.js` 的 `reconcileBatch`（elements → subtrees → texts） |
| 匹配预检查 | `elementTranslator`：先查词典，无匹配直接返回 false，不修改 DOM |

---

## 5. 目录结构

完整目录树见 [project.md](./project.md)；两条链路的分工边界：

- **用户脚本**：`src/userscript/` + `src/dictionaries/` + `src/utils/`，由 `scripts/build/build.cjs` 打包；`scripts/build/module-graph.cjs` 以白名单只放行这三处（出现未登记根级目录时构建告警）。
- **工作台**：`src/app/` + `src/components/` + `src/hooks/` + `src/lib/` + `src/types/` + `src/proxy.ts`，由 Next 构建，不打包用户脚本模块；仅复用 `src/dictionaries/`、`src/utils/`（含 `entryRules.js`）与 `@/userscript/version` 常量。
- `prototype/` 为自包含静态原型，与应用代码完全分离；`server/` 仅含 `collect-service/`。

---

## 6. 开发规范

编码风格、命名约定、行数门禁与安全红线见 [coding-style.md](./coding-style.md)；分支、提交、审查、质量门禁与发布流程见 [development.md](./development.md)。

- 提交前由 Husky 钩子运行 lint-staged（暂存文件 `eslint --fix` + `prettier --write`）。
- 单元测试（27 条 `node:test` 用例）、词典与翻译校验、产物一致性门禁均纳入 `npm test` / `npm run validate`；自动校验由 `npm run validate`（`lint:dict` + `lint:i18n` + `test:unit` + `check:artifact`）承担。

---

## 7. 采集工作台架构（Next.js）

采集工作台是与用户脚本无业务逻辑互调的独立 Next.js 16 应用，复用同一份词典数据、`src/utils` 通用口径与版本常量。

```
浏览器（src/app/page.tsx 服务端页面 + CollectorConsole 客户端岛）
  └─ useCollector（src/hooks/useCollector.ts）
      ├─ POST /api/collect        → processRawData(data)
      └─ POST /api/batch-collect  → collectFromUrls(urls)
            └─ src/lib/collect/collector-logic.ts（类型门面）
                └─ src/lib/collect/collector-core.js（抓取与编排，链路唯一实现）
                    ├─ 浏览器可用：puppeteer-core（可选依赖）+ 系统浏览器抓取页面文本
                    ├─ 浏览器不可用：collectFetchBatch（服务端 fetch + 轻量 HTML 文本提取）
                    └─ runTextAnalysis（进程内合并 src/dictionaries 词典并分析，不 spawn 子进程）
                          └─ SSE(text/event-stream) 实时回传日志 / 进度 / 完成
```

页面结构（五页全部为 `export const dynamic = 'force-dynamic'`，服务端按请求动态渲染）：

| 路由 | 渲染 | 说明 |
|------|------|------|
| `/` | 动态(force-dynamic) | 采集控制台；仅 `CollectorConsole` 及其叶组件为客户端组件；按请求注入 CSP nonce（`x-nonce`） |
| `/overview` | 动态(force-dynamic) | 项目概览（`src/lib/dictionary/project-metrics.ts` 统计磁盘指标） |
| `/coverage` | 动态(force-dynamic) | 覆盖率看板；服务端实时统计 |
| `/dictionary` | 动态(force-dynamic) | 词典助手（翻译建议 + 采纳导出） |
| `/dictionary/manage` | 动态(force-dynamic) | 词库管理台 |

> SEO 与静态资源：`/icon.svg`、`/manifest.webmanifest`；页面元数据经 `src/lib/seo/page-metadata.ts` 的 `createPageMetadata` 声明 title / description / canonical / Open Graph / Twitter Card；站点地址与名称统一取自 `src/lib/seo/site.ts`。顶栏与页脚导航统一 `prefetch={false}`。设计令牌与组件展示由 `prototype/wireframes.html` 与 `prototype/app.html` 承载，应用不设 `/design` 页。

顶部导航：`src/components/TopNav.tsx`（服务端组件），导航数据 `navItems.ts` 为单一来源（5 项）；`> 1024px` 横向展开，`≤ 1024px` 折叠为横向可滚动标签条，不引入汉堡菜单状态机。

要点：

- API 路由声明 `runtime = 'nodejs'`；词典分析进程内完成，不依赖子进程或临时文件。
- **DNS 解析与 IP 钉扎**：`src/lib/collect/url-guard-resolve.js` 在字面量校验外解析 A/AAAA，拒绝本机 / 内网 / 链路本地 / 云元数据 / 保留网段并返回已校验公网 IP；`src/lib/collect/fetch-pinned.js` 经 `node:http(s)` 的 `lookup` 回调把连接钉扎到该 IP，保留 TLS SNI 与证书校验、关闭连接复用且缺失 IP 时 fail-closed，杜绝 DNS rebinding（TOCTOU）。
- **Cookie 边界**：`src/lib/collect/fetch-transport.js` 的 `buildCookieHeader` 仅向匹配 domain 的主机发送 Cookie（host-only 绝不跨主机），逐跳重定向时跨域跳转剥离 Cookie；`src/lib/collect/page-navigation-utils.js` 的 `applyCookies` 仅注入与目标主机匹配的 Cookie；`server/collect-service/guard.js` 校验 `cookies` 字段形状与长度上限。
- `puppeteer-core` 为**可选运行时依赖**：由 `browser-resolver.js` 动态 `import()` 在运行期解析；未安装依赖、未找到浏览器或启动失败时自动回退服务端 fetch 抓取。
- `src/proxy.ts` 为所有响应附加基础安全头与 nonce CSP（`script-src 'self' 'nonce-…'`，不恢复 `'strict-dynamic'`）。
- **采集错误码约定**：`src/lib/collect/collect-codes.js` 定义服务端与前端共用的 `CollectErrorCode`（纯数据模块）；服务端 `error` 事件携带 `code`，前端据此渲染 `E<code>` 徽标。
- **无浏览器采集**：serverless 运行时批量 URL 采集自动回退 `collectFetchBatch`（逐跳重定向 SSRF 校验 + 轻量 HTML 文本提取），文本采集用 `runTextAnalysis`。需要真实浏览器渲染时，可配置自托管 `server/collect-service/`（Express + SSE，复用 `collector-core`），Next 路由按 `COLLECT_SERVICE_URL` 代理并透传 SSE，上游不可用时回退本地采集；部署、接口、鉴权契约与排查见 [collect-service.md](./collect-service.md)。

---

## 8. 版本历史

变更记录统一维护在根目录 [CHANGELOG.md](../CHANGELOG.md)（Keep-a-Changelog 格式），本文档不再重复维护版本历史表。

---

## 9. 相关文档

- 项目结构与量化指标：[project.md](./project.md)
- 编码规范与词典归属规则：[coding-style.md](./coding-style.md)
- 开发流程、质量门禁与测试规范：[development.md](./development.md)
- 文档索引、SSOT 分工与统一术语表：[README.md](./README.md)
- 采集服务部署与接入：[collect-service.md](./collect-service.md)
- 接口契约：[api.md](./api.md) / [openapi.yaml](./openapi.yaml)
- 部署与安装：[deployment.md](./deployment.md)
