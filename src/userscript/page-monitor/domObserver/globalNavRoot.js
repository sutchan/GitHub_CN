/**
 * 全局导航观察根补绑模块
 * @file src/userscript/page-monitor/domObserver/globalNavRoot.js
 * @description 个人 / 组织页的横向 UnderlineNav 挂在全局 header 内，与主观察根
 * （main / 正文区）是兄弟关系，主根的 subtree 观察覆盖不到。这里维护已绑定的全局导航
 * 容器集合，并在观察器启动 / 回调中幂等补绑，避免导航 tab 被 React 回写英文后收不到变更。
 */
import { CONFIG } from '../../../config/index.js';
import { GLOBAL_NAVIGATION_SELECTORS } from '../../../config/selectors.js';

/** 已绑定的全局导航容器（header / UnderlineNav），断开观察后需重绑 */
const observedGlobalNavRoots = new Set();

/** 清空已绑定记录（观察器重绑 / 重启时调用） */
export function resetGlobalNavObserved() {
  observedGlobalNavRoots.clear();
}

/**
 * 补绑全局导航容器
 * @param {MutationObserver} observer 复用主观察器实例
 * @param {MutationObserverInit} observerConfig 主观察器配置
 * @returns {boolean} 本次是否新绑定了任一全局导航容器
 */
export function ensureGlobalNavObserved(observer, observerConfig) {
  let newlyBound = false;
  for (const selector of GLOBAL_NAVIGATION_SELECTORS) {
    let root;
    try {
      root = document.querySelector(selector);
    } catch (_error) {
      continue;
    }
    if (!root || observedGlobalNavRoots.has(root)) continue;
    try {
      observer.observe(root, { ...observerConfig, childList: true, subtree: true });
      observedGlobalNavRoots.add(root);
      newlyBound = true;
    } catch (error) {
      if (CONFIG.debugMode) {
        console.warn('[GitHub 中文翻译] 观察全局导航容器失败:', selector, error);
      }
    }
  }
  return newlyBound;
}
