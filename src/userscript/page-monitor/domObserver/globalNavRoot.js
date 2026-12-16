/**
 * 全局导航观察根补绑模块
 * @file src/userscript/page-monitor/domObserver/globalNavRoot.js
 * @description 个人 / 组织页的横向 UnderlineNav 挂在全局 header 内，与主观察根
 * （main / 正文区）是兄弟关系，主根的 subtree 观察覆盖不到。这里维护已绑定的全局导航
 * 容器集合，并在观察器启动 / 回调中幂等补绑，避免导航 tab 被 React 回写英文后收不到变更。
 */
import { CONFIG } from '../../config/index.js';
import { GLOBAL_NAVIGATION_SELECTORS } from '../../config/selectors.js';

/** 已绑定的全局导航容器（header / UnderlineNav），断开观察后需重绑 */
const observedGlobalNavRoots = new Set();

/** 可翻译英文：至少两个拉丁字母；脚本自身写入的译文都含中文，据此区分「谁写的」 */
const TRANSLATABLE_LATIN_PATTERN = /[A-Za-z]{2}/;
/** 中文 / 日文假名，命中即视为已汉化文本 */
const CJK_PATTERN = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
/** 判断新增元素文本时的采样长度，避免整棵子树 textContent 的全量拼接开销 */
const TEXT_SAMPLE_LENGTH = 200;

/** 单页最多绑定的全局导航容器数：移动端 / 桌面端会各渲染一份，限定上限兜住异常页面 */
const MAX_GLOBAL_NAV_ROOTS = 8;

/** 清空已绑定记录（观察器重绑 / 重启时调用） */
export function resetGlobalNavObserved() {
  observedGlobalNavRoots.clear();
}

/**
 * 补绑全局导航容器
 * @param {MutationObserver} observer 复用主观察器实例
 * @param {MutationObserverInit} observerConfig 主观察器配置
 * @returns {boolean} 本次是否新绑定了任一全局导航容器
 * @description 每个选择器取全部命中节点，而不是只取第一个：GitHub 会同时渲染移动端 /
 *   桌面端两份导航，仓库页也同时存在「仓库 tab」与「文件列表」两条 UnderlineNav。
 *   只绑第一个会让另一份被 React 回写后永远停在英文，而它正好是某个断点下的可见副本。
 */
export function ensureGlobalNavObserved(observer, observerConfig) {
  let newlyBound = false;

  // 清掉已脱离文档的旧根：否则同一位置重新渲染出的新节点会被误判成「已绑定」
  for (const root of observedGlobalNavRoots) {
    if (!root.isConnected) observedGlobalNavRoots.delete(root);
  }

  for (const selector of GLOBAL_NAVIGATION_SELECTORS) {
    let roots;
    try {
      roots = document.querySelectorAll(selector);
    } catch (_error) {
      continue;
    }
    for (const root of roots) {
      if (observedGlobalNavRoots.size >= MAX_GLOBAL_NAV_ROOTS) break;
      if (observedGlobalNavRoots.has(root)) continue;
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
  }
  return newlyBound;
}

/**
 * 文本是否「值得重译」：含拉丁字母且不含中文
 * @param {string} text - 待判定文本
 * @returns {boolean} 需要重译返回 true
 * @description 脚本写入的译文都含中文（`Code` → `代码`），因此本判定天然排除自激回环；
 *   React 回写的英文才命中。
 */
function hasTranslatableLatin(text) {
  const value = (text || '').trim();
  if (value.length < 2) return false;
  return TRANSLATABLE_LATIN_PATTERN.test(value) && !CJK_PATTERN.test(value);
}

/**
 * 取出变更所属元素节点
 * @param {Node} node - 变更目标 / 新增节点
 * @returns {Element|null} 元素节点
 */
function elementOf(node) {
  if (!node) return null;
  return node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
}

/**
 * 元素是否位于全局导航容器内
 * @param {Element} element - 目标元素
 * @returns {boolean} 命中任一全局导航选择器返回 true
 */
function isInsideGlobalNavigation(element) {
  if (!element || typeof element.closest !== 'function') return false;
  return GLOBAL_NAVIGATION_SELECTORS.some((selector) => {
    try {
      return Boolean(element.closest(selector));
    } catch (_error) {
      return false;
    }
  });
}

/**
 * 全局导航里是否有「英文重新出现」的文本变更
 * @param {MutationRecord[]} mutations - 观察器变更记录
 * @returns {boolean} 需要为导航单独触发一次翻译
 * @description 加权阈值按「整批变更」判定，且只检查前 `maxMutationProcessing` 条记录。
 *   React 重渲染一个页面往往产生数百条记录（属性、骨架节点增删），导航 tab 的文本回写
 *   排在末尾，会被挤在检查窗口之外，`contentChanges` 记为 0 → 整批判定「不值得翻译」，
 *   tab 就永久停在英文。导航文案体量很小，这里给它一条不经过阈值的专用通道。
 */
export function isGlobalNavContentMutation(mutations) {
  if (!Array.isArray(mutations) || mutations.length === 0) return false;

  for (const mutation of mutations) {
    if (!mutation || !mutation.target) continue;

    if (mutation.type === 'characterData') {
      const newValue = mutation.target.textContent || '';
      if ((mutation.oldValue || '').trim() === newValue.trim()) continue;
      if (!hasTranslatableLatin(newValue)) continue;
      if (isInsideGlobalNavigation(elementOf(mutation.target))) return true;
      continue;
    }

    if (mutation.type === 'childList' && mutation.addedNodes && mutation.addedNodes.length > 0) {
      const hasLatinText = Array.from(mutation.addedNodes).some((node) => {
        if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.TEXT_NODE) return false;
        return hasTranslatableLatin((node.textContent || '').slice(0, TEXT_SAMPLE_LENGTH));
      });
      if (!hasLatinText) continue;
      if (isInsideGlobalNavigation(elementOf(mutation.target))) return true;
    }
  }

  return false;
}
