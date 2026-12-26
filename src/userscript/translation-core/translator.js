/**
 * 翻译执行入口
 * @file src/userscript/translation-core/translator.js
 * @description v2：整页/指定区域都交给引擎做幂等对账。全量翻译按时间片推进，
 *   路由切换会作废旧轮次；批处理失败时退到关键区域兜底，但不再重建任何状态。
 */
import { CONFIG } from '../config/index.js';
import { ErrorHandler } from '../core/errorHandler/index.js';
import { isTranslationEnabled } from '../core/languageMode.js';
import { pageModeDetector } from '../core/pageModeDetector.js';
import { dictionaryManager } from './dictionaryManager.js';
import { elementTranslator } from './elementTranslator/index.js';
import { performanceMonitor } from './performanceMonitor.js';
import { markTranslationEnd, markTranslationStart, resetPerformanceData } from './stats.js';
import { translateDocument, translateTargets } from './engine/index.js';

/**
 * 翻译页面或指定区域
 * @param {Array<Element>|null} [targetElements=null] - 指定范围；为空时翻全页
 * @returns {Promise<void>} 完成后 resolve
 */
export async function translate(targetElements = null) {
  if (!isTranslationEnabled()) return;
  if (!dictionaryManager.dictionary || Object.keys(dictionaryManager.dictionary).length === 0) {
    dictionaryManager.init();
  }

  const pageMode = pageModeDetector.detectPageMode();
  if (CONFIG.debugMode) {
    console.log(`[GitHub 中文翻译] 当前页面模式: ${pageMode}`);
  }

  resetPerformanceData();
  markTranslationStart();

  try {
    if (Array.isArray(targetElements)) {
      translateTargets(targetElements);
    } else {
      await translateDocument();
    }
  } catch (error) {
    const recovery = ErrorHandler.handleError(
      '翻译执行',
      error,
      ErrorHandler.ERROR_TYPES.TRANSLATION,
      {
        retryable: true,
        recoveryFn: () => elementTranslator.translateCriticalElementsOnly(),
        maxRetries: 1,
      },
    );
    await Promise.resolve(recovery).catch(() => {});
  } finally {
    markTranslationEnd();
    performanceMonitor.logPerformanceData();
  }
}

/** 只翻关键区域（装配根与降级链使用） */
export function translateCriticalElementsOnly() {
  return elementTranslator.translateCriticalElementsOnly();
}
