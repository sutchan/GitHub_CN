/**
 * 翻译缓存管理控制器
 * @file src/userscript/translation-core/cacheController.js
 * @description v2 只清「词典查询缓存 + 引擎注册表索引」，不再遍历 DOM 摘除
 *   `data-github-zh-translated` 之类的标记（标记机制已删除），也不会回滚已译文案。
 */
import { CONFIG } from '../config/index.js';
import { dictionaryManager } from './dictionaryManager.js';
import { resetRegistry } from './engine/index.js';
import { resetPerformanceData } from './stats.js';

export const cacheController = {
  cleanCache() {
    try {
      dictionaryManager.cacheManager?.cleanCache?.();
      if (CONFIG.debugMode) {
        const size = dictionaryManager.cacheManager?.translationCache?.size || 0;
        console.log(`[GitHub 中文翻译] 缓存清理完成，当前大小: ${size}`);
      }
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 缓存清理失败:', error);
      }
    }
  },

  clearCache() {
    try {
      dictionaryManager.cacheManager?.clearCache?.();
      resetRegistry();
      resetPerformanceData();
      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 词典缓存与翻译状态索引已清空');
      }
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 清除缓存时出错:', error);
      }
    }
  },

  warmUpCache(isPageUnloading) {
    if (!CONFIG.performance?.enableTranslationCache) return;
    try {
      Object.keys(dictionaryManager.dictionary)
        .filter((key) => {
          const value = dictionaryManager.dictionary[key];
          return typeof value === 'string' && !value.startsWith('待翻译: ') && key.length <= 50;
        })
        .slice(0, 100)
        .forEach((key) => {
          dictionaryManager.cacheManager.setToCache(
            key,
            dictionaryManager.dictionary[key],
            isPageUnloading,
          );
        });
    } catch (error) {
      console.error('[GitHub 中文翻译] 缓存预热失败:', error);
    }
  },
};
