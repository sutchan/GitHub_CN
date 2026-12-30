/**
 * 浏览器实例池（复用单例，降低每请求启动开销）
 * @file src/lib/collect/browser-pool.js
 * @version 1.13.2
 * @description 在进程内复用单个 puppeteer-core 浏览器实例，避免每次采集请求都 launch/close
 *   （M5 性能优化）。并发仍由 browser-semaphore 控制（限制同时进行的采集任务数）。
 *   浏览器意外断开时自动清空单例，下次 acquire 重建。
 *   SSRF 加固：通过 --host-resolver-rules 仅允许已解析校验并钉扎的公网主机，
 *   并以 MAP * ~NOTFOUND 兜底拒绝一切未钉扎域名（fail-closed）。
 */

import { isIP } from 'node:net';
import { loadPuppeteerCore, resolveBrowserExecutable } from './browser-resolver.js';
import { resolveAndGuardUrl } from './url-guard.js';

/** 进程内复用的浏览器实例（单例） */
let browser = null;
/** 创建中的 Promise，避免并发重复创建 */
let creating = null;
/** 已完成公网校验的 host -> 钉扎 IP 映射 */
const pinnedRules = new Map();
/** 是否已尝试初始化常用主机规则 */
let seeded = false;

/** 启动阶段预钉扎的常用 GitHub 主机（DNS 失败时跳过，保持 fail-closed） */
const DEFAULT_PINNED_HOSTS = [
  'github.com',
  'gist.github.com',
  'raw.githubusercontent.com',
  'api.github.com',
];

/** 优先选择 IPv4 钉扎（Chromium host-resolver-rules 对 IPv6 字面量兼容性较差） */
function pickPinAddress(addresses) {
  return addresses.find((addr) => isIP(addr) === 4) ?? addresses[0];
}

/** 构造 Chromium host-resolver-rules：仅放行钉扎主机，其余全部拒绝 */
function buildResolverRules() {
  const rules = [...pinnedRules.entries()].map(([host, ip]) => `MAP ${host} ${ip}`);
  rules.push('MAP * ~NOTFOUND');
  return rules.join(', ');
}

/**
 * 构造 Chromium 启动参数：容器内非 root 用户运行时不强制 --no-sandbox（提升隔离）；
 * 以 root 运行（如部分容器默认 root）必须 --no-sandbox，否则 Chromium 拒绝启动。
 * --disable-dev-shm-usage 缓解容器 /dev/shm 过小导致的崩溃。
 * @returns {string[]}
 */
function buildLaunchArgs() {
  const args = ['--disable-setuid-sandbox', '--disable-dev-shm-usage'];
  const isRoot = typeof process.getuid === 'function' ? process.getuid() === 0 : false;
  if (isRoot) args.push('--no-sandbox');
  args.push(`--host-resolver-rules=${buildResolverRules()}`);
  return args;
}

/** 首次启动时预解析常用主机与 COLLECT_PINNED_HOSTS，避免首次导航因规则未就绪而失败 */
async function seedPinnedHosts() {
  if (seeded) return;
  seeded = true;
  const extra = (process.env.COLLECT_PINNED_HOSTS ?? '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  const hosts = [...new Set([...DEFAULT_PINNED_HOSTS, ...extra])];
  await Promise.all(
    hosts.map(async (host) => {
      const guarded = await resolveAndGuardUrl(`https://${host}/`);
      if (guarded.ok) pinnedRules.set(host, pickPinAddress(guarded.addresses));
    }),
  );
}

/**
 * 解析并钉扎目标主机；规则变化时关闭旧浏览器实例，确保新实例按最新规则解析
 * @param {string} url - 目标 URL
 * @returns {Promise<{ok: true, url: string, addresses: string[], replaced: boolean}|{ok: false, reason: string}>}
 */
export async function ensureHostPinned(url) {
  const guarded = await resolveAndGuardUrl(url);
  if (!guarded.ok) return guarded;
  const host = new URL(guarded.url).hostname.toLowerCase();
  const address = pickPinAddress(guarded.addresses);
  if (pinnedRules.get(host) === address) return { ...guarded, replaced: false };
  pinnedRules.set(host, address);
  await closeBrowserPool();
  return { ...guarded, replaced: true };
}

/**
 * 创建并缓存浏览器实例；实例断开时清空缓存
 * @returns {Promise<import('puppeteer-core').Browser|null>}
 */
async function createBrowser() {
  await seedPinnedHosts();
  const puppeteer = await loadPuppeteerCore();
  if (!puppeteer) return null;
  const executablePath = resolveBrowserExecutable();
  if (!executablePath) return null;
  try {
    const instance = await puppeteer.launch({
      headless: true,
      executablePath,
      args: buildLaunchArgs(),
    });
    instance.on('disconnected', () => {
      if (browser === instance) {
        browser = null;
        creating = null;
      }
    });
    return instance;
  } catch {
    return null;
  }
}

/**
 * 获取一个可复用的浏览器实例
 * @returns {Promise<{ browser: import('puppeteer-core').Browser | null, error: string | null }>}
 *   error 取值：'MISSING_DEPENDENCY' | 'MISSING_BROWSER' | 'LAUNCH_FAILED' | null
 */
export async function acquireBrowser() {
  if (browser && browser.connected) return { browser, error: null };
  if (!creating) creating = createBrowser();
  const instance = await creating;
  if (!instance || !instance.connected) {
    browser = null;
    creating = null;
    if (!(await loadPuppeteerCore())) return { browser: null, error: 'MISSING_DEPENDENCY' };
    if (!resolveBrowserExecutable()) return { browser: null, error: 'MISSING_BROWSER' };
    return { browser: null, error: 'LAUNCH_FAILED' };
  }
  browser = instance;
  return { browser, error: null };
}

/**
 * 归还浏览器实例（复用模式：仅标记可再次获取，不关闭进程内单例）
 */
export function releaseBrowser() {
  // 单例复用：此处无需关闭浏览器，仅由 disconnected 事件或 closeBrowserPool 回收
}

/**
 * 进程退出或解析器规则更新时关闭浏览器实例，释放系统资源
 */
export function closeBrowserPool() {
  creating = null;
  if (browser) {
    const b = browser;
    browser = null;
    b.close().catch(() => {});
  }
}
