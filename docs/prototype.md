# 词典采集工作台原型设计

> 版本：**v2.6.1** ｜ 版本权威源：`src/userscript/version.js`
>
> 说明：本文档描述「词典采集工作台」的原型规格与其真实实现映射。可交互高保真原型位于 [`prototype/`](../prototype/)：[高保真原型（采集流程）](../prototype/prototype.html) 与 [组件库规范 Wireframes](../prototype/wireframes.html)。
>
> 注：翻译用户脚本（配置面板 `ui/configUI`、翻译核心 `translationCore` 等）为另一子系统，其规格见 [架构设计](./architecture.md)，不在本文档范围内；HTTP 接口契约见 [api.md](./api.md) 与 [openapi.yaml](./openapi.yaml)。

## 目录

- [1. 产品定位与概览](#1-产品定位与概览)
- [2. 整体架构流程](#2-整体架构流程)
- [3. 采集流程：三步闭环](#3-采集流程三步闭环)
- [4. API 契约与限流](#4-api-契约与限流)
- [5. 数据中心与清洗结果预览](#5-数据中心与清洗结果预览)
- [6. 引擎实时处理中心](#6-引擎实时处理中心)
- [7. 原型 ↔ 实现映射](#7-原型--实现映射)
- [8. 关键数据结构](#8-关键数据结构)
- [9. 错误处理](#9-错误处理)
- [10. 版本历史](#10-版本历史)

## 1. 产品定位与概览

```
┌─────────────────────────────────────────────────────────────────┐
│                       词典采集工作台                            │
│       从 GitHub 原生界面抓取 UI 词条 → 沉淀中文本地化词典          │
└─────────────────────────────────────────────────────────────────┘
        │
        ├── 探针脚本：在 GitHub 页面控制台执行 PROBE_SCRIPT 提取可见 UI 文本
        ├── 文本粘贴 / 批量 URL：人工归集，或服务端抓取（有浏览器用 Headless，无浏览器回退 fetch）
        └── 解析入库：清洗 → 匹配现有词典 → 生成待翻译报告 + 历史趋势
```

- 形态：Next.js（App Router）应用，入口 `src/app/`。
- 五页面（由 `src/components/navItems.ts` 的 `NAV_ITEMS` 定义，类型 `NavSection`）：
  - `/`（采集控制台，`CollectorConsole` 客户端岛）
  - `/overview`（项目概览：指标卡片 + 采集趋势 + 能力清单）
  - `/coverage`（覆盖率看板：整体覆盖率 + 按文件细分 + Top-N 缺口 + 重复/冲突检测，T22）
  - `/dictionary`（词典助手：翻译建议 + 采纳导出）
  - `/dictionary/manage`（词库管理台：审阅 / 合并 / 历史 / 导入导出）

  > 设计系统展示由 `prototype/wireframes.html` 与 `prototype/app.html` 承载，应用不设 `/design` 路由。
- 公共骨架：`src/components/Shell.tsx`（顶部导航 `TopNav` + 页头 + 内容 + 页脚）。
- 页脚（应用与三个静态原型一致）：展示 `V<版本>· build <10 位 yymmddhhmm 编号>`（当前版本如 `V2.6.1· build <yymmddhhmm>`）；应用由 `NEXT_PUBLIC_BUILD_ID` 构建注入，静态原型由内联脚本依 `document.lastModified` 生成。语义化 id：`site-footer` / `site-footer-meta` / `site-footer-version` / `site-footer-build`，原型为 `proto-footer` / `app-footer` / `wf-footer` 及其 `*-footer-version` / `*-footer-build`。详见 [coding-style.md §15](./coding-style.md#15-页脚版本信息)。
- 页面级内容区 id 由 `Shell` 按导航项生成 `page-<active>`（如 `page-overview`、`page-coverage`），便于调试定位与 e2e 选择器。
- SEO 与静态资源：`src/app/icon.svg`（站点图标）、`src/app/manifest.ts`（`/manifest.webmanifest`）；各路由经 `src/lib/seo/page-metadata.ts` 声明独立 title / description / canonical / Open Graph / Twitter Card（站点常量源自 `src/lib/seo/site.ts`）；`TopNav` 与页脚导航链接统一 `prefetch={false}`，不主动预取路由。

## 2. 整体架构流程

```
┌──────────────────────────────────────────────────────────────────────┐
│                              浏览器 / 用户                            │
│   GitHub 页面控制台执行 PROBE_SCRIPT        或    工作台粘贴文本/批量URL  │
└───────────────┬───────────────────────────────────────┬──────────────┘
                │ 复制文本                                  │ 提交 {data}/{urls}
                ▼                                          ▼
        ┌───────────────┐                      ┌──────────────────────────┐
        │  DataCenter   │                      │  POST /api/collect        │
        │ (文本粘贴)     │                      │  POST /api/batch-collect   │
        └──────┬────────┘                      └────────────┬─────────────┘
               │ {data}                                     │ {urls}
               ▼                                            ▼
        ┌──────────────────────────────────────────────────────────┐
        │                     Route Handler                         │
        │  processRawData / collectFromUrls  →  SSE(text/event-stream)│
        └───────┬───────────────────────────────────────┬──────────┘
                │                                        │
                ▼                                        ▼
        ┌────────────────┐                      ┌─────────────────────────┐
        │ 文本按行收集     │                      │ url-guard(SSRF)         │
        │ （不写临时文件）  │                      │ 浏览器可用→puppeteer    │
        │ runTextAnalysis │                      │ 不可用→fetch 抓取        │
        └───────┬────────┘                      └───────────┬─────────────┘
                │                                          │ 可见 UI 文本
                ▼                                          ▼
        ┌─────────────────────────────────────────────────┐
        │  text-analysis.js（进程内，无子进程）              │
        │  analyzeTexts：合并词典 + normalizeText +         │
        │  findUntranslated → SSE log/progress/done        │
        └───────────────┬─────────────────────────────────┘
                        ▼
        ┌─────────────────────────────────────────────────┐
        │  SSE 实时回传（log / progress / term / done）       │
        └─────────────────────────────────────────────────┘
```

关键模块（位于 `src/lib/` 的 `collect/` `dictionary/` `http/` 子目录，除非注明）：
- `collect/collector-core.js`：流水线唯一实现（`collectFromUrls` / `processRawData` 异步生成器）。
- `collect/collector-logic.ts`：类型门面，导出 `CollectEvent`、`CollectErrorCode`。
- `collect/extract-page-text.js`：`extractPageText(minLength,maxLength)` 自包含纯函数，可经 `page.evaluate` 注入。
- `collect/batch-collector.js`、`collect/page-navigation.js`：批量抓取、超时回退与重试。
- `collect/fetch-collector.js` / `collect/fetch-transport.js` / `collect/html-text-extractor.js`：无浏览器时的服务端 fetch 抓取回退（逐跳重定向 SSRF 校验、零依赖 HTML 文本提取）。
- `collect/text-analysis.js` / `collect/text-match.js`、`http/request-body/`、`collect/url-guard.js`、`collect/browser-resolver.js`、`collect/browser-semaphore.js`、`collect/collect-codes.js`、`dictionary/project-metrics.ts`。
- 命令行工具脚本（`scripts/`）：`scripts/collect-dict.cjs`（CLI 清洗/报告）、`scripts/dict-report.cjs`、`scripts/collect-history.cjs`（采集接口不再 spawn 这些脚本）。

## 3. 采集流程：三步闭环

```
植入探针 ─────► 归集词条 ─────► 解析入库
（提取文本）    （收集输入）     （清洗 + 匹配 + 报告）
```

对应 `src/components/CollectorConsole.tsx` 的 `STEPS = ['植入探针','归集词条','解析入库']`。

### 3.1 植入探针

- 原型：`ct-code` 展示 `document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)` 脚本，配「复制」按钮。
- 实现：`src/components/ScriptInjector.tsx` 的 `PROBE_SCRIPT`（同样基于 TreeWalker）；运行时真实提取由 `src/lib/collect/extract-page-text.js` 完成。
- `extractPageText`：作用域根 `resolveScopeRoot()`（`#react-app` → `.application-main` → `document.body`）；跳过 `SKIP_TAGS`（script/style/code/pre/input…）、噪声类、`aria-hidden`/`hidden`/`display:none`/`visibility:hidden`；返回文本块数组（最小长度 2，最大 300）。

### 3.2 归集词条

- 原型：`ct-card` 数据中心，标签「文本粘贴 / 批量 URL」。
- 实现：`src/components/DataCenter.tsx`（tab `manual` / `url`，`downloadTermsAsJson` 导出 `{exportedAt, total, terms: TermEntry[]}`，其中 `TermEntry = { text, status }`，按钮「智能清洗 / 导出 JSON / 开始分析 / 启动批量自动抓取」）。
- 入口 API：
  - `POST /api/collect`：`{ data: string }`（文本粘贴通道）。
  - `POST /api/batch-collect`：`{ urls: string[] }`（批量抓取通道，上限 `MAX_COLLECT_URLS = 20`）。
- `collectFromUrls`：`guardUrl` SSRF 校验 → `acquireBrowserSlot` 信号量限流（`MAX_CONCURRENT_BROWSERS = 2`）→ 浏览器可用时 `puppeteer.launch` → `collectBatch`（`MAX_CONCURRENT_PAGES = 3` 组内并发）；不可用时 `collectFetchBatch`（fetch 抓取 + `extractTextFromHtml`，并发 ≤ 3）→ 文本 `Set` → `runTextAnalysis`；`finally` 中释放浏览器与信号量槽。

### 3.3 解析入库

- 实现：`text-analysis.js` `runTextAnalysis(texts, { signal, dictionary })` 在进程内调用 `analyzeTexts`（`mergeAllDictionaries` 合并 `src/dictionaries`），产出 `log` / `term` / `done` 事件；`done.code` 成功时为 `0`；取消时发 `error`（`INPUT_INVALID`）且不下发 `done`。
- `text-match.js`：`normalizeText()`（解码 HTML 实体 / 压缩空白 / 去首尾标点）、`findUntranslated(texts, dictionary)`（精确 + 归一化大小写不敏感 + 占位符剥离匹配，返回 `{untranslated, translated}`），口径与 `scripts/collect-dict.cjs` 一致（单测锁定）。
- 命令行工具（`scripts/collect-dict.cjs`、`scripts/dict-report.cjs`、`scripts/collect-history.cjs`）仍可用于离线分析、写 `docs/untranslated-terms.txt` 报告与 `data/collect-history.json` 历史；采集接口本身不再写文件。

## 4. API 契约与限流

```
POST /api/collect        { data: string }          → text/event-stream (SSE)
POST /api/batch-collect  { urls: string[] }         → text/event-stream (SSE)
```

SSE 事件（`CollectEvent`，见 `src/lib/collect/collector-logic.ts`）：
```
{ type: 'log' | 'error' | 'progress' | 'done' | 'term', message?, data?, code? }
```
- `term.data`：`{ text }`，逐条仅下发前 `MAX_STREAM_TERMS = 50` 条；`done.data.terms` 携带完整去重排序后的待翻译词条列表（`string[]`），前端按 `text` 去重补齐。
- `progress.data`：`{ type:'fetch', current, total, url }` 或 `{ type:'analyze' }`，可含 `percent`。
- `code`：错误时取 `CollectErrorCode`；`done` 时为完成码（成功 `0`）；心跳注释帧 `: ping\n\n` 每 15s 发送一次。
- 共通约束：`application/json` 请求体上限 1 MiB，URL 上限 20 个；默认开放仅限流（60s / 30 次每 IP，超限 `429` + `Retry-After`），配置 `COLLECT_API_TOKEN` 后要求 `Authorization: Bearer <token>`。完整契约、错误码与示例见 [api.md](./api.md) 与 [openapi.yaml](./openapi.yaml)。

限流与防护常量：
| 常量 | 值 | 位置 |
|------|-----|------|
| `MAX_COLLECT_URLS` | 20 | `http/request-body/index.js`（校验与执行共用） |
| `MAX_CONCURRENT_BROWSERS` | 2 | `browser-semaphore.js` |
| `MAX_CONCURRENT_PAGES` | 3 | `batch-collector.js` |
| `NAVIGATION_TIMEOUT_MS` | 30000 | `page-navigation.js` |
| `HYDRATION_TIMEOUT_MS` | 15000 | `page-navigation.js` |

前端消费：`src/hooks/useCollector.ts` 的 `handleStream`（按 `\n\n` 切分、`data: ` 前缀、JSON 解析、`applyEvent` 分发），`runRequest` 用 `AbortController` 取消上一次流。

## 5. 数据中心与清洗结果预览

- 数据中心：`DataCenter.tsx` —— 标签切换「文本粘贴 / 批量 URL」，导出 JSON（`downloadTermsAsJson`），触发「开始分析」调用对应 API。
- 清洗结果预览：`PreviewTable.tsx` —— 表列「序号 / 采集词条 / 状态」，`STATUS_LABELS`（`untranslated → 待翻译`，`translated → 已翻译`）。
- 说明：原型中「智能清洗」按钮与「待翻译/已翻译」两状态示例为静态展示；真实清洗与状态判定由后端 `text-analysis.js` 经 SSE 下发结构化 `term` 事件（前端直接消费 `term` 事件，不再解析文本输出）。

## 6. 引擎实时处理中心

- 原型：`ct-progress-card` / `ct-terminal` / `ct-status-indicator` / `ct-progress-track` / `ct-log-line`，含「Processing」状态、进度条、SSE 终端日志、自动备份提示。
- 实现：`Dashboard.tsx`（`progress-card` / `backup-pill` / `terminal`），数据来自 `CollectEvent`（`progress.percent`、`log-line` 含 `log-time`/`log-msg`/`log-code`）。
- 超时回退（真实落点 `src/lib/collect/page-navigation.js`）：
  - `gotoWithFallback`：优先 `networkidle2`，`TimeoutError` 降级 `domcontentloaded` + 固定等待。
  - `waitForHydration`：超时降级不阻塞。
  - `navigateWithRetry`：`RETRY_MAX=3`，指数退避 `computeBackoffDelay`（`BACKOFF_BASE_MS=1000`），`isRetryable`（超时 / 网络 / 429 / 5xx）。
  - 注：原型「抓取超时，回退到文本粘贴通道」为装饰文本，真实回退发生在服务端批量抓取内部，不切换通道。
- 自动备份 / 历史（真实落点 `scripts/dict-report.cjs` + `scripts/collect-history.cjs` 写 `data/collect-history.json`、`docs/untranslated-terms.txt`，由 `/overview` 展示趋势）。原型中「系统自动备份已开启」为静态文案，当前 Next.js 控制台无独立备份逻辑。

## 7. 原型 ↔ 实现映射

| 原型区块 | 原型呈现 | 真实代码落点 |
|----------|----------|--------------|
| 三步闭环 | `ct-steps` | `CollectorConsole.tsx` `STEPS`；`ScriptInjector`→`DataCenter`→`collector-core`+`text-analysis` |
| 探针脚本 | `ct-code` TreeWalker | `ScriptInjector.tsx` `PROBE_SCRIPT`；`extract-page-text.js` `extractPageText` |
| 数据中心 | 文本粘贴 / 批量 URL | `DataCenter.tsx`；`/api/collect`、`/api/batch-collect` |
| 清洗结果预览 | 8 条两状态表 | `PreviewTable.tsx` `STATUS_LABELS` |
| 引擎实时处理中心 | 进度 + SSE 终端 + 备份提示 | `Dashboard.tsx` + `useCollector.ts`；`page-navigation.js` 超时回退 |
| 覆盖率 / 缺口看板 | 覆盖率进度条 + Top-N 缺口 + 冲突检测 | `src/app/coverage/page.tsx` + `src/lib/dictionary/coverage-report.ts`；`src/app/styles/coverage.css` |

## 8. 关键数据结构

```
CollectEvent = {
  type: 'log' | 'error' | 'progress' | 'done' | 'term',
  message?: string,
  data?: { type:'fetch', current, total, url } | { type:'analyze' } | ...,
  code?: CollectErrorCode
}

CollectErrorCode = {
  UNKNOWN: 9000, MISSING_DEPENDENCY: 1001, FETCH_FAILED: 2001,
  SUBPROCESS_FAILED: 2002, BROWSER_LAUNCH_FAILED: 2003,
  INPUT_INVALID: 3001, INVALID_URL: 3002
}

```

### 8.1 数据中心导出与导入契约

- 导出（`src/components/data-center/download-terms.ts` 的 `downloadTermsAsJson`）：
  `{ exportedAt: string, total: number, terms: TermEntry[] }`，其中 `TermEntry = { text: string, status: 'untranslated' | 'translated' }`，`total = terms.length`。`terms` **不是** `string[]`。
- 导入（`src/lib/dictionary/dictionary-io.js` 的 `parseImportedDictionary`）：支持扁平对象 `{ en: zh }`、条目数组 `[{ key, value }]` 以及上述采集导出包装格式 `{ exportedAt, total, terms: [{ text, status }] }`。包装格式定位为「待补译清单」而非可入库词典：只消费 `terms`，显式忽略 `exportedAt` / `total` 等元数据；条目缺 `value` 时写入「待翻译: <text>」占位并被 `isTranslatableEntry` 拒绝计入 `skipped`，若全为未补译条目则返回提示先补译文。空键、空值、「待翻译: 」占位值与 `key === value` 恒等译文一律不入库；`buildDictionaryPatch` / `applyPatch` 同样拒绝用恒等译文或占位值覆盖既有键，`scripts/check-dictionary.cjs` 对全部 28 分册执行同样的硬失败校验。

## 9. 错误处理

- 输入校验：`/api/collect` 非字符串 / 空 → 400 `{error:'没有提供数据'}`；`/api/batch-collect` `urls` 超限 → 400 `{error}`；`400` / `401` / `413` / `429` 返回 JSON 而非 SSE，详见 [api.md §1](./api.md#1-总则)。
- SSRF 防护：`url-guard.js` `guardUrl` 仅允许 http/https，拒绝 localhost / 内网 / 链路本地 / 云元数据（`PRIVATE_IPV4_PATTERN`、`PRIVATE_IPV6_PATTERN`、`BLOCKED_HOSTNAMES`）；非法项发 `INVALID_URL` 事件。
- 无双头浏览器降级：`loadPuppeteerCore` / `resolveBrowserExecutable` 失败或启动异常 → 自动回退 `collectFetchBatch`（服务端 fetch），不向 UI 暴露开发者指令；fetch 路径逐跳校验重定向地址并限制超时 / 响应体大小。
- 进程内分析：不再 spawn 子进程与写临时文件，`finally` 仅回收浏览器实例与信号量槽。
- 重试与退避：见 §6 `navigateWithRetry` 指数退避。

## 10. 版本历史

变更记录统一维护在根目录 [CHANGELOG.md](../CHANGELOG.md)（含 1.9.x 至今的全部版本），本原型文档不再重复维护版本历史表。