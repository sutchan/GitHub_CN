# 独立采集服务（自托管部署与接入）

> 版本：**v2.6.1** ｜ 版本权威源：`src/userscript/version.js`

本文件是「无浏览器 / serverless 采集」自托管服务的**唯一权威文档**。自 v2.0.2 起，Next 侧在无浏览器环境自动回退服务端 fetch 抓取（文本分析进程内完成），本自托管服务为**可选增强**（需要真实浏览器渲染页面或集中分流时使用）。分支 / 提交 / 编码 / 审查规范见 [development.md](./development.md)，安全红线见 [coding-style.md §17](./coding-style.md#17-安全红线)，文档索引与术语表见 [README.md](./README.md)，本文不重复。

## 目录

- [1. 背景与定位](#1-背景与定位)
- [2. 架构与数据流](#2-架构与数据流)
- [3. 服务端部署（`server/collect-service`）](#3-服务端部署servercollect-service)
- [4. Next 侧接入（工作台 / API 路由）](#4-next-侧接入工作台--api-路由)
- [5. 验证与排查](#5-验证与排查)
- [6. 安全边界与已知限制](#6-安全边界与已知限制)
- [相关文档](#相关文档)

---

## 1. 背景与定位

### 1.1 为什么需要它

- 词典采集工作台常部署在 serverless（EdgeOne / Vercel）等**无浏览器**运行时。v2.0.2 起：文本采集与词典分析在进程内完成，批量 URL 采集在无浏览器时**自动回退服务端 fetch 抓取**（`collectFetchBatch`），无需额外部署即可使用（抓取的是服务端返回的 HTML，不等同于浏览器渲染结果）。
- 当需要真实浏览器渲染（依赖 `puppeteer-core` + Chrome / Edge 内核）或希望把采集流量集中到独立机器时，可使用本自托管服务：**将采集计算下沉到具备浏览器的机器**，对外暴露为独立 HTTP 服务；Next 路由在配置 `COLLECT_SERVICE_URL` 后把采集请求代理给它。默认上游不可用 / 鉴权失败 / 非 2xx 时回退本地采集；启用严格模式后不回退（见 §4.1）。
- 该服务直接复用 `src/lib/collect/collector-core.js` 的全部采集实现，**零额外核心开发**，仅作网络边界封装（Express + SSE）。

---

## 2. 架构与数据流

```
 浏览器 / 用户
      │  POST /api/collect | /api/batch-collect
      ▼
 Next.js 路由 (Node runtime，先经 api-guard 令牌+限流)
  src/app/api/collect/route.ts
  src/app/api/batch-collect/route.ts
      │  读取并校验请求体一次（原始字符串供代理、解析结果供回退）
      │
      ├─ 未配置 COLLECT_SERVICE_URL ──► 本地 collectFromUrls / processRawData
      │                                 （文本分析进程内完成；批量抓取无浏览器时自动回退 fetch）
      │
      └─ 已配置 COLLECT_SERVICE_URL ──► proxyCollectRequest
                                           │  POST ${COLLECT_SERVICE_URL}/api/{kind}
                                           │  透传上游 SSE 流；携带 Bearer（若配令牌）
                                           ▼
                                  自托管采集服务 (默认 127.0.0.1:8787)
                                  server/collect-service/index.js
                                           │  /api 先过 guard（白名单 + 限流）再过 Bearer 鉴权
                                           │  复用 src/lib/collect/collector-core
                                           ▼
                                  browser-pool → Chrome / Edge
                                  （--host-resolver-rules 钉扎公网 IP）

  非严格模式：失败 / 401 / 无 body / 网络错误 / 客户端中断 ⇒ 返回 null ⇒ 路由回退本地采集
  严格模式（COLLECT_SERVICE_STRICT）：401 / 上游异常 ⇒ 返回 502 或上游错误，不回退
```

---

## 3. 服务端部署（`server/collect-service`）

### 3.1 前置要求

- Node **26.x**（`>=26 <27`，见 `package.json` `engines`，与 CI 固定版本一致，Active LTS）。
- 依赖已含：`express@^5`、`puppeteer-core@^25`（位于 `dependencies`，无需额外安装）。
- 一台**可用浏览器**：Chrome / Edge。`puppeteer-core` 不自带内核，自动探测失败时用 `PUPPETEER_EXECUTABLE_PATH` 指定（经 `src/lib/collect/browser-resolver.js` 解析）。

### 3.2 启动与监听边界

```bash
# 方式一：npm 脚本（默认仅监听 127.0.0.1:8787，无鉴权）
npm run collect-service            # = node server/collect-service/index.js

# 方式二：对外监听（必须同时配置强令牌，否则启动即退出）
COLLECT_SERVICE_HOST=0.0.0.0 \
COLLECT_SERVICE_PORT=8787 \
COLLECT_SERVICE_TOKEN='你的强令牌' \
node server/collect-service/index.js
```

- `COLLECT_SERVICE_HOST` 默认为 `127.0.0.1`。绑定**非回环地址**（含 `0.0.0.0`、局域网 IP、公网 IP）时若未配置 `COLLECT_SERVICE_TOKEN`，服务在启动时记录错误并以退出码 `1` 拒绝启动（`server/collect-service/index.js:43-46`）。
- 监听失败（端口占用 / 权限不足）同样记录明确错误并退出；收到 `SIGTERM` / `SIGINT` 时停止接收新连接并关闭浏览器池（强制超时 10s）。

### 3.3 环境变量

| 变量 | 必填 | 说明 |
|------|------|------|
| `COLLECT_SERVICE_HOST` | 否 | 监听地址，默认 `127.0.0.1`；非回环地址必须配 `COLLECT_SERVICE_TOKEN` |
| `COLLECT_SERVICE_PORT` | 否 | 监听端口，默认 `8787` |
| `COLLECT_SERVICE_TOKEN` | **非回环必填** | 配置后 `/api/*` 要求 `Authorization: Bearer <token>`；`/health` 始终免鉴权；恒定时间比对 |
| `COLLECT_SERVICE_ALLOW_IPS` | 否 | 逗号分隔来源 IP 白名单，支持**精确 IP、IPv4 CIDR 与 IPv6 CIDR**（如 `127.0.0.1,10.0.0.0/8,2001:db8::/32`）；IPv4 与 IPv4-mapped IPv6（`::ffff:0:0/96`）归一化匹配；非法条目导致启动失败（fail-closed） |
| `COLLECT_SERVICE_RATE_LIMIT` | 否 | 每 IP 每窗口请求数，默认 `30`；非法值回退默认 |
| `COLLECT_SERVICE_RATE_WINDOW_MS` | 否 | 限流窗口毫秒数，默认 `60000`；非法值回退默认 |
| `COLLECT_PINNED_HOSTS` | 否 | 逗号分隔的额外预钉扎主机名，供 `browser-pool.js` 在启动期解析并登记 `--host-resolver-rules`；常用 GitHub 主机已内置 |
| `GITHUB_ZH_COOKIES` | 否 | 登录态 cookie 的 JSON 数组（T18），用于抓取需鉴权的私有页，例 `[{"name":"user_session","value":"xxx","domain":".github.com"}]`；请求体 `cookies` 字段非空时逐请求覆盖 |
| `PUPPETEER_EXECUTABLE_PATH` | 否 | 指定浏览器内核路径（自动探测失败时使用） |

### 3.4 请求体、鉴权与限流规则

- **请求体上限**：`express.json({ limit: '1mb' })`，与 Next 侧 1 MiB 对齐；超限由 Express 返回 `413`。
- **字段校验**（`server/collect-service/guard.js`）：
  - `/api/collect`：`data` 必须是非空字符串且 ≤ 1 MiB；否则返回 SSE `error` 事件（码 `INPUT_INVALID`）。
  - `/api/batch-collect`：`cookies` 可选，须为数组且 ≤ 50 条；单条 `name` 非空且 ≤ 200、`value` ≤ 4096、`domain` ≤ 253、`path` ≤ 1024；`urls` 复用 `extractUrls` 归一化与上限（≤ 20 条）。非法项不启动浏览器，返回 SSE `error` 事件。
- **中间件顺序**：`/api` 先过 `createServiceGuard()`（来源白名单 + 每 IP 限流），再过 `createTokenAuth()`（Bearer 令牌）；限流先于鉴权，失败令牌同样计入配额。
- **来源白名单**：仅当配置了 `COLLECT_SERVICE_ALLOW_IPS` 时启用；匹配 `req.ip`（精确 IP、IPv4 CIDR 或 IPv6 CIDR，按 BigInt 128 位比较），不匹配返回 `403` + `{"error":"来源 IP 未在白名单内"}`。IPv4-mapped IPv6 地址归一化为对应 IPv4 语义（如 `::ffff:10.1.2.3` 命中 `10.0.0.0/8`）。无法解析的条目（如非法前缀 `2001:db8::/999`）在启动时直接报错退出，绝不静默忽略。Express 未启用 `trust proxy`，`req.ip` 取自 socket 远端地址，客户端无法伪造；反向代理后需把代理 IP 纳入白名单。
- **限流**：进程内 Map 固定窗口（默认 60s 30 次 / IP），桶数上限 5000，超限**拒绝新桶而非淘汰活动桶**（防桶重置绕过）；命中返回 `429` + `Retry-After` + `{"error":"请求过于频繁，请稍后再试"}`。
- **鉴权**：令牌经恒定时间比对（`server/collect-service/auth.js`）；缺失或错误返回 `401` + `{"error":"未授权..."}`；`/health` 始终放行。

### 3.5 接口契约与 SSE 示例

| 方法 | 路径 | 说明 | 请求体 |
|------|------|------|--------|
| `POST` | `/api/collect` | 文本采集，SSE 流式返回 | `{ "data": "<粘贴文本>" }` → `processRawData` |
| `POST` | `/api/batch-collect` | 批量 URL 采集，SSE 流式返回 | `{ "urls": ["https://…"], "cookies"?: [...] }` → `collectFromUrls` |
| `GET`  | `/health`  | 存活探测，**始终免鉴权** | 返回 `{ "ok": true }` |

> SSE 事件帧格式：`data: <JSON>\n\n`；`type` 区分 `log` / `progress` / `done` / `term` / `error`（与 Next 本地采集的 SSE 协议一致，前端无需区分来源；契约见 [api.md](./api.md)）。

```bash
# 健康检查
curl http://127.0.0.1:8787/health
# {"ok":true}

# 文本采集（已启用令牌时）
curl -N -X POST http://127.0.0.1:8787/api/collect \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <COLLECT_SERVICE_TOKEN>' \
  -d '{"data":"GitHub Repository Pull Request"}'
# data: {"type":"progress","data":{"type":"analyze"}}
# data: {"type":"term","data":{"text":"Repository"}}
# data: {"type":"done","code":0,"data":{"terms":["Repository"]}}

# 参数非法时仍为 SSE 错误事件（HTTP 200，code 为 CollectErrorCode.INPUT_INVALID = 3001）
# data: {"type":"error","message":"data 必须是非空字符串且不超过 1 MiB","code":3001}
```

> 鉴权 / 白名单 / 限流失败为普通 JSON 错误响应（`401` / `403` / `429`），不是 SSE 帧。

### 3.6 进程保活与反向代理（建议）

- **保活**：用 `pm2` / `systemd` / `docker` 守护进程，避免退出后采集回退本地。
- **容器化注意**：镜像内需安装 Chromium（或挂载宿主浏览器），并设 `PUPPETEER_EXECUTABLE_PATH`；`puppeteer-core` 不会自动下载内核。
- **反代（nginx / caddy）**：仅暴露 `/api` 与 `/health`，开启 HTTPS，按需要限制来源 IP；`/health` 用于负载均衡探活。因 Express 未启用 `trust proxy`，反代后所有客户端共享代理 IP，白名单与限流须按代理拓扑配置。

---

## 4. Next 侧接入（工作台 / API 路由）

### 4.1 启用代理与严格模式

在 Next 运行环境（EdgeOne / Vercel 环境变量面板）设置：

```bash
COLLECT_SERVICE_URL=https://your-collect-host:8787   # 非空即启用代理
COLLECT_SERVICE_TOKEN=你的强令牌                       # 与服务端成对配置
COLLECT_SERVICE_STRICT=1                              # 可选：上游失败时不回退本地
```

- `COLLECT_SERVICE_URL` 非空即启用代理（`src/lib/collect/collect-service-client.js`）。
- `proxyCollectRequest({ body, signal }, kind)` 将路由已读取的**原始 body 字符串** `POST` 到 `${COLLECT_SERVICE_URL}/api/${kind}`，并把上游 SSE 流原样透传回调用方。
- **默认非严格模式**：未配置 / 上游非 2xx（含 401） / 无响应体 / 网络错误 / 客户端中断 → 返回 `null` → 路由回退本地采集。回退时调用方仍持有原始请求体（body 读取已收敛到路由层，避免二次消费流）。
- **严格模式**（`COLLECT_SERVICE_STRICT` 为 `1` 或 `true`，不区分大小写）：上游鉴权失败或不可用时返回 `502` / 上游错误响应，不静默回退，便于暴露配置错误并维持采集边界隔离。

### 4.2 鉴权契约（成对配置，重点）

`server/collect-service` 与 Next 侧是**两条独立信任链**，令牌须成对：

1. 服务端配置 `COLLECT_SERVICE_TOKEN` → `/api/*` 强制 Bearer 校验；非回环监听时该令牌为启动必填；
2. Next 侧配置**同一个值**的 `COLLECT_SERVICE_TOKEN` → 客户端自动携带 `Authorization: Bearer <token>`。

| 配置情况 | 结果 |
|----------|------|
| 两端都未配置 | 仅限回环监听可用；公网部署禁止（非回环绑定会拒绝启动） |
| 仅服务端配、客户端没带 | 上游 401 → 非严格模式回退本地，严格模式返回 502 |
| 仅客户端带、服务端没验 | 服务端不校验（形同裸奔），应避免 |
| 两端都配且一致 | 正确分流 + 鉴权 |

### 4.3 两层鉴权说明

Next 路由自身还有 `checkApiAccess`（`src/lib/http/api-guard.ts`，令牌 + 限流，详见 [coding-style.md §9](./coding-style.md#9-api-路由规范) 与 [architecture.md](./architecture.md)）。这是「**访问工作台 API**」的鉴权；而 `COLLECT_SERVICE_TOKEN` 是「**访问自托管采集服务**」的鉴权。二者独立，按需分别配置：即使工作台 API 开放，采集服务仍可单独加令牌；反之亦然。

---

## 5. 验证与排查

### 5.1 健康检查

```bash
curl http://127.0.0.1:8787/health    # {"ok":true}
```

### 5.2 联调步骤

1. 本地起服务：`COLLECT_SERVICE_PORT=8787 npm run collect-service`；
2. Next 设 `COLLECT_SERVICE_URL=http://localhost:8787`（本机调试可不加令牌）；
3. 通过工作台发起一次采集，观察 Next 日志；未配置服务时应见本地采集日志，配置后应见上游透传；异常场景按 §5.3 排查。

### 5.3 常见故障

| 现象 | 原因 | 处理 |
|------|------|------|
| 服务启动即退出，日志「绑定非回环地址必须配置 COLLECT_SERVICE_TOKEN」 | `COLLECT_SERVICE_HOST` 非回环且未设令牌 | 设置强令牌或改回 `127.0.0.1` |
| 采集仍走本地 | `COLLECT_SERVICE_URL` 未设 / 服务不可达 / 401 / 429 | 核对环境变量；看 Next 日志 `采集服务代理失败，回退本地采集` 或 `采集服务返回异常` |
| 401 后回退 | 两端 `COLLECT_SERVICE_TOKEN` 不一致 | 确保 Next 与服务端令牌**相同**，或开启 `COLLECT_SERVICE_STRICT=1` 显式暴露 |
| 403 来源 IP 未在白名单内 | `COLLECT_SERVICE_ALLOW_IPS` 未含客户端 / 代理 IP | 核对白名单；注意 Express 未启用 `trust proxy` |
| 服务启动报「无可用浏览器」 | 未探测到 Chrome / Edge | 安装浏览器或设 `PUPPETEER_EXECUTABLE_PATH` |
| 上游超时 | 采集任务重 / 网络差 | 采集服务与浏览器池已做并发槽位（2）与单批页并发（≤3）限制；可加 `AbortSignal` 超时 |

---

## 6. 安全边界与已知限制

### 6.1 已实施防护

- **默认最小暴露**：仅监听 `127.0.0.1`，非回环绑定强令牌门禁；`/health` 始终免鉴权，令牌比对采用恒定时间算法。
- **SSRF 纵深防御**：复用 `collector-core`，用户可控 URL 依次经 `url-guard.js` 字面量校验、`url-guard-resolve.js` 出网前解析全部 A/AAAA 并拒绝私网/回环/链路本地/元数据/保留地址；Node fetch 路径通过 `fetch-pinned.js` 的 `lookup` IP 钉扎（缺 pin fail-closed），Chromium 路径通过 `--host-resolver-rules="MAP <host> <ip>, MAP * ~NOTFOUND"` fail-closed；重定向逐跳重校验并剥离跨源 Cookie。详见 [coding-style.md §17](./coding-style.md#17-安全红线)。
- **访问控制**：来源白名单 + 每 IP 限流（桶满拒绝新桶）先于令牌校验；1 MiB 请求体与 `cookies` / `data` 字段结构校验；Express 未启用 `trust proxy`，`req.ip` 不可伪造。
- **凭据管理**：令牌与 `GITHUB_ZH_COOKIES` 属**敏感凭据**，勿提交进仓库；经环境变量 / 密钥管理（Vercel / EdgeOne Secrets、systemd EnvironmentFile、Docker secrets）注入，日志脱敏（见 [coding-style.md §6.2](./coding-style.md#62-日志)）。
- **反代要求**：开启 **HTTPS**，仅暴露 `/api` 与 `/health`，按来源 IP 限制；不要将 `/health` 之外的路径暴露到公网。

### 6.2 白名单配置校验与运维注意

- `server/collect-service/ip-allow.js` 负责精确 IP、IPv4 / IPv6 CIDR 的 BigInt 解析与匹配；`server/collect-service/guard.js` 对无法解析的白名单条目在启动时直接拒绝启动（fail-closed），不再静默忽略。
- IPv6 CIDR 示例：`COLLECT_SERVICE_ALLOW_IPS='10.0.0.0/8,192.0.2.10,2001:db8::/32'`；同时可通过 `::ffff:0:0/96` 或 `::ffff:10.0.0.0/104` 匹配 IPv4-mapped IPv6 来源。
- SSE 异常统一经 `src/lib/collect/collect-errors.js` 的 `safeCollectorError` 脱敏（`server/collect-service/sse.js`），原始异常仅写服务端日志，不进入 `data:` 帧。

---

## 相关文档

- [coding-style.md](./coding-style.md) — §9 API 规范、§17 安全红线
- [api.md](./api.md) — 流式接口契约与错误码
- [architecture.md](./architecture.md) — 架构设计与数据流
- [development.md](./development.md) — 开发流程与测试规范
- [deployment.md](./deployment.md) — 部署与安装
- [tasks-done.md](./tasks-done.md) — W5 决策与交付记录
