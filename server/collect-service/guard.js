/**
 * 独立采集服务访问控制与请求体校验
 * @file server/collect-service/guard.js
 * @version 2.6.0
 * @description 为自托管采集服务提供基础网络层防护：来源 IP 白名单（精确 IP / IPv4 / IPv6 CIDR，
 *   非法配置拒绝启动）、每 IP 固定窗口限流（桶满拒绝新桶，不淘汰活动桶）与 cookies / data 字段校验。
 *   Express 默认不启用 trust proxy，req.ip 取自 socket 远端地址，客户端无法伪造。
 */
/* eslint-disable no-magic-numbers -- 协议与字段长度常量 */
import { isIpAllowed, parseAllowIps } from './ip-allow.js';

/** 默认每窗口请求数 / 窗口长度 */
const DEFAULT_RATE_LIMIT = 30;
const DEFAULT_RATE_WINDOW_MS = 60_000;
/** 桶数量硬上限，超限拒绝新桶而非淘汰活动桶 */
const BUCKET_MAX = 5000;
/** cookies 条目数量与字段长度限制 */
const MAX_COOKIES = 50;
const MAX_NAME_LENGTH = 200;
const MAX_VALUE_LENGTH = 4096;
const MAX_DOMAIN_LENGTH = 253;
const MAX_PATH_LENGTH = 1024;
/** 文本采集请求体长度上限（与 Next 侧 1 MiB 对齐） */
const MAX_DATA_LENGTH = 1024 * 1024;

/**
 * 解析正整数配置
 * @param {string|undefined} raw - 环境变量原值
 * @param {number} fallback - 默认值
 * @returns {number}
 */
function positiveInt(raw, fallback) {
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}

/**
 * 创建来源白名单 + 每 IP 限流中间件
 * @param {{ allowIps?: string, rateLimit?: number, rateWindowMs?: number }} [options]
 * @returns {import('express').RequestHandler}
 */
export function createServiceGuard(options = {}) {
  const allow = parseAllowIps(options.allowIps ?? process.env.COLLECT_SERVICE_ALLOW_IPS);
  // 无法解析的白名单条目必须 fail-closed，禁止静默丢弃导致白名单失效
  if (allow.invalid.length > 0) {
    throw new Error(
      `COLLECT_SERVICE_ALLOW_IPS 含非法条目，已拒绝启动: ${allow.invalid.join(', ')}`,
    );
  }
  const limit = positiveInt(
    options.rateLimit ?? process.env.COLLECT_SERVICE_RATE_LIMIT,
    DEFAULT_RATE_LIMIT,
  );
  const windowMs = positiveInt(
    options.rateWindowMs ?? process.env.COLLECT_SERVICE_RATE_WINDOW_MS,
    DEFAULT_RATE_WINDOW_MS,
  );
  const buckets = new Map();

  return (req, res, next) => {
    const ip = String(req.ip ?? '').toLowerCase();
    if (allow.exact.size > 0 || allow.cidrs.length > 0) {
      if (!isIpAllowed(ip, allow)) {
        res.status(403).json({ error: '来源 IP 未在白名单内' });
        return;
      }
    }

    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (now >= bucket.resetAt) buckets.delete(key);
    }
    const bucket = buckets.get(ip);
    if (!bucket || now >= bucket.resetAt) {
      if (buckets.size >= BUCKET_MAX) {
        res.set('Retry-After', String(Math.ceil(windowMs / 1000)));
        res.status(429).json({ error: '请求过于频繁，请稍后再试' });
        return;
      }
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
    } else {
      bucket.count += 1;
      if (bucket.count > limit) {
        res.set('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
        res.status(429).json({ error: '请求过于频繁，请稍后再试' });
        return;
      }
    }
    next();
  };
}

/**
 * 校验逐请求 cookies 字段（结构、数量与长度）
 * @param {unknown} cookies - 请求体中的 cookies
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function validateCookies(cookies) {
  if (cookies === undefined || cookies === null) return { ok: true };
  if (!Array.isArray(cookies) || cookies.length > MAX_COOKIES) {
    return { ok: false, error: `cookies 必须是长度不超过 ${MAX_COOKIES} 的数组` };
  }
  for (const item of cookies) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false, error: 'cookies 条目必须是对象' };
    }
    const { name, value, domain, path } = item;
    if (typeof name !== 'string' || name.trim() === '' || name.length > MAX_NAME_LENGTH) {
      return { ok: false, error: 'cookies.name 非法' };
    }
    if (typeof value !== 'string' || value.length > MAX_VALUE_LENGTH) {
      return { ok: false, error: 'cookies.value 非法' };
    }
    if (domain !== undefined && (typeof domain !== 'string' || domain.length > MAX_DOMAIN_LENGTH)) {
      return { ok: false, error: 'cookies.domain 非法' };
    }
    if (path !== undefined && (typeof path !== 'string' || path.length > MAX_PATH_LENGTH)) {
      return { ok: false, error: 'cookies.path 非法' };
    }
  }
  return { ok: true };
}

/** 校验 /api/collect 的 data 字段 */
export function validateRawData(data) {
  if (typeof data !== 'string' || data.length === 0 || data.length > MAX_DATA_LENGTH) {
    return { ok: false, error: 'data 必须是非空字符串且不超过 1 MiB' };
  }
  return { ok: true };
}
