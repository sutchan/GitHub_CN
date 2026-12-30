/**
 * 独立采集服务（W5 架构解耦）
 * @file server/collect-service/index.js
 * @version 1.13.34
 * @date 2026-11-06
 * @author Sut
 * @description 可自托管部署的 Node 服务，复用 src/lib/collect/collector-core.js 的采集实现，
 *   通过 HTTP + SSE 暴露采集接口，使前端/Next 路由与「需要 Chrome 的采集」彻底解耦，
 *   解决 serverless（EdgeOne/Vercel）无浏览器导致生产采集不可用的问题。
 *
 * 运行：node server/collect-service/index.js（或 npm run collect-service）
 * 环境变量：
 *   COLLECT_SERVICE_HOST   监听地址，默认 127.0.0.1（仅显式指定非回环地址才对外监听）
 *   COLLECT_SERVICE_PORT   监听端口（默认 8787）
 *   COLLECT_SERVICE_TOKEN  绑定非回环地址时必填；配置后 /api/* 要求 Bearer 令牌（/health 始终放行）
 *   COLLECT_SERVICE_ALLOW_IPS  可选，来源 IP / IPv4 CIDR 白名单（逗号分隔）
 *   COLLECT_SERVICE_RATE_LIMIT / COLLECT_SERVICE_RATE_WINDOW_MS  可选，每 IP 限流参数
 *   GITHUB_ZH_COOKIES      可选，登录态 cookie 的 JSON 数组（T18），用于抓取需鉴权的私有页，
 *                          例：[{"name":"user_session","value":"xxx","domain":".github.com"}]
 *                          也可随 /api/batch-collect 请求体携带 cookies 字段逐请求覆盖。
 */
import express from 'express';
import { collectFromUrls, processRawData } from '../../src/lib/collect/collector-core.js';
import { closeBrowserPool } from '../../src/lib/collect/browser-pool.js';
import { extractUrls } from '../../src/lib/http/request-body/index.js';
import { CollectErrorCode } from '../../src/lib/collect/collect-codes.js';
import { logger } from '../../src/utils/logger.js';
import { createTokenAuth, isLoopbackHost } from './auth.js';
import { createServiceGuard, validateCookies, validateRawData } from './guard.js';

/** 默认只监听本机回环，防止未配置令牌时意外暴露到公网或局域网 */
const DEFAULT_HOST = '127.0.0.1';
/** 默认监听端口（可被 COLLECT_SERVICE_PORT 覆盖） */
const DEFAULT_PORT = 8787;
/** 请求体上限：与 Next 侧 1 MiB 对齐，避免超大请求耗尽内存 */
const BODY_LIMIT = '1mb';
/** 优雅退出的强制超时（毫秒）：超时后直接退出，避免浏览器关闭卡死 */
const FORCE_EXIT_MS = 10_000;

const HOST = process.env.COLLECT_SERVICE_HOST?.trim() || DEFAULT_HOST;
const PORT = Number(process.env.COLLECT_SERVICE_PORT) || DEFAULT_PORT;
const tokenAuth = createTokenAuth(process.env.COLLECT_SERVICE_TOKEN);
if (!isLoopbackHost(HOST) && !tokenAuth) {
  logger.error('绑定非回环地址必须配置 COLLECT_SERVICE_TOKEN，服务已拒绝启动');
  process.exit(1);
}

const app = express();
app.use(express.json({ limit: BODY_LIMIT }));
// 限流先于令牌校验：失败令牌同样计入配额；Express 默认不信任代理头
app.use('/api', createServiceGuard());
if (tokenAuth) app.use('/api', tokenAuth);

/** 统一构造入参非法的 SSE 错误事件 */
function inputError(message) {
  return (async function* () {
    yield { type: 'error', message, code: CollectErrorCode.INPUT_INVALID };
  })();
}

