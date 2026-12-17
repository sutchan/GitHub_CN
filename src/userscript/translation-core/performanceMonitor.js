/**
 * 性能监控模块
 * @file src/userscript/translation-core/performanceMonitor.js
 * @description 统计对象收敛到 stats.js，引擎、界面翻译、正文翻译写同一份计数。
 */
import { CONFIG } from '../config/index.js';
import { performanceData, resetPerformanceData } from './stats.js';

export const performanceMonitor = {
  get performanceData() {
    return performanceData;
  },

  resetPerformanceData() {
    resetPerformanceData();
  },

  logPerformanceData() {
    if (CONFIG.debugMode && CONFIG.performance?.logTiming) {
      const duration = Date.now() - performanceData.translateStartTime;
      console.log(`[GitHub 中文翻译] 性能数据 - 总耗时: ${duration}ms`);
      console.log(`  元素处理: ${performanceData.elementsProcessed}`);
      console.log(`  文本翻译: ${performanceData.textsTranslated}`);
      console.log(`  回写恢复: ${performanceData.revertsRecovered}`);
      console.log(`  缓存命中: ${performanceData.cacheHits}`);
      console.log(`  缓存未命中: ${performanceData.cacheMisses}`);
    }
  },

  recordPerformanceEvent(eventType, data = {}) {
    switch (eventType) {
      case 'dom-operation':
        performanceData.domOperations++;
        performanceData.domOperationTime += data.duration || 0;
        break;
      case 'network-request':
        performanceData.networkRequests++;
        performanceData.networkRequestTime += data.duration || 0;
        break;
      case 'dictionary-lookup':
        performanceData.dictionaryLookups++;
        break;
      case 'partial-match':
        performanceData.partialMatches++;
        break;
      case 'batch-processing':
        performanceData.batchProcessings++;
        break;
      case 'error':
        performanceData.errorCount++;
        break;
      default:
        break;
    }
  },

  getPerformanceStats() {
    const stats = { ...performanceData };
    if (stats.translateStartTime > 0) {
      stats.totalDuration =
        stats.translateEndTime > 0
          ? stats.translateEndTime - stats.translateStartTime
          : Date.now() - stats.translateStartTime;
    } else {
      stats.totalDuration = 0;
    }

    const totalCacheRequests = stats.cacheHits + stats.cacheMisses;
    stats.cacheHitRate =
      totalCacheRequests > 0
        ? ((stats.cacheHits / totalCacheRequests) * 100).toFixed(2) + '%'
        : '0%';

    stats.avgDomOperationTime =
      stats.domOperations > 0
        ? (stats.domOperationTime / stats.domOperations).toFixed(2) + 'ms'
        : '0ms';

    return stats;
  },

  exportPerformanceData() {
    const data = {
      timestamp: new Date().toISOString(),
      stats: this.getPerformanceStats(),
      userAgent: navigator.userAgent,
      browserLanguage: navigator.language,
    };
    return JSON.stringify(data, null, 2);
  },
};
