/**
 * 元素翻译适配层
 * @file src/userscript/translation-core/elementTranslator/index.js
 * @description v2 起元素翻译不再维护独立状态与统计，全部委托给翻译引擎的
 *   幂等对账。保留本模块只为兼容既有调用点（关键区域兜底、菜单回归测试）。
 */
import { translateCriticalElements } from './critical.js';
import { getStats, reconcileElement } from '../engine/index.js';

export const elementTranslator = {
  /** 当前统计数据（只读快照） */
  get performanceData() {
    return getStats();
  },

  /**
   * 翻译单个元素（幂等；React 回写后可重复调用）
   * @param {HTMLElement} element - 目标元素
   * @returns {boolean} 是否发生改写
   */
  translateElement(element) {
    return reconcileElement(element);
  },

  /**
   * 只翻译关键区域（失败降级兜底）
   * @returns {Promise<void>} 完成后 resolve
   */
  async translateCriticalElementsOnly() {
    return translateCriticalElements((element) => this.translateElement(element));
  },
};
