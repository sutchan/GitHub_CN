/**
 * 词典采集核心
 * @file src/lib/collect/collector-core.js
 * @version 1.18.0
 * @date 2026-12-24
 * @author Sut
 * @description 采集流水线的唯一实现，Next Route Handler 与原型预览服务器共用，避免两份逻辑长期漂移。
 *   T18：collectFromUrls 支持随请求注入登录态 cookie（options.cookies）以抓取私有页。
 *   v1.18.0：分析改为进程内纯内存实现（不再 spawn collect-dict.cjs / 写临时文件），
 *   无浏览器环境（Vercel serverless）自动回退为服务端 fetch 抓取，保证线上功能可用。
 */

import { CollectErrorCode } from './collect-codes.js';
import { guardUrl } from './url-guard.js';
import { MAX_COLLECT_URLS } from '../http/request-body/index.js';
import { acquireBrowser, ensureHostPinned, releaseBrowser } from './browser-pool.js';
import { acquireBrowserSlot, releaseBrowserSlot } from './browser-semaphore.js';
import { collectBatch } from './batch-collector.js';
import { collectFetchBatch } from './fetch-collector.js';
import { runTextAnalysis } from './text-analysis.js';
import { safeCollectorError } from './collect-errors.js';

/**
 * 采集事件
 * @typedef {Object} CollectEvent
 * @property {'log'|'error'|'progress'|'done'|'term'} type - 事件类型
 * @property {string} [message] - 文本消息
 * @property {Record<string, unknown>} [data] - 结构化数据（进度信息 / term 事件词条）
 * @property {number|null} [code] - 错误码或完成码
 */

/** 单次请求允许的最大抓取 URL 数（与 request-body/index.js 共用 MAX_COLLECT_URLS，T27 统一） */

/**
 * 批量抓取 URL 页面文本并交由词典分析
 * @param {string[]} urls - 目标页面 URL 列表
 * @param {{ signal?: AbortSignal, cookies?: Array<{ name: string, value: string, domain?: string, path?: string }> }} [options] - 可选取消信号与登录态 cookie
 * @returns {AsyncGenerator<CollectEvent>} 采集事件流
 */
export async function* collectFromUrls(urls, { signal, cookies } = {}) {
  if (signal?.aborted) {
    yield { type: 'error', message: '请求已取消', code: CollectErrorCode.INPUT_INVALID };
    return;
  }
  if (!Array.isArray(urls) || urls.length === 0) {
    yield { type: 'error', message: '未提供有效的抓取 URL', code: CollectErrorCode.INPUT_INVALID };
    return;
  }

  // 先做 SSRF 校验：非法项直接透传 INVALID_URL；若全部非法则不启动抓取
  const targets = [];
  for (const raw of urls) {
    const guard = guardUrl(raw);
    if (guard.ok) {
      targets.push(guard.url);
    } else {
      yield {
        type: 'error',
        message: `已跳过非法 URL（${guard.reason}）：${String(raw)}`,
        code: CollectErrorCode.INVALID_URL,
      };
    }
  }
  if (targets.length === 0) {
    return;
  }

  if (targets.length > MAX_COLLECT_URLS) {
    yield {
      type: 'error',
      message: `单次最多抓取 ${MAX_COLLECT_URLS} 个 URL，已收到 ${targets.length} 个`,
      code: CollectErrorCode.INPUT_INVALID,
    };
    return;
  }

  // Chromium 的 --host-resolver-rules 为启动期静态规则：在获取浏览器前预解析并钉扎所有目标主机，
  // 避免首次导航到未登记主机时被 fail-closed 拒绝，或运行期反复重建浏览器实例。
  const pinnedTargets = [];
  for (const url of targets) {
    const pinned = await ensureHostPinned(url);
    if (pinned.ok) {
      pinnedTargets.push(url);
    } else {
      yield {
        type: 'error',
        message: `已跳过拒绝出网的 URL（${pinned.reason}）：${url}`,
        code: CollectErrorCode.INVALID_URL,
      };
    }
  }
  if (pinnedTargets.length === 0) {
    return;
  }

  const total = pinnedTargets.length;

  // 限制并发采集任务数，复用进程内浏览器实例池（M5：不再每请求新建浏览器，降低启动开销）
  // 传入取消信号：客户端断开后立即从等待队列移除，不再启动浏览器
  try {
    await acquireBrowserSlot(signal);
  } catch {
    return;
  }
  if (signal?.aborted) {
    releaseBrowserSlot();
    return;
  }

  let browser = null;
  try {
    const acquired = await acquireBrowser();
    browser = acquired.browser;
  } catch {
    browser = null;
  }

  let allTexts;
  if (browser) {
    try {
      yield { type: 'log', message: '正在初始化 Headless 浏览器...' };
      // 取消信号下传到批量抓取，客户端断连后不再继续打开新页面占用浏览器槽位
      allTexts = yield* collectBatch(browser, pinnedTargets, total, { cookies, signal });
    } catch (error) {
      yield safeCollectorError('页面抓取失败', error);
      return;
    } finally {
      releaseBrowser();
      releaseBrowserSlot();
    }
  } else {
    // 无浏览器环境（如 Vercel serverless）：回退为服务端 fetch + 轻量文本提取
    releaseBrowserSlot();
    yield { type: 'log', message: '正在通过服务器抓取页面内容...' };
    try {
      allTexts = yield* collectFetchBatch(pinnedTargets, total, { cookies, signal });
    } catch (error) {
      yield safeCollectorError('页面抓取失败', error);
      return;
    }
  }

  if (signal?.aborted) {
    yield { type: 'error', message: '请求已取消', code: CollectErrorCode.INPUT_INVALID };
    return;
  }

  yield { type: 'log', message: '页面提取完成，开始分析词典...' };
  yield { type: 'progress', data: { type: 'analyze' } };

  try {
    yield* runTextAnalysis(allTexts, { signal });
  } catch (error) {
    yield safeCollectorError('文本清洗失败', error);
  }
}

/**
 * 处理用户在界面粘贴的文本
 * @param {string} data - 粘贴的原始文本
 * @returns {AsyncGenerator<CollectEvent>} 采集事件流
 */
export async function* processRawData(data, { signal } = {}) {
  if (signal?.aborted) {
    yield { type: 'error', message: '请求已取消', code: CollectErrorCode.INPUT_INVALID };
    return;
  }
  if (!data || data.trim() === '') {
    yield {
      type: 'error',
      message: '粘贴内容为空，请提供待提取的页面文本',
      code: CollectErrorCode.INPUT_INVALID,
    };
    return;
  }

  // 文本采集也推送 progress 事件：前端据此显示真实处理状态
  yield { type: 'progress', data: { type: 'analyze' } };
  const texts = data.split('\n').filter((line) => line.trim());
  try {
    yield* runTextAnalysis(texts, { signal });
  } catch (error) {
    yield safeCollectorError('文本清洗失败', error);
  }
}
