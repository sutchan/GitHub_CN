/**
 * 采集 / 词典 API 访问控制（C3）：可选 Bearer 令牌鉴权 + 每 IP 限流
 * @file src/lib/http/api-guard.ts
 * @version 1.13.34
 * @date 2026-11-06
 * @description 为 `/api/collect`、`/api/batch-collect` 与 `/api/dictionary/suggest` 提供统一门禁：
 *   1. 可选令牌：仅当配置 `COLLECT_API_TOKEN` 时启用，默认开放（向后兼容，无 UI 破坏）；
 *   2. 每 IP 固定窗口限流：默认 60s 内 30 次，超出返回 429 + Retry-After。
 *   调用方在解析请求体前执行 `checkApiAccess`，被拒时直接返回对应 Response。
 *   注意：本模块为进程内内存计数，仅对单一 Node 实例有效；serverless 多实例部署
 *   必须接入边缘层或分布式存储（如 Redis）统一计数，否则各实例配额独立、可被绕过。
 */
import type { NextRequest } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

/** 配置令牌；留空则关闭鉴权（默认开放） */
const TOKEN = process.env.COLLECT_API_TOKEN ?? '';
/**
 * 解析正整数配置；非法值（NaN / 0 / 负数 / 无穷）回退到默认值，
 * 避免 `count > NaN` 恒为 false 导致限流静默失效。
 * @param {string | undefined} raw - 环境变量原值
 * @param {number} fallback - 默认值
 * @returns {number} 有效的正整数
 */
function positiveInt(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}

/** 每窗口允许请求数（可通过环境变量覆盖） */
const RATE_LIMIT = positiveInt(process.env.COLLECT_RATE_LIMIT, 30);
/** 限流窗口毫秒数 */
const RATE_WINDOW_MS = positiveInt(process.env.COLLECT_RATE_WINDOW_MS, 60_000);
/**
 * 受信任的客户端 IP 请求头：仅当运维显式声明边缘节点（Cloudflare/EdgeOne/Nginx）
 * 保证覆写该头为单值 IP 时才读取，例如 `cf-connecting-ip`、`x-real-ip`。
 * 不配置时一律归入 'unknown' 共享桶——这些头在直达链路上可被客户端任意伪造，
 * 无条件信任等于让攻击者每请求换值即可获得新限流桶，每 IP 限流将完全失效。
 */
const TRUSTED_IP_HEADER = (process.env.COLLECT_TRUSTED_IP_HEADER ?? '').trim().toLowerCase();

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

/** 桶数量硬上限：超限时拒绝新桶，绝不淘汰活动桶（防止制造限流重置窗口） */
const BUCKET_MAX = 5000;

/** 仅清理已过期桶；活动桶即使在容量压力下也不淘汰 */
function pruneExpired(now: number): void {
  for (const [key, b] of buckets) {
    if (now >= b.resetAt) buckets.delete(key);
  }
}

/**
 * 推导限流用客户端标识。
 * 安全模型：只读取运维显式信任的那一个单值 IP 头；含逗号（如 x-forwarded-for 链）
 * 或非合法 IP 值一律归入 'unknown'，拒绝首段伪造。未配置时同样归入 'unknown'。
 * 多实例部署必须换用分布式计数（见文件头说明）。
 */
function clientIp(req: NextRequest): string {
  if (!TRUSTED_IP_HEADER) return 'unknown';
  const value = req.headers.get(TRUSTED_IP_HEADER);
  if (!value || value.includes(',')) return 'unknown';
  const trimmed = value.trim();
  return isIP(trimmed) !== 0 ? trimmed : 'unknown';
}

/** 构造 429 限流响应 */
function tooManyRequests(retryAfter: number): Response {
  return new Response(JSON.stringify({ error: '请求过于频繁，请稍后再试' }), {
    status: 429,
    headers: {
      'Content-Type': 'application/json',
      'Retry-After': String(retryAfter),
    },
  });
}

/** 恒定时间比较，避免令牌可枚举 */
function constantTimeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

/**
 * 校验采集请求访问权限
 * @param req - 请求
 * @returns 通过返回 null；被拒返回 401（缺令牌/令牌错误）或 429（限流）Response
 */
export function checkApiAccess(req: NextRequest): Response | null {
  // 限流先于鉴权：失败令牌也消耗配额，否则攻击者可用任意 Bearer 值无限枚举而不被限流
  const ip = clientIp(req);
  const now = Date.now();
  pruneExpired(now);
  const bucket = buckets.get(ip);
  if (!bucket || now >= bucket.resetAt) {
    // 容量已满时拒绝新桶而非淘汰活动桶，避免攻击者借海量伪造 IP 重置目标桶计数
    if (buckets.size >= BUCKET_MAX) return tooManyRequests(Math.ceil(RATE_WINDOW_MS / 1000));
    buckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    bucket.count += 1;
    if (bucket.count > RATE_LIMIT) {
      return tooManyRequests(Math.ceil((bucket.resetAt - now) / 1000));
    }
  }

  // 可选 Bearer 令牌：仅在显式配置后启用（限流之后执行，失败令牌同样计入配额）
  if (TOKEN) {
    const auth = req.headers.get('authorization') ?? '';
    const m = /^Bearer\s+(.+)$/i.exec(auth);
    if (!m || !constantTimeEqual(m[1], TOKEN)) {
      return new Response(JSON.stringify({ error: '未授权：缺少或错误的 API 令牌' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }
  return null;
}