/**
 * 解析 GITHUB_ZH_COOKIES 环境变量（T18），用于抓取需鉴权的私有页。
 * 非法 JSON 或缺失时返回 undefined（不注入）；也可由请求体 cookies 字段逐请求覆盖。
 * @returns {Array<{ name: string, value: string, domain?: string, path?: string }>|undefined}
 */
function cookiesFromEnv() {
  const raw = process.env.GITHUB_ZH_COOKIES;
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : undefined;
  } catch {
    logger.warn('GITHUB_ZH_COOKIES 不是合法 JSON，已忽略');
    return undefined;
  }
}

/**
 * 将采集异步生成器包装为 SSE 响应
 * @param {(req: import('express').Request, signal: AbortSignal) => AsyncGenerator<object>} handler
 * @returns {import('express').RequestHandler}
 */
function sse(handler) {
  return async (req, res) => {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    const ac = new AbortController();
    // 监听响应对象的 close：IncomingMessage 的 close 只表示请求体读完，不是连接断开。
    // 正常写完响应时 writableEnded 已置位，不应误触发取消。
    res.on('close', () => {
      if (!res.writableEnded) ac.abort();
    });

    try {
      const generator = handler(req, ac.signal);
      for await (const event of generator) {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      }
    } catch (error) {
      res.write(
        `data: ${JSON.stringify({
          type: 'error',
          message: error instanceof Error ? error.message : String(error),
        })}\n\n`,
      );
    } finally {
      res.end();
    }
  };
}

app.post(
  '/api/collect',
  sse((req, signal) => {
    const data = validateRawData(req.body?.data);
    if (!data.ok) return inputError(data.error);
    return processRawData(req.body.data, { signal });
  }),
);

app.post(
  '/api/batch-collect',
  sse((req, signal) => {
    const cookieCheck = validateCookies(req.body?.cookies);
    if (!cookieCheck.ok) return inputError(cookieCheck.error);
    const envCookies = cookiesFromEnv();
    const cookies =
      Array.isArray(req.body?.cookies) && req.body.cookies.length > 0
        ? req.body.cookies
        : envCookies;
    // 与 Next 路由复用同一套归一化规则（trim / 剔除非字符串 / 去重 / 上限），
    // 避免直连本服务绕过入口校验；非法项不启动浏览器，错误仍走 SSE error 契约。
    const parsed = extractUrls(req.body);
    if (!parsed.ok) return inputError(parsed.error);
    return collectFromUrls(parsed.urls, { signal, cookies });
  }),
);

app.get('/health', (_req, res) => res.json({ ok: true }));

const server = app.listen(PORT, HOST, () => {
  logger.info(`独立采集服务已启动: http://${HOST}:${PORT}（W5 解耦）`);
  if (tokenAuth) {
    logger.info('令牌校验已启用：/api/* 要求 Authorization: Bearer <COLLECT_SERVICE_TOKEN>');
  } else {
    logger.warn('仅回环监听且未配置 COLLECT_SERVICE_TOKEN，采集接口无鉴权');
  }
});

// 端口占用 / 权限不足时以明确错误退出，而不是未捕获的 'error' 事件导致裸堆栈崩溃
server.on('error', (error) => {
  logger.error(`采集服务监听失败（${HOST}:${PORT}）: ${error.code || error.message}`);
  process.exit(1);
});

// 容器 / systemd 滚动更新发 SIGTERM 时，先停接收新连接并关闭浏览器内核，
// 避免 Chromium 子进程残留与临时文件未清理
let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`收到 ${signal}，正在关闭采集服务...`);
  const forceExit = setTimeout(() => process.exit(1), FORCE_EXIT_MS);
  forceExit.unref();
  try {
    await new Promise((resolve) => {
      server.close(() => resolve());
    });
    await closeBrowserPool();
    logger.info('采集服务已安全关闭');
    process.exit(0);
  } catch (error) {
    logger.error(`关闭采集服务失败: ${error.message}`);
    process.exit(1);
  }
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
