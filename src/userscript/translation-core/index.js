/**
 * 翻译核心主模块
 * @file src\userscript\translation-core\index.js
 */
import { CONFIG } from '../config/index.js';
import { ErrorHandler } from '../core/errorHandler/index.js';
import { normalizeLanguageMode, setLanguageMode } from '../core/languageMode.js';
import { isPageUnloading } from '../core/pageLifecycle.js';
import { pageModeDetector } from '../core/pageModeDetector.js';
import { dictionaryManager } from './dictionaryManager.js';
import { performanceMonitor } from './performanceMonitor.js';
import { cacheController } from './cacheController.js';
import { translate, translateCriticalElementsOnly } from './translator.js';
import { restoreOriginals } from './restoreOriginals.js';
import { setupPageUnloadHandler, startCacheCleanupTimer } from './lifecycle.js';
import { reconcileChanged } from './engine/index.js';
import { isSkippedElement } from './engine/policy.js';

/** 节点自身或祖先是否处于跳过范围（含动态 data-no-translate / translate=no / 技术标记） */
function isInSkippedScope(node) {
  let current = node?.nodeType === 3 ? node.parentElement : node;
  while (current && current.nodeType === 1) {
    if (isSkippedElement(current)) return true;
    current = current.parentElement;
  }
  return false;
}

export const translationCore = {
  /** 页面是否正在卸载（只读，单一来源为 core/pageLifecycle） */
  get isPageUnloading() {
    return isPageUnloading();
  },
  cacheCleanupTimer: null,
  unloadHandler: null,

  init() {
    try {
      // 向 core 层注入词典恢复能力：core 只持有钩子，不感知词典实现
      ErrorHandler.registerDictionaryRecovery(() => dictionaryManager.init());
      dictionaryManager.init();
      this.unloadHandler = setupPageUnloadHandler(this);
      this.cacheCleanupTimer = startCacheCleanupTimer(this);
      this.warmUpCache();

      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 翻译核心初始化完成');
      }
    } catch (error) {
      ErrorHandler.handleError('翻译核心初始化', error, ErrorHandler.ERROR_TYPES.INITIALIZATION);
    }
  },

  cleanup() {
    try {
      if (this.cacheCleanupTimer) {
        clearInterval(this.cacheCleanupTimer);
        this.cacheCleanupTimer = null;
      }

      if (this.unloadHandler) {
        window.removeEventListener('beforeunload', this.unloadHandler);
        window.removeEventListener('unload', this.unloadHandler);
        window.removeEventListener('pagehide', this.unloadHandler);
        this.unloadHandler = null;
      }

      this.clearCache();

      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 翻译核心资源清理完成');
      }
    } catch (error) {
      ErrorHandler.handleError('翻译核心资源清理', error, ErrorHandler.ERROR_TYPES.OTHER);
    }
  },

  detectPageMode() {
    return pageModeDetector.detectPageMode();
  },

  getCurrentPageModeConfig() {
    return pageModeDetector.getCurrentPageModeConfig();
  },

  async translate(targetElements = null) {
    return translate(targetElements);
  },

  translateCriticalElementsOnly() {
    return translateCriticalElementsOnly();
  },

  /**
   * 应用页面显示语言模式（中文译文 / 英文原文）
   * @param {'zh'|'en'} mode - 目标模式
   * @returns {Promise<'zh'|'en'>} 实际应用的模式
   */
  async applyLanguageMode(mode) {
    const next = setLanguageMode(normalizeLanguageMode(mode));
    if (next === 'en') {
      // 先置 en 阻断引擎后续对账，再把已写入的译文还原为英文原文
      restoreOriginals();
      return next;
    }
    await this.translate();
    return next;
  },

  /**
   * 对页面监控送来的 DOM 变更批次做幂等对账
   * @param {{texts?: Iterable<Text>, elements?: Iterable<Element>, subtrees?: Iterable<Element>, restore?: Iterable<Element>}} batch - 变更集
   * @returns {number} 改写次数
   */
  reconcileBatch(batch) {
    if (!batch) return 0;
    let changed = 0;
    // 动态跳过标记出现时，先按注册表还原该子树已写入的译文
    for (const root of batch.restore || []) {
      if (isSkippedElement(root)) changed += restoreOriginals(root);
    }
    // 跳过范围内的节点不得进入对账：否则「当前值 === source 复用旧译文」会立刻把还原结果翻回去
    const filterNodes = (nodes) =>
      Array.from(nodes || []).filter((node) => !isInSkippedScope(node));
    return (
      reconcileChanged({
        elements: filterNodes(batch.elements),
        subtrees: filterNodes(batch.subtrees),
        texts: filterNodes(batch.texts),
      }) + changed
    );
  },

  cleanCache() {
    cacheController.cleanCache();
  },

  clearCache() {
    cacheController.clearCache();
  },

  warmUpCache() {
    cacheController.warmUpCache(this.isPageUnloading);
  },

  /**
   * 性能快照：作为装配根注入给 UI 性能面板的数据源
   * @returns {Object} 性能统计
   */
  getPerformanceStats: () => performanceMonitor.getPerformanceStats(),
};
