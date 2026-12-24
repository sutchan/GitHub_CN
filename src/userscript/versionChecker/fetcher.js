/**
 * 版本检查请求模块
 * @file src/userscript/versionChecker/fetcher.js
 * @version 2.0.1
 * @description 拉取远端脚本内容用于版本比对。完整性校验仅在配置了可信哈希时启用：
 *   未配置时不作校验（不伪造「已校验」的安全假象）；已配置却校验失败则拒绝使用内容。
 *   此前硬编码的占位哈希无法通过真实产物校验且失败仅 warn，属于无效安全控制，已移除。
 */
import { CONFIG } from '../config/index.js';
import { delay } from '../../utils/functionUtils.js';
import { sha256Hash } from '../../utils/securityUtils.js';
import { sanitizeErrorMessage } from '../../utils/string/security.js';

const FETCH_TIMEOUT_MS = 8000;
const EXPONENTIAL_BASE = 2;
const REQUEST_HEADERS = {
  'Cache-Control': 'no-cache',
  Accept: 'text/javascript, text/plain, */*',
};

/**
 * 通过脚本管理器 GM_xmlhttpRequest 拉取文本：绕过页面 CORS 预检（fetch 在 github.com 上必被拦）
 * @param {string} url - 目标地址
 * @param {number} timeoutMs - 超时毫秒
 * @returns {Promise<string>} 响应文本
 */
function gmRequestText(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const gm = globalThis.GM_xmlhttpRequest;
    let settled = false;
    let timer = null;
    const finish = (handler, value) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      handler(value);
    };
    timer = setTimeout(() => finish(reject, new Error('请求超时')), timeoutMs);
    try {
      gm({
        method: 'GET',
        url,
        headers: REQUEST_HEADERS,
        timeout: timeoutMs,
        onload: (response) => {
          const status = response?.status ?? 0;
          if (status >= 200 && status < 300) {
            finish(resolve, response.responseText ?? '');
          } else {
            finish(reject, new Error(`HTTP错误! 状态码: ${status}`));
          }
        },
        onerror: () => finish(reject, new Error('网络请求失败')),
        ontimeout: () => finish(reject, new Error('请求超时')),
        onabort: () => finish(reject, new Error('请求被中止')),
      });
    } catch (error) {
      finish(reject, error);
    }
  });
}

/**
 * 浏览器原生 fetch 兜底（无 GM_xmlhttpRequest 时使用，需目标允许跨域）
 * @param {string} url - 目标地址
 * @param {number} timeoutMs - 超时毫秒
 * @returns {Promise<string>} 响应文本
 */
async function fetchText(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: REQUEST_HEADERS,
      signal: controller.signal,
      credentials: 'omit',
    });
    if (!response.ok) {
      throw new Error(`HTTP错误! 状态码: ${response.status}`);
    }
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

/** 优先走 GM_xmlhttpRequest，缺失时退回 fetch */
function requestText(url, timeoutMs) {
  if (typeof globalThis.GM_xmlhttpRequest === 'function') {
    return gmRequestText(url, timeoutMs);
  }
  return fetchText(url, timeoutMs);
}

/**
 * 可信脚本哈希表：由构建/发版流程注入，键为脚本 URL、值为 SHA-256 十六进制串。
 * 运行期可通过 `globalThis.GITHUB_ZH_SCRIPT_HASHES` 覆盖（便于维护者在不改源码的情况下登记）。
 * @type {Record<string, string>}
 */
const KNOWN_SCRIPT_HASHES =
  (typeof globalThis !== 'undefined' && globalThis.GITHUB_ZH_SCRIPT_HASHES) || {};

export const versionFetcher = {
  async fetchWithRetry(url, maxRetries = 2, retryDelay = 1000) {
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (CONFIG.debugMode && attempt > 0) {
          console.log(`[GitHub 中文翻译] 重试更新检查 (${attempt}/${maxRetries})...`);
        }

        const scriptContent = await requestText(url, FETCH_TIMEOUT_MS);

        // 仅在登记了可信哈希时校验；失败必须阻断，不能继续使用可疑内容
        if (KNOWN_SCRIPT_HASHES[url]) {
          const isValid = await this.verifyScriptIntegrity(scriptContent, url);
          if (!isValid) {
            throw new Error('脚本完整性验证失败，已中止更新检查');
          }
        }

        return scriptContent;
      } catch (error) {
        lastError = error;

        if (attempt === maxRetries) {
          throw error;
        }

        await delay(retryDelay * Math.pow(EXPONENTIAL_BASE, attempt));
      }
    }

    throw lastError;
  },

  async verifyScriptIntegrity(scriptContent, url) {
    try {
      const expectedHash = KNOWN_SCRIPT_HASHES[url];
      // 未登记可信哈希时不做校验，也不宣称已校验
      if (!expectedHash) return true;

      const actualHash = await sha256Hash(scriptContent);
      const isValid = actualHash === expectedHash;

      if (CONFIG.debugMode) {
        console.log(`[GitHub 中文翻译] 脚本完整性验证: ${isValid ? '通过' : '失败'}`);
      }

      return isValid;
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 脚本完整性验证出错:', sanitizeErrorMessage(error));
      }
      return false;
    }
  },
};
