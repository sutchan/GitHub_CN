# 安装部署指南

> 版本：**v2.6.1** ｜ 版本权威源：`package.json`（发布 / 门禁）、`src/userscript/version.js`（构建内联）
> 7 个版本槽位由 `node scripts/check-version-consistency.cjs` 统一校验（清单见 [development.md §8.2](./development.md#82-版本同步清单)）。
> 本文件是**安装与多环境部署的唯一权威正文**。环境变量全表见 [development.md §1.1](./development.md#11-环境变量)；npm 命令以 `package.json` 的 `scripts` 为准（镜像见 [development.md §2](./development.md#2-命令速查)）；自托管采集服务的专属部署见 [collect-service.md](./collect-service.md)；API 验证方法见 [api.md](./api.md)。

## 目录

- [1. 环境依赖清单](#1-环境依赖清单)
- [2. 本地安装与验证](#2-本地安装与验证)
- [3. 部署形态总览（多环境矩阵）](#3-部署形态总览多环境矩阵)
- [4. 本地开发环境](#4-本地开发环境)
- [5. 生产自托管（Node 服务器）](#5-生产自托管node-服务器)
- [6. serverless 部署（EdgeOne / Vercel）](#6-serverless-部署edgeone--vercel)
- [7. GitHub Pages（静态资产站点）](#7-github-pages静态资产站点)
- [8. 用户脚本分发](#8-用户脚本分发)
- [9. 部署后验证清单](#9-部署后验证清单)
- [10. 升级与回滚](#10-升级与回滚)
- [11. 相关文档](#11-相关文档)

---

## 1. 环境依赖清单

| 依赖 | 版本要求 | 用途 | 必需性 |
|------|---------|------|--------|
| Node.js | **26.x**（`>=26 <27`，`package.json` `engines`；与 CI 一致，Active LTS） | 工作台 / 构建工具链 / 采集服务 | 部署工作台或采集服务时必需 |
| npm | 随 Node 26 分发 | 依赖安装与脚本 | 必需 |
| Chrome / Edge | 现代版本（系统安装即可） | 批量 URL 采集的 Headless 内核（`puppeteer-core` 不自带）；未安装时自动回退服务端 fetch 抓取 | 可选（推荐） |
| Git | 现代版本 | 源码获取与产物一致性校验（`git show HEAD:build/GitHub_zh-cn.user.js`） | 必需 |
| Tampermonkey / Greasemonkey | — | 用户脚本运行环境 | 仅安装用户脚本的用户需要 |

### 1.1 浏览器内核探测

浏览器自动探测失败时用 `PUPPETEER_EXECUTABLE_PATH` 显式指定内核路径（经 `src/lib/collect/browser-resolver.js` 解析）。容器镜像同样需自行安装 Chromium 或挂载宿主浏览器，`puppeteer-core` 不会自动下载内核（详见 [collect-service.md §3.6](./collect-service.md#36-进程保活与反向代理建议)）。

## 2. 本地安装与验证

### 2.1 安装命令

```bash
git clone https://github.com/sutchan/GitHub_CN.git
cd GitHub_CN
npm ci          # 按锁文件安装依赖，并自动安装 Husky 钩子（prepare）
npm test        # 质量流水线：lint → 行数门禁 → 词典/翻译校验 → 采集核心单测 → Next 构建
```

### 2.2 验证口径

`npm test` 全绿即安装成功，覆盖：`lint`（0 error）、`lint:length`（代码文件 ≤ 200 行）、`lint:dict` / `lint:i18n`（词典完整性与翻译抽样）、`test:unit`（27 个采集核心单测）与 `build`（Next 构建）。发布前另须通过 `npm run format:check`、`npm run typecheck`、`node scripts/check-version-consistency.cjs` 与 `npm run validate`（见 [development.md §2 / §6](./development.md#6-质量门禁与-ci)）。

## 3. 部署形态总览（多环境矩阵）

| 部署形态 | 工作台页面 | 词典建议 API | 批量采集 API | 适用场景 |
|---------|-----------|-------------|-------------|---------|
| 本地开发（`npm run dev`） | ✅ | ✅ | ✅（优先本机浏览器，无浏览器自动回退 fetch） | 日常开发 / 自用 |
| 生产自托管（`npm run start`） | ✅ | ✅ | ✅（优先宿主机浏览器，无浏览器自动回退 fetch） | 团队 / 个人服务器完整功能 |
| serverless（EdgeOne / Vercel） | ✅ | ✅ | ✅（自动回退服务端 fetch；需真实浏览器渲染时可配置 `COLLECT_SERVICE_URL` 代理） | 免运维托管 |
| GitHub Pages | ❌（仅静态仓库文件） | ❌ | ❌ | 文档 / 原型静态预览 |
| 用户脚本（Release 资产） | — | — | — | GitHub 界面汉化（无需部署） |

> 核心约束：**批量 URL 采集不再强制要求本地浏览器**——无浏览器（含 serverless）自动回退服务端 fetch 抓取（SSRF 校验逐跳重定向并做 DNS 钉扎，限制超时与响应体大小）；文本采集与词典分析在进程内完成。需要真实浏览器渲染页面或集中分流时，再按 §5.2 / §6 配置自托管采集服务（见 [collect-service.md](./collect-service.md)）。

## 4. 本地开发环境

```bash
npm ci
npm run dev           # http://localhost:3000
```

- 可选：启动独立采集服务联调（默认 `127.0.0.1:8787`）：`npm run collect-service`，再设 `COLLECT_SERVICE_URL=http://localhost:8787`。
- 环境变量写入本地 `.env.local`（**禁止提交**，含令牌与 cookie 等敏感凭据）；全表见 [development.md §1.1](./development.md#11-环境变量)。
- 验证：按 §9 清单执行；`npm run validate`（词典完整性 + 翻译抽样 + 采集核心单测 + 产物一致性与语法校验）。

## 5. 生产自托管（Node 服务器）

### 5.1 Next 工作台启动与守护

```bash
npm ci
npm run build         # Next 构建（TS strict 门禁）
npm run build:userscript
npm run start         # 生产服务（默认 3000 端口，可用 PORT 覆盖）
```

要点：

1. **Node 版本**：宿主机固定 **26.x**（`>=26 <27`），与 `engines.node`、CI 及托管平台一致；升级大版本前先按 [development.md §6.2](./development.md#62-ci-流水线githubworkflowsci-cdyml) 更新 CI 并全绿。
2. **进程守护**：pm2 / systemd，防止退出；Next 进程自身未注册 `closeBrowserPool()` 退出钩子，重启时由进程管理器回收子进程与端口。
3. **浏览器内核**：宿主机安装 Chrome / Edge，或设 `PUPPETEER_EXECUTABLE_PATH`。
4. **公网必配**：`COLLECT_API_TOKEN`（工作台 API）、`COLLECT_RATE_LIMIT` / `COLLECT_RATE_WINDOW_MS` 与可信边缘代理头 `COLLECT_TRUSTED_IP_HEADER`（详见 [development.md §1.1](./development.md#11-环境变量)）。
5. **反向代理**：HTTPS 终止；SSE 需关闭代理缓冲（nginx：`proxy_buffering off; proxy_read_timeout 300s;`）；不得移除 CSP 相关安全头（见 [coding-style.md §17](./coding-style.md#17-安全红线)）。
6. **发布方式**：推 `main` 后 CI 自动构建并创建 GitHub Release（见 [development.md §8](./development.md#8-版本发布流程)）；服务器以 `git pull` + 重启的方式同步版本。

### 5.2 独立采集服务安全配置

需要真实浏览器渲染或集中分流时，在具备 Chrome / Edge 的主机上启动独立采集服务（完整接口与接入说明见 [collect-service.md](./collect-service.md)）：

```bash
COLLECT_SERVICE_HOST=0.0.0.0 \
COLLECT_SERVICE_PORT=8787 \
COLLECT_SERVICE_TOKEN='你的强令牌' \
COLLECT_SERVICE_ALLOW_IPS='10.0.0.0/8,192.0.2.10,2001:db8::/32' \
npm run collect-service
```

| 配置项 | 默认值 | 作用与约束 |
|--------|--------|------------|
| `COLLECT_SERVICE_HOST` | `127.0.0.1` | **默认仅绑定回环**；绑定非回环地址（含 `0.0.0.0`、局域网 / 公网 IP）必须配 `COLLECT_SERVICE_TOKEN`，否则启动即报错并以退出码 `1` 拒绝启动 |
| `COLLECT_SERVICE_PORT` | `8787` | 监听端口 |
| `COLLECT_SERVICE_TOKEN` | 未配置 | `/api/*` 要求 `Authorization: Bearer <token>`（恒定时间比对）；`/health` 始终免鉴权；与 Next 侧**成对配置同一值** |
| `COLLECT_SERVICE_ALLOW_IPS` | 未配置 | 逗号分隔来源白名单，支持精确 IP、**IPv4 CIDR 与 IPv6 CIDR**（如 `10.0.0.0/8,2001:db8::/32`），IPv4-mapped IPv6 归一化匹配；不匹配返回 `403`，非法条目启动即拒绝（fail-closed）；Express 未启用 `trust proxy` |
| `COLLECT_SERVICE_RATE_LIMIT` / `COLLECT_SERVICE_RATE_WINDOW_MS` | `30` 次 / `60000` ms | 每 IP 固定窗口限流，超限 `429` + `Retry-After`；桶数上限 5000，桶满拒绝新桶（不淘汰活动桶） |
| 请求体上限 | `1mb` | `express.json({ limit: '1mb' })` 与 Next 侧 1 MiB 对齐，超限 `413`；`data` ≤ 1 MiB、`cookies` ≤ 50 条并做字段校验 |
| `COLLECT_PINNED_HOSTS` | 常用 GitHub 主机已内置 | 逗号分隔额外预钉扎主机名，供 `browser-pool.js` 启动期登记 `--host-resolver-rules`（fail-closed，防 DNS rebinding） |
| `COLLECT_SERVICE_STRICT` | 未配置（回退本地） | Next 侧设为 `1` / `true` 时，上游鉴权失败或不可达直接返回 `502`，不静默回退本地采集 |
| `GITHUB_ZH_COOKIES` | 未配置 | 可选登录态 cookie JSON 数组（敏感凭据，勿入库） |
| `PUPPETEER_EXECUTABLE_PATH` | 自动探测 | 浏览器内核路径 |

> 中间件顺序为「来源白名单 + 限流 → Bearer 令牌」，限流先于鉴权，失败令牌同样计入配额。公网部署须在反向代理终止 HTTPS，仅暴露 `/api` 与 `/health`，并把代理 IP 纳入来源白名单。

### 5.3 优雅关闭与进程生命周期

- 独立采集服务收到 `SIGTERM` / `SIGINT` 时停止接收新连接，调用 `closeBrowserPool()` 关闭 Chromium 实例；强制退出超时 `10_000` ms（`server/collect-service/index.js`）。
- 工作台 Next 进程与采集服务可分别启停；采集服务不可达时，Next 在默认非严格模式下回退本地采集（无浏览器则再回退服务端 fetch），或在 `COLLECT_SERVICE_STRICT=1` 下直接报错，便于暴露配置问题。
- 限流计数与浏览器池均为单进程内存态，水平扩容须在各实例独立配置并在边缘层叠加限流。

## 6. serverless 部署（EdgeOne / Vercel）

工作台页面、词典建议 API 可直接部署；批量采集按 W5 决议走代理：

1. 按平台常规流程导入仓库并部署（构建命令 `npm run build`，输出 Next 默认产物）；平台项目的 Node.js 版本选 **26.x**，与 `engines`、CI 一致；`engines` 优先于项目设置，若项目设置被改成其它大版本会输出告知性冲突警告，把项目设置改回 `26.x` 即可消除；
2. 环境变量面板配置（详见 [collect-service.md §4](./collect-service.md#4-next-侧接入工作台--api-路由)）：
   - `COLLECT_SERVICE_URL`：自托管采集服务地址（**非空即启用代理**）；
   - `COLLECT_SERVICE_TOKEN`：与服务端**成对配置同一值**；
   - `COLLECT_SERVICE_STRICT`：可选，开启后上游失败不回退本地；
3. 在具备浏览器的主机上按 §5.2 与 [collect-service.md §3](./collect-service.md#3-服务端部署servercollect-service) 启动采集服务；
4. 验证：工作台发起一次批量采集，Next 日志应见上游透传；服务不可达时默认回退本地并输出「采集服务代理失败，回退本地采集」。

> 限流为单实例内存固定窗口；serverless 多实例计数独立，建议在平台边缘层（WAF / Rate Limiting）叠加限流。

## 7. GitHub Pages（静态资产站点）

CI 的 `deploy-pages` 作业在 push `main` 后把**整个仓库作为静态站点**发布到 GitHub Pages：

- 可访问：`prototype/*.html`（原型走查）、`docs/assets/` 配图、仓库文件浏览；
- **不可用**：Next 工作台与全部 API（Pages 无服务端运行时，仓库亦不含构建产物）；
- 用途：设计走查与文档分发，不是工作台的托管形态——完整功能请用 §5 / §6。

## 8. 用户脚本分发

- **正式渠道**：GitHub Release 资产 `build/GitHub_zh-cn.user.js`（CI 自动构建并校验后发布）；外部脚本渠道 [GreasyFork #610968](https://greasyfork.org/zh-CN/scripts/610968) 与 Release 同源同步。
- **安装步骤**见 `README.md` 安装段；发版与渠道同步流程见 [release-process.md](./release-process.md)。
- 产物每版本重建且经 `npm run validate` 校验（词典完整性、翻译抽样、采集核心单测、与源码及已提交产物的逐字节一致性、`node --check` 语法与 `@version` 版本号），发布以 Release 页对应版本为准，勿从仓库直接引用历史提交的产物。

## 9. 部署后验证清单

| # | 验证项 | 方法 | 通过标准 |
|---|--------|------|---------|
| 1 | 页面可达 | 浏览器打开工作台首页 | 五页导航均可渲染 |
| 2 | 词典建议 | `curl '<host>/api/dictionary/suggest?term=Pull%20request'` | `200` 且 `suggestion` 非空或明确 `null` |
| 3 | 文本采集 | [api.md §8.1](./api.md#81-curl-消费-sse-流) 的 curl SSE 示例 | 收到 `log/progress/done` 帧 |
| 4 | 批量采集 | [api.md §8.1](./api.md#81-curl-消费-sse-流) 的 curl SSE 示例（公网 URL） | 逐 URL `progress` + `done`；无浏览器环境自动回退服务端 fetch 成功 |
| 5 | 鉴权（如配置令牌） | 不带 / 带错 Bearer 请求 | `401`；带正确令牌 `200` |
| 6 | 限流（如调整配置） | 短时间连发超出 `COLLECT_RATE_LIMIT` | `429` + `Retry-After` |
| 7 | 自托管服务（如部署） | `curl https://your-collect-host:8787/health` | `{"ok":true}`；非回环未配令牌时服务拒绝启动 |
| 8 | 版本一致性 | 页脚展示 `V<版本>· build <10 位编号>`；产物 `@version` 与 Release 版本一致 | 三处一致，`node scripts/check-version-consistency.cjs` 退出 0 |
| 9 | SEO 与静态资源 | 查看首页 HTML 的 `<link rel="icon">` / `<link rel="manifest">` / `og:title` / `canonical`；`curl '<host>/icon.svg'` 与 `curl '<host>/manifest.webmanifest'` | 两个静态路径均 `200`；各页 `og:title` / `canonical` 与页面标题、路径一致 |

## 10. 升级与回滚

- **升级**：拉取新版本 → `npm ci` → `npm run build` → `npm run build:userscript` → 重启服务；版本号与变更见 [CHANGELOG.md](../CHANGELOG.md)。
- **回滚**：`git checkout v<目标版本号>`（Release 均带 tag）→ 重复安装步骤；产物可从对应 Release 页重新下载。
- 升级后必跑 §9 验证清单第 1、8 项；数据库 / 词典数据无独立存储（词典随仓库），无数据迁移步骤。

## 11. 相关文档

- [development.md](./development.md) — 开发流程、命令表、环境变量与版本同步清单
- [collect-service.md](./collect-service.md) — 独立采集服务部署、接口契约、接入与排查
- [api.md](./api.md) — SSE 事件协议与调用示例
- [coding-style.md](./coding-style.md) — §9 API 路由规范、§17 安全红线
- [release-process.md](./release-process.md) — 发版操作手册与 GreasyFork 同步
- [CHANGELOG.md](../CHANGELOG.md) — 版本变更记录
