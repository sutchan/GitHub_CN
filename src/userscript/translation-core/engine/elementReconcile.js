/**
 * 元素 / 子树对账
 * @file src/userscript/translation-core/engine/elementReconcile.js
 * @description 所有翻译入口最终都落到这里：元素自身文本、整句组、属性各对账一次。
 *   每次对账都从当前 DOM 重新判定，不读取「上次翻到哪」的快照。
 */
import { performanceData } from '../stats.js';
import { isTranslationEnabled } from '../../core/languageMode.js';
import { reconcileElementText } from './groupPlan.js';
import { reconcileAttributes } from './attributePlan.js';
import { reconcileTextNode } from './textPlan.js';
import { reconcileRelativeTimeLocale } from './relativeTime.js';
import { isInsideContent, isUiHost } from './policy.js';

/** TreeWalker 的 whatToShow 掩码：同时遍历元素与文本节点（SHOW_ELEMENT | SHOW_TEXT） */
// eslint-disable-next-line no-bitwise -- DOM TreeWalker 位掩码
export const SHOW_ELEMENT_AND_TEXT = 1 | 4;

/** 元素是否是本引擎关心的候选（UI 文案宿主、正文容器、带可翻译属性、相对时间组件） */
function isCandidateElement(element) {
  if (!element || element.nodeType !== 1) return false;
  if (element.tagName === 'RELATIVE-TIME') return true;
  if (isUiHost(element)) return true;
  if (isInsideContent(element)) return true;
  return (
    element.hasAttribute('placeholder') ||
    element.hasAttribute('aria-label') ||
    element.hasAttribute('title')
  );
}

/**
 * 对单个元素做幂等对账
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否发生改写
 */
export function reconcileElement(element) {
  if (!isTranslationEnabled()) return false;
  if (!element || element.nodeType !== 1 || !element.isConnected) return false;
  performanceData.elementsProcessed++;
  let changed = reconcileRelativeTimeLocale(element);
  if (reconcileElementText(element)) changed = true;
  if (reconcileAttributes(element)) changed = true;
  return changed;
}

/**
 * 处理 TreeWalker 命中的单个节点
 * @param {Node} node - 元素或文本节点
 * @returns {boolean} 是否发生改写
 */
export function reconcileNode(node) {
  if (!isTranslationEnabled()) return false;
  if (!node || !node.isConnected) return false;
  if (node.nodeType === 3) {
    // UI 文案由宿主元素统一处理（整句组也挂在宿主上），正文文本单独走
    if (isUiHost(node.parentElement)) return false;
    return isInsideContent(node.parentElement) ? reconcileTextNode(node) : false;
  }
  return isCandidateElement(node) ? reconcileElement(node) : false;
}

/**
 * 同步对账一棵子树（用于新增节点、显式传入的元素）
 * @param {Node} root - 子树根
 * @returns {number} 改写次数
 */
export function reconcileSubtree(root) {
  if (!isTranslationEnabled()) return 0;
  if (!root || !root.isConnected) return 0;
  let changed = 0;

  if (root.nodeType === 3) {
    return reconcileTextNode(root) ? 1 : 0;
  }
  if (root.nodeType !== 1) return 0;

  if (isCandidateElement(root) && reconcileElement(root)) changed++;

  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, SHOW_ELEMENT_AND_TEXT);
  while (walker.nextNode()) {
    if (reconcileNode(walker.currentNode)) changed++;
  }
  return changed;
}

/**
 * 对一组目标做对账（页面监控批量入口）
 * @param {{texts?: Iterable<Text>, elements?: Iterable<Element>, subtrees?: Iterable<Element>}} batch - 变更集
 * @returns {number} 改写次数
 */
export function reconcileBatch(batch) {
  if (!isTranslationEnabled()) return 0;
  if (!batch) return 0;
  let changed = 0;
  // 宿主元素与子树先于裸文本节点对账：合并句/模板句必须先由宿主建立整句组，
  // 否则 texts 逐点翻译会先把拆碎的文本节点写成半翻并登记记录，整句再也无法匹配。
  for (const element of batch.elements || []) {
    if (reconcileElement(element)) changed++;
  }
  for (const element of batch.subtrees || []) {
    changed += reconcileSubtree(element);
  }
  for (const node of batch.texts || []) {
    if (reconcileTextNode(node)) changed++;
  }
  if (changed) performanceData.batchProcessings++;
  return changed;
}
