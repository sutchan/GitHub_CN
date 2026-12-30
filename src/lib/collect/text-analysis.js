/**
 * 进程内词典分析（覆盖率 + 未翻译词条 + SSE 事件流）
 * @file src/lib/collect/text-analysis.js
 * @version 1.18.0
 * @date 2026-12-24
 * @description 取代原先 spawn scripts/collect-dict.cjs 的子进程清洗：词典由打包进服务端包的
 *   src/dictionaries 直接合并，分析纯内存完成，不写临时文件 / 报告 / 历史（serverless 只读文件系统安全）。
 *   事件契约与旧子进程输出保持兼容：log / progress(analyze) / term / done。
 */
import { mergeAllDictionaries } from '../../dictionaries/index.js';
import { CollectErrorCode } from './collect-codes.js';
import {
  createDictionaryIndex,
  findUntranslatedWithIndex,
  isTranslatableCandidate,
  matchDictionary,
  normalizeText,
} from './text-match.js';

/** 单次事件流最多逐条下发的待翻译词条数（避免超长 SSE 日志） */
const MAX_STREAM_TERMS = 50;
/** Top 未命中日志展示条数 */
const TOP_UNMATCHED_LOGS = 5;

/**
 * 计算一组 UI 串相对词典的翻译覆盖率（口径与 scripts/coverage.cjs 一致）
 * @param {Array<string | { text: string, page?: string }>} entries - UI 串
 * @param {Record<string, string>} dictionary - 词条→译文词典
 * @param {{ topN?: number }} [options] - topN：Top-N 未命中条数（默认 10）
 * @returns {object} 覆盖率统计结果
 */
export function computeCoverage(entries, dictionary, options = {}) {
  const topN = Number.isInteger(options.topN) && options.topN > 0 ? options.topN : 10;
  const index = createDictionaryIndex(dictionary);
  const byPage = new Map();
  const unmatchedFreq = new Map();
  let total = 0;
  let covered = 0;

  for (const entry of entries) {
    const text = typeof entry === 'string' ? entry : entry && entry.text;
    if (typeof text !== 'string') continue;
    const norm = normalizeText(text);
    if (!isTranslatableCandidate(norm)) continue;
    const page = typeof entry === 'string' ? '(default)' : entry.page || '(default)';
    if (!byPage.has(page)) byPage.set(page, { total: 0, covered: 0, unmatched: [] });
    const stat = byPage.get(page);
    stat.total += 1;
    total += 1;
    if (matchDictionary(norm, index)) {
      stat.covered += 1;
      covered += 1;
    } else {
      const term = norm.toLowerCase();
      stat.unmatched.push(term);
      unmatchedFreq.set(term, (unmatchedFreq.get(term) || 0) + 1);
    }
  }

  const rate = total > 0 ? covered / total : 0;
  const byPageOut = {};
  const lowCoveragePages = [];
  for (const [page, stat] of byPage) {
    const pageRate = stat.total > 0 ? stat.covered / stat.total : 0;
    byPageOut[page] = {
      total: stat.total,
      covered: stat.covered,
      rate: pageRate,
      unmatched: stat.unmatched,
    };
    lowCoveragePages.push({ page, total: stat.total, covered: stat.covered, rate: pageRate });
  }
  lowCoveragePages.sort((a, b) => a.rate - b.rate || b.total - a.total);

  const topUnmatched = [...unmatchedFreq.entries()]
    .map(([term, count]) => ({ term, count }))
    .sort((a, b) => b.count - a.count || a.term.localeCompare(b.term))
    .slice(0, topN);

  return {
    total,
    covered,
    uncovered: total - covered,
    rate,
    byPage: byPageOut,
    lowCoveragePages,
    topUnmatched,
  };
}

/**
 * 一站式分析：未翻译词条 + 覆盖率（与 scripts/collect-dict.cjs 的 analyzeTexts 同口径）
 * @param {string[]} texts - 原始文本行
 * @param {Record<string, string>} dictionary - 合并后的词典
 * @returns {{ untranslated: string[], translated: Set<string>, coverage: object }}
 */
export function analyzeTexts(texts, dictionary) {
  const index = createDictionaryIndex(dictionary);
  const { untranslated, translated } = findUntranslatedWithIndex(texts, index);
  const coverage = computeCoverage(texts, dictionary);
  return { untranslated, translated, coverage };
}

/**
 * 生成分析事件流（log / term / done），供采集接口直接透传 SSE
 * @param {Iterable<string>} texts - 待分析文本集合
 * @param {{ signal?: AbortSignal, dictionary?: Record<string, string>, maxTerms?: number }} [options] - 运行时选项
 * @returns {AsyncGenerator<object>} 采集事件流
 */
export async function* runTextAnalysis(texts, options = {}) {
  const { signal, dictionary = mergeAllDictionaries(), maxTerms = MAX_STREAM_TERMS } = options;
  if (signal?.aborted) {
    yield { type: 'error', message: '请求已取消', code: CollectErrorCode.INPUT_INVALID };
    return;
  }

  const list = Array.isArray(texts) ? texts : Array.from(texts ?? []);
  yield { type: 'log', message: `[词典采集] 已加载 ${Object.keys(dictionary).length} 个词条` };

  const { untranslated, translated, coverage } = analyzeTexts(list, dictionary);
  if (signal?.aborted) {
    yield { type: 'error', message: '请求已取消', code: CollectErrorCode.INPUT_INVALID };
    return;
  }

  yield {
    type: 'log',
    message: `[词典采集] 已翻译: ${translated.size}, 待翻译: ${untranslated.length}`,
  };
  yield {
    type: 'log',
    message: `[覆盖率] 候选 ${coverage.total} / 覆盖 ${coverage.covered} / 覆盖率 ${(coverage.rate * 100).toFixed(1)}%`,
  };

  const unique = [...new Set(untranslated)].sort();
  yield { type: 'log', message: `📊 发现 ${unique.length} 个待翻译词条` };
  for (let i = 0; i < unique.length && i < maxTerms; i += 1) {
    yield { type: 'term', data: { text: unique[i] } };
    yield { type: 'log', message: `${i + 1}. "${unique[i]}"` };
  }
  if (unique.length > maxTerms) {
    yield { type: 'log', message: `... 还有 ${unique.length - maxTerms} 个词条` };
  }
  if (unique.length > 0) {
    yield {
      type: 'log',
      message: '💡 将上述词条按 \'"词条": "待翻译: 词条"\' 形式加入词典文件即可生效',
    };
  }
  if (coverage.topUnmatched.length > 0) {
    const top = coverage.topUnmatched
      .slice(0, TOP_UNMATCHED_LOGS)
      .map((u) => `"${u.term}"(${u.count})`)
      .join('、');
    yield { type: 'log', message: `Top 未命中：${top}` };
  }

  yield { type: 'log', message: '✅ 文本清洗完成' };
  // term 事件只逐条下发前 maxTerms 条以保持日志轻量；done 携带完整去重词条列表，避免前端导出截断
  yield { type: 'done', code: 0, data: { terms: unique } };
}
