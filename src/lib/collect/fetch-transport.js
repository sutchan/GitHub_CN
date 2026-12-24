/**
 * 服务端 fetch 抓取传输层（重定向校验 / 超时 / 体积限制 / Cookie 头）
 * @file src/lib/collect/fetch-transport.js
 * @version 1.18.0
 * @date 2026-12-24
 * @description 无浏览器环境抓取页面的底层 HTTP 逻辑：不交给 fetch 自动跟随重定向，
 *   手动逐跳跟随并对每跳 URL 调用 guardUrl 校验（SSRF 防护）；限制单请求超时、
 *   重定向次数与响应体大小，按域名边界匹配注入 cookie。
 */
import { guardUrl } from './url-guard.js';

/** 单个 URL 抓取超时（毫秒） */
export const FETCH_TIMEOUT_MS = 15_000;
/** 最大重定向跳数 */
const MAX_REDIRECTS = 5;
/** 单个 HTML 响应体读取上限（字节），避免超大页面耗尽内存 */
const MAX_HTML_BYTES = 2_000_000;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]); // eslint-disable-line no-magic-numbers -- HTTP 重定向状态码

/** 请求头：模拟普通浏览器访问公开页面 */
const DEFAULT_HEADERS = {
  'user-agent': 'Mozilla/5.0 (compatible; GitHub-Chinese-Collector/1.0)',
  accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
  'accept-language': 'en-US,en;q=0.9,zh-CN;q=0.8',
};

/**
 * 按目标主机筛选并拼接 Cookie 请求头（域名边界匹配，防止登录态外泄到伪造后缀域名）
 * @param {string} target - 目标 URL
 * @param {Array<{ name: string, value: string, domain?: string }>} [cookies] - cookie 列表
 * @returns {string} Cookie 头值（无匹配时为空串）
 */
export function buildCookieHeader(target, cookies) {
  if (!Array.isArray(cookies) || cookies.length === 0) return '';
  let host = '';
  try {
    host = new URL(target).hostname.toLowerCase();
  } catch {
    return '';
  }
  const parts = [];
  for (const cookie of cookies) {
    if (!cookie || typeof cookie !== 'object') continue;
    const name = typeof cookie.name === 'string' ? cookie.name.trim() : '';
    const value = typeof cookie.value === 'string' ? cookie.value : '';
    if (!name) continue;
    const domain = String(cookie.domain || '')
      .replace(/^\./, '')
      .toLowerCase();
    if (domain && host && host !== domain && !host.endsWith(`.${domain}`)) continue;
    parts.push(`${name}=${value}`);
  }
  return parts.join('; ');
}

/**
 * 创建与父取消信号联动的超时控制
 * @param {AbortSignal|undefined} parentSignal - 父取消信号
 * @param {number} timeoutMs - 超时毫秒
 * @returns {{ signal: AbortSignal, timedOut: () => boolean, cleanup: () => void }}
 */
function createTimeoutSignal(parentSignal, timeoutMs) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onAbort = () => controller.abort();
  if (parentSignal) {
    if (parentSignal.aborted) controller.abort();
    else parentSignal.addEventListener('abort', onAbort, { once: true });
  }
  return {
    signal: controller.signal,
    timedOut: () => timedOut,
    cleanup() {
      clearTimeout(timer);
      if (parentSignal) parentSignal.removeEventListener('abort', onAbort);
    },
  };
}

/**
 * 丢弃响应体（取消读取，释放连接）
 * @param {Response} res - fetch 响应
 */
async function discardBody(res) {
  if (!res.body) return;
  try {
    await res.body.cancel();
  } catch {
    /* 响应体可能已关闭，忽略 */
  }
}

/**
 * 流式读取响应文本并限制最大字节数
 * @param {Response} res - fetch 响应
 * @param {number} maxBytes - 最大读取字节数
 * @returns {Promise<string>} 页面文本
 */
async function readTextLimited(res, maxBytes) {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let out = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      bytes += value.byteLength;
      out += decoder.decode(value, { stream: true });
      if (bytes >= maxBytes) {
        await reader.cancel().catch(() => {});
        break;
      }
    }
    out += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  return out;
}

/**
 * 将底层网络错误收敛为用户可读文案
 * @param {unknown} error - 捕获的异常
 * @returns {string}
 */
function describeFetchError(error) {
  const message = error instanceof Error ? error.message : String(error);
  if (/fetch failed|ECONN|ENOTFOUND|EAI_AGAIN|socket/i.test(message)) return '网络请求失败';
  return message;
}

/**
 * 抓取页面 HTML（手动逐跳校验重定向，限制超时与响应体大小）
 * @param {string} target - 已通过 SSRF 校验的目标 URL
 * @param {{ cookies?: Array<{ name: string, value: string, domain?: string }>, signal?: AbortSignal, fetchImpl?: typeof fetch }} [options]
 * @returns {Promise<string>} 页面 HTML
 */
export async function fetchPageHtml(target, { cookies, signal, fetchImpl = fetch } = {}) {
  const headers = { ...DEFAULT_HEADERS };
  const cookieHeader = buildCookieHeader(target, cookies);
  if (cookieHeader) headers.cookie = cookieHeader;

  let current = target;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const timeout = createTimeoutSignal(signal, FETCH_TIMEOUT_MS);
    try {
      const res = await fetchImpl(current, {
        redirect: 'manual',
        headers,
        signal: timeout.signal,
      });
      const location = res.headers.get('location');
      if (REDIRECT_STATUSES.has(res.status) && location) {
        await discardBody(res);
        let next;
        try {
          next = new URL(location, current).toString();
        } catch {
          throw new Error('重定向地址非法');
        }
        const guard = guardUrl(next);
        if (!guard.ok) throw new Error(`重定向被安全策略拒绝（${guard.reason}）`);
        current = guard.url;
        continue;
      }
      if (!res.ok) {
        await discardBody(res);
        throw new Error(`页面返回状态码 ${res.status}`);
      }
      return await readTextLimited(res, MAX_HTML_BYTES);
    } catch (error) {
      if (signal?.aborted) throw error;
      if (timeout.timedOut()) throw new Error('请求超时');
      throw new Error(describeFetchError(error));
    } finally {
      timeout.cleanup();
    }
  }
  throw new Error('重定向次数过多');
}
