# 项目规范

> 版本：**v2.6.1** ｜ 单一版本源：`src/userscript/version.js` ｜ 版本槽位一致性校验基准：`package.json` ｜ 指标快照：2026-12-30

## 目录

- [项目概述](#项目概述)
- [目录结构](#目录结构)
- [核心模块说明](#核心模块说明)
- [开发规范](#开发规范)
- [构建与发布](#构建与发布)
- [开发现状](#开发现状)
  - [当前版本与双链路](#当前版本与双链路)
  - [量化指标](#量化指标)
  - [已完成能力](#已完成能力)
  - [活动任务](#活动任务)
- [项目信息](#项目信息)
- [规范文档索引](#规范文档索引)

## 项目概述

GitHub_CN 简体中文是一个浏览器用户脚本（Userscript）项目，为 GitHub 网站提供中文本地化翻译支持；同时附带一个基于 Next.js 的词典采集工作台，用于持续沉淀翻译词条。

### 核心功能

- **静态文本翻译**：将 GitHub 界面的英文文本翻译为简体中文
- **动态内容监控**：监听 DOM 变化，自动翻译新增内容
- **页面语言切换**：悬浮胶囊或配置面板一键切换中文译文 / 英文原文
- **性能优化**：Trie 树部分匹配、LRU 缓存、注册表对账、时间片批处理
- **词典采集工作台**：从 GitHub 页面抓取 UI 词条，清洗后沉淀为本地词典
- **配置与更新**：内置配置面板、性能监控面板与自动更新检查

### 技术栈

| 层次 | 技术 |
|------|------|
| 用户脚本 | JavaScript (ES6+)、ES Modules、Tampermonkey / Greasemonkey API |
| 采集工作台 | Next.js 16（App Router）、React 19、TypeScript、Tailwind CSS |
| 采集内核 | 优先 puppeteer-core（可选依赖）+ 系统 Chrome / Edge；无浏览器自动回退服务端 fetch 抓取；DNS 解析公网 IP 钉扎与 Cookie 域边界；词典分析进程内完成 |
| 构建 | 自研 ESM 依赖图拼接（`scripts/build/build.cjs`）+ Next 构建 |
| 质量 | ESLint（Flat Config）、Prettier、Husky + lint-staged、`node:test` 单元测试 |

---

## 目录结构

```
GitHub_CN/
├── src/                              # 源码根目录（用户脚本 + 采集工作台）
│   ├── userscript/                   # 用户脚本引擎
│   │   ├── main/                     # 入口 index.js + 生命周期编排 lifecycle.js
│   │   ├── core/                     # 基础设施（缓存 / 错误 / Trie / 页面生命周期）
│   │   ├── translation-core/         # 翻译核心引擎（elementTranslator/ 门面 + engine/ 对账引擎 + selectorUtils/ 分片）
│   │   ├── page-monitor/             # DOM 与路由监听（domObserver.js / mutationQueue.js / pathListener.js / state.js）
│   │   ├── ui/                       # 配置界面（configUI/ 门面 index.js）与样式分片（styles/configUI/ 门面 index.js）
│   │   ├── config/                   # 全局配置与配置分片（performance / selectors / elements）
│   │   ├── versionChecker/           # 远程版本抓取
│   │   ├── updateNotification/       # 更新通知 UI
│   │   ├── version.js                # 版本信息（单一版本源）
│   │   └── versionUtils.js           # 版本比较与提取
│   ├── dictionaries/                 # 翻译词典（registry.js 分册清单唯一来源 + common/ 分册 + 页面分册）
│   ├── app/                          # Next.js App Router（采集工作台五页：/ ·/overview ·/coverage ·/dictionary ·/dictionary/manage，全部 force-dynamic）
│   │   ├── api/                      # API 路由（collect / batch-collect / dictionary/suggest）
│   │   ├── styles/                   # 模块化 CSS（layout.tsx 统一注册）
│   │   ├── layout.tsx / globals.css  # 外壳布局与全局样式入口
│   │   ├── icon.svg / manifest.ts    # 站点图标与 Web App Manifest
│   │   └── robots.ts / sitemap.ts    # SEO（站点地址统一取自 src/lib/seo/site.ts）
│   ├── components/                   # Shell / TopNav（服务端）+ navItems（导航源）+ CollectorConsole（客户端岛）+ 叶组件
│   ├── hooks/                        # useCollector.ts（状态 Hook）+ collector-types / constants / sse
│   ├── lib/                          # 服务端逻辑：collect/、dictionary/、http/、seo/；共享 build-id / temp-paths / download-json
│   ├── utils/                        # 双端通用工具（functionUtils / securityUtils / string 分片 / tools/dictionaryStats；entryRules.js）
│   ├── types/puppeteer-core.d.ts     # 可选依赖类型声明
│   └── proxy.ts                      # 安全响应头 + nonce CSP（Next 16 起取代 middleware）
├── prototype/                        # 高保真原型（自包含 HTML：prototype / wireframes / app）
├── scripts/
│   ├── build/                        # build.cjs 构建入口 + module-graph.cjs 依赖图 + transform.cjs ESM 拼接
│   ├── check-*.cjs                   # 门禁：行数 / 版本 / 词典 / 翻译 / 产物一致性 / 接力状态 / 临时文件 / 命令对齐 / 旧仓库名
│   ├── collect-dict.cjs 等           # 词典采集 / 分析 / 历史对比 / 覆盖率 / 合并工具链
│   ├── collect-tests/                # node:test 单元测试（8 个 .test.cjs / 27 条用例）
│   └── extract-release-notes.cjs     # Release Notes 抽取（发布作业）
├── server/collect-service/           # 独立采集服务（可自托管部署的 Node 服务）
├── docs/                             # 正式规范文档（权威正文，入口 docs/README.md）
├── build/                            # 用户脚本构建产物（纳入版本控制）
├── data/                             # 运行期生成数据（collect-history.json、dictionary-baseline.json）
├── next.config.mjs / tsconfig.json / eslint.config.js / package.json
└── CHANGELOG.md / README.md / PROMPT.md
```

---

## 核心模块说明

### 1. translation-core（翻译核心）

执行实际翻译工作的核心引擎。

- `dictionaryManager.js`：词典加载、哈希索引、Trie 树与缓存查询
- `selectorUtils/`：筛选需要翻译的元素（`patterns` / `matchers` / `skipTags` / `skipIdsEntity` / `skipIdsTechnical`）；实体 / 技术 id 与 class 跳过规则锚定编号后缀、技术哈希与词边界，避免误伤语义标识
- `elementTranslator/`：单元素翻译与关键区域兜底；`engine/` 为注册表对账引擎（`registry` / `textPlan` / `groupPlan` / `attributePlan` / `elementReconcile` / `policy`）；`reconcileBatch` 固定 `elements → subtrees → texts` 顺序
- `partialTranslator.js`：基于 Trie 树的部分匹配；`patternDates.js` / `patternRules.js` / `patternTranslations.js`：日期与模板规则
- `translator.js` / `identifierGuard.js` / `restoreOriginals.js`：翻译编排、标识符跳过守卫、英文原文还原
- `performanceMonitor.js` / `cacheController.js` / `lifecycle.js`：性能统计、缓存治理与初始化清理

### 2. page-monitor（页面监控）

- `domObserver.js`：单观察器承载全页变更，`mutationQueue.js` 做 Set 去重与批次调度
- `pathListener.js`：监听路由变化，检测 SPA 页面切换；popstate 仅注册一次并在 `stop()` 注销
- `state.js`：页面监控运行状态（路径 / 模式 / 卸载标记 / DOM 缓存）

### 3. core（基础设施）

- `cacheManager.js`：LRU 缓存；`trie.js`：Trie 树结构
- `errorHandler/`：分级错误处理与恢复
- `pageModeDetector.js`：页面模式探测；`pageLifecycle.js`：页面卸载事件统一注册；`languageMode.js`：页面语言模式

### 4. ui（用户界面，`src/userscript/ui/`）

- `configUI/index.js`：配置面板主类与全局单例；`store.js`：配置持久化；`renderer.js`：面板渲染
- `bootstrap.js`：合并悬浮胶囊（「中 / EN」语言分段 + 设置齿轮）与用户脚本菜单命令；`dragController.js`：胶囊拖动与位置记忆（50ms 合成 click 抑制、键盘点击放行）；`panelFocus.js`：Esc 关闭、Tab 焦点循环与关闭后焦点还原；`languageSwitch.js` / `settingsForm.js`：语言切换与设置读写（含默认配置快照）
- `components/dom.js`：面板 DOM 构建原语；`components/perfPanel.js`：性能监控面板
- `styles/configUI/*`：面板样式（base / buttons / components / metrics / floating）

### 5. 采集工作台（Next.js）

- `src/app/page.tsx`：采集控制台服务端外壳；交互收敛在 `src/components/CollectorConsole.tsx` 客户端岛
- 五页（`/`、`/overview`、`/coverage`、`/dictionary`、`/dictionary/manage`）全部声明 `export const dynamic = 'force-dynamic'`；`overview` 与 `coverage` 提供项目概览、覆盖率看板的 `force-dynamic` 服务端实时统计
- `src/components/Shell.tsx` / `TopNav.tsx` / `navItems.ts`：服务端外壳、顶部导航与导航唯一数据源；导航链接统一 `prefetch={false}`；`Shell.tsx:19` 直接 `import { VERSION } from '@/userscript/version'`
- `src/lib/seo/site.ts` / `page-metadata.ts`：站点地址与页面元数据唯一来源；`icon.svg` / `manifest.ts`：站点图标与 Web App Manifest
- `src/components/CollectorConsole.tsx` 叶组件：`ScriptInjector`（探针复制）、`DataCenter`（文本/批量归集 + JSON 导出）、`PreviewTable`（词条预览）、`Dashboard`（实时进度/终端/备份）
- `src/hooks/useCollector.ts` + `collector-types.ts` / `collector-constants.ts` / `collector-sse.ts`：采集状态与 SSE 事件流解析
- `src/lib/collect/collector-core.js`：页面抓取与采集编排（唯一实现）；`text-analysis.js` / `text-match.js`：进程内词典分析
- `src/lib/collect/url-guard-resolve.js` / `fetch-pinned.js`：DNS 解析公网 IP 校验与连接层 IP 钉扎，防 DNS rebinding；`fetch-transport.js` / `page-navigation-utils.js`：按 domain 匹配 Cookie、跨域跳转剥离与同源注入
- `src/lib/collect/fetch-collector.js` / `html-text-extractor.js`：无浏览器回退抓取（服务端 fetch、逐跳重定向 SSRF 校验、零依赖 HTML 文本提取）
- `src/lib/collect/extract-page-text.js`：浏览器端自包含文本提取（经 `page.evaluate` 注入）
- `src/lib/collect/page-navigation.js`：导航超时降级、hydration 等待、滚动懒加载、指数退避重试
- `src/lib/collect/url-guard.js`（SSRF）、`browser-resolver.js` / `browser-semaphore.js`（浏览器解析与并发限流）、`api-guard.ts`（鉴权 + 限流）、`sse-stream.ts`（SSE 工厂）、`coverage-report.ts`（覆盖率统计）、`project-metrics.ts`（磁盘指标）
- 命令行工具：`scripts/collect-dict.cjs`（词典采集/清洗/分析）、`dict-report.cjs`、`collect-history.cjs`、`history-diff.cjs`、`coverage.cjs`、`merge-dictionaries.cjs`
- `src/app/api/*/route.ts`：`text/event-stream` 流式接口（`createSseResponse` 统一心跳/取消）
- `src/proxy.ts`：附加 nonce CSP 与安全响应头

---

## 开发规范

> 分支策略、提交信息格式、代码审查流程、质量门禁与测试规范的唯一权威正文见 [development.md](./development.md)；编码风格与命名见 [coding-style.md](./coding-style.md)。本节仅保留版本号管理要点。

### 版本号管理

- **格式**：SemVer（主版本.次版本.修订号）
- **单一版本源**：`src/userscript/version.js` 的 `VERSION`；`package.json` 为 `scripts/check-version-consistency.cjs` 的槽位一致性校验基准（7 个槽位）
- **升级规则**：任意修改至少升 patch；新功能升 minor；破坏性变更升 major
- **仅更新被改动文件的头注释版本号**，禁止全仓库批量刷写

---

## 构建与发布

```bash
npm run build:userscript  # 构建用户脚本 → build/GitHub_zh-cn.user.js
npm run validate          # 词典完整性 + 翻译抽样 + 单元测试 + 产物一致性
npm run test:unit         # node --test scripts/collect-tests（27 条用例）
npm run check:artifact    # 产物逐字节一致性、语法与 @version 校验
npm run dev               # 启动 Next 采集工作台
npm run build             # 构建工作台（= build:web）
npm run lint              # 代码检查
npm test                  # 质量流水线：lint → lint:length → lint:dict → lint:i18n → test:unit → build
```

完整命令表见 [development.md §2](./development.md)（权威来源为 `package.json` 的 `scripts`）。

发布为**全自动**：更新单一版本源与全部版本槽位并重建产物 → 推送 `main` → CI 全量检查通过后自动创建 `v<版本号>` tag 与 GitHub Release（幂等护栏防重复发布）。操作手册见 [release-process.md](./release-process.md)。

---

## 开发现状

> 单一版本源 `src/userscript/version.js`；变更历史见 [CHANGELOG.md](../CHANGELOG.md)，活动任务见 [tasks.md](./tasks.md)。

### 当前版本与双链路

- 当前版本 **v2.6.1**（2026-12-30）。
- 双链路：① 用户脚本引擎（核心交付物 `build/GitHub_zh-cn.user.js`）；② 词典采集工作台（Next.js 16 App Router，五页 `/`、`/overview`、`/coverage`、`/dictionary`、`/dictionary/manage`，全部 `force-dynamic`）。两链路无业务逻辑互调，仅共享词典数据、版本常量与 `src/utils` 通用口径（含 `entryRules.js` 词条判定；工作台直接 `import { VERSION } from '@/userscript/version'`，见 `src/components/Shell.tsx:19`、`src/lib/dictionary/project-metrics.ts:11`）。

### 量化指标

量化指标随发版由对应命令实算，**禁止手填**（最近实算：2026-12-30 v2.6.1 基线，HEAD `db8237d`）：

| 指标 | 数值 | 采集方式 |
|------|------|---------|
| `src/` 源码文件数 | 216 | 递归统计 `.js/.cjs/.mjs/.ts/.tsx/.css` |
| `src/` 源码非空行数 | 17878 | 同上，按非空行计数 |
| 用户脚本源码规模 | 75 文件 / 6501 行 | `src/userscript/**/*.js`（非空行） |
| 用户脚本纳入模块数 | 111 | `resolveModules()`（`scripts/build/build.cjs`） |
| 用户脚本孤立模块数 | 2（`utils/logger.js`、`utils/tools/dictionaryStats.js`，均为工作台侧活代码） | 同上 |
| 构建期循环引用 | 0 | 同上 |
| 用户脚本产物大小 | 374.64 KB（383627 字节） | `build/GitHub_zh-cn.user.js` |
| 翻译词典词条数 | 2295 | `mergeAllDictionaries()` 合并计数（`npm run lint:dict`） |
| 词典分册数 | 28 | `src/dictionaries/registry.js` |
| 词典跨分册重复键 | 0 | `npm run lint:dict` |
| 翻译抽样回归 | 18 条通过 | `npm run lint:i18n` |
| 单元测试 | 27 条用例 / 8 个 `.test.cjs`（全部通过） | `npm run test:unit` |
| 产物一致性门禁 | 111 模块 / 383627 字节逐字节一致、`@version 2.6.1`、语法通过 | `npm run check:artifact` |
| 版本槽位一致 | 7 槽位（package.json / lock×2 / version.js / CHANGELOG / README / 产物 @version） | `node scripts/check-version-consistency.cjs` |
| 旧仓库名残留 | 0（扫描 305 个文件） | `node scripts/check-repo-name.cjs` |
| 原型资源数 | 3 个自包含 HTML（prototype / wireframes / app） | `prototype/` |
| 工作台页面路由 | 5（全部 `force-dynamic`） | `src/components/navItems.ts` + `src/app/**/page.tsx` |
| 代码检查 / 类型检查 / 行数门禁 / 格式检查 | 0 error / 0 warning；typecheck 通过；243 个代码文件均 ≤200 行；Prettier 通过 | `lint` / `typecheck` / `lint:length` / `format:check` |
| 工作台构建 | 通过 | `npm run build` |

> 工作台「项目概览」页（`/overview`）提供多数指标的服务端实时统计；手工数字仅作快照。

### 已完成能力

- **用户脚本引擎**：静态/动态翻译、页面正文补译、Trie 部分匹配与模板规则、对账式单一状态源（React 回写恢复、`elements → subtrees → texts` 批次顺序）、跳过规则锚定收窄、LRU 缓存、中英文切换、可拖动合并悬浮胶囊（50ms 合成 click 抑制）与 `panelFocus.js` 焦点管理、配置面板 + 性能监控、自动更新、标识符保护。
- **采集工作台**：探针一键复制、文本粘贴/批量 URL 采集（Headless 或服务端 fetch 回退）、DNS 解析公网 IP 钉扎与 Cookie 域边界、词条预览表、实时处理中心、JSON 导出、项目概览、覆盖率看板、词典助手与词库管理台。
- **工程化**：依赖图构建 + 孤立模块检测、ESLint（Flat）/ Prettier / Husky + lint-staged、27 条单元测试与产物一致性门禁、CI 流水线（lint → build / security → release / deploy-pages / notify）、GitHub Pages、TS 严格模式、语义化 `id`、单文件 ≤200 行。

### 活动任务

活动任务、优先级与验收要点以 [tasks.md](./tasks.md) 为**唯一清单**，本节不再维护任务条目。

---

## 项目信息

| 属性 | 值 |
|------|------|
| **项目名称** | GitHub_CN 简体中文 |
| **仓库** | https://github.com/sutchan/GitHub_CN |
| **当前版本** | v2.6.1 |
| **核心语言** | JavaScript (ES6+) / TypeScript |
| **目标平台** | 浏览器用户脚本 + Next.js 采集工作台 |
| **默认署名** | Sut |
| **许可证** | GPL-2.0 |

---

## 规范文档索引

完整文档地图、单一权威来源（SSOT）分工与统一术语表见 [README.md](./README.md)；核心规范：[architecture.md](./architecture.md)、[development.md](./development.md)、[coding-style.md](./coding-style.md)、[prototype.md](./prototype.md)、[tasks.md](./tasks.md)。
