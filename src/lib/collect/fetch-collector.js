/**
 * 服务端 fetch 页面抓取（无浏览器环境的批量采集回退）
 * @file src/lib/collect/fetch-collector.js
 * @version 1.18.0
 * @date 2026-12-24
 * @description 当运行环境没有 puppeteer-core / 系统浏览器（如 Vercel serverless）时，
 *   用 Node 内置 fetch + 轻量 HTML 提取替代无头浏览器路径；传输细节（重定向校验 / 超时 /
 *   体积限制）见 fetch-transport.js。
 */
import { fetchPageHtml } from './fetch-transport.js';
import { extractTextFromHtml } from './html-text-extractor.js';
import { CollectErrorCode } from './collect-codes.js';

/** 同时抓取的 URL 上限（与浏览器路径的页面并发一致） */
const MAX_CONCURRENT_FETCHES = 3;
const MIN_TEXT_LENGTH = 2;
const MAX_TEXT_LENGTH = 300;

/**
 * 抓取单个 URL 并提取可见 UI 文本
 * @param {string} target - 目标 URL
 * @param {{ cookies?: Array<{ name: string, value: string, domain?: string }>, signal?: AbortSignal, fetchImpl?: typeof fetch }} options
 * @returns {Promise<string[]>} 提取到的文本块
 */
async function fetchPageTexts(target, options) {
  const html = await fetchPageHtml(target, options);
  return extractTextFromHtml(html, {
    minLength: MIN_TEXT_LENGTH,
    maxLength: MAX_TEXT_LENGTH,
  });
}

/**
 * 分批并发抓取 URL 页面文本（fetch 回退路径）
 * @param {string[]} targets - 已通过 SSRF 校验的目标 URL
 * @param {number} total - 目标总数（用于进度展示）
 * @param {{ cookies?: Array<{ name: string, value: string, domain?: string }>, signal?: AbortSignal, fetchImpl?: typeof fetch }} [options]
 * @returns {AsyncGenerator<object, Set<string>>} 事件流，最终返回汇总文本集合
 */
export async function* collectFetchBatch(targets, total, options = {}) {
  const { cookies, signal, fetchImpl = fetch } = options;
  const allTexts = new Set();
  for (let start = 0; start < targets.length; start += MAX_CONCURRENT_FETCHES) {
    if (signal?.aborted) break;
    const slice = targets.slice(start, start + MAX_CONCURRENT_FETCHES);
    const results = await Promise.all(
      slice.map(async (target, k) => {
        const i = start + k;
        try {
          const texts = await fetchPageTexts(target, { cookies, signal, fetchImpl });
          return { i, target, texts, error: null };
        } catch (error) {
          // 客户端取消导致的失败不算抓取错误
          if (signal?.aborted) return { i, target, texts: [], error: null };
          return {
            i,
            target,
            texts: [],
            error: error instanceof Error ? error.message : String(error),
          };
        }
      }),
    );
    if (signal?.aborted) break;
    for (const result of results) {
      yield { type: 'log', message: `[${result.i + 1}/${total}] 正在访问: ${result.target}` };
      yield {
        type: 'progress',
        data: { type: 'fetch', current: result.i + 1, total, url: result.target },
      };
      if (result.error) {
        yield {
          type: 'error',
          message: `处理 ${result.target} 时失败: ${result.error}`,
          code: CollectErrorCode.FETCH_FAILED,
        };
      } else {
        result.texts.forEach((text) => allTexts.add(text));
        yield {
          type: 'log',
          message: `成功从 ${result.target} 提取 ${result.texts.length} 条文本`,
        };
      }
    }
  }
  return allTexts;
}
