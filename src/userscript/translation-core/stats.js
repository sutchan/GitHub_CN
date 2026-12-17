/**
 * 翻译引擎性能统计
 * @file src/userscript/translation-core/stats.js
 * @description 引擎与性能面板共用的唯一统计对象；旧版把统计挂在 elementTranslator 实例上，
 *   正文翻译、占位符翻译各自维护一份计数，面板永远只能看到其中一部分。
 */

export const initialPerformanceData = {
  translateStartTime: 0,
  translateEndTime: 0,
  elementsProcessed: 0,
  textsTranslated: 0,
  cacheHits: 0,
  cacheMisses: 0,
  cacheEvictions: 0,
  cacheCleanups: 0,
  domOperations: 0,
  domOperationTime: 0,
  networkRequests: 0,
  networkRequestTime: 0,
  dictionaryLookups: 0,
  partialMatches: 0,
  batchProcessings: 0,
  errorCount: 0,
  totalMemory: 0,
  revertsRecovered: 0,
};

/** 运行期统计（跨轮次累计，面板可随时读取） */
export const performanceData = { ...initialPerformanceData };

/** 开始一轮全量对账 */
export function markTranslationStart() {
  performanceData.translateStartTime = Date.now();
  performanceData.translateEndTime = 0;
}

/** 结束一轮全量对账 */
export function markTranslationEnd() {
  performanceData.translateEndTime = Date.now();
}

/** 重置统计（清缓存 / 重新初始化时调用） */
export function resetPerformanceData() {
  Object.assign(performanceData, initialPerformanceData);
}
