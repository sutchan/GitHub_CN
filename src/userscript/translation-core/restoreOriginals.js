/**
 * 英文原文还原模块
 * @file src/userscript/translation-core/restoreOriginals.js
 * @description 切换到英文原文模式时，按翻译注册表把本引擎写入的译文还原：
 *   文本节点写回 record.source；可译属性写回 record.source；<relative-time> 恢复原始 lang。
 *   只还原「当前值仍是本引擎写入值」的节点，React 后来改写过的内容保持不变；
 *   注册表记录继续保留，切回中文时可复用原文/译文直接重译。
 */
import { getTextRecord, getAttrRecord } from './engine/registry.js';
import { restoreRelativeTimeLocale } from './engine/relativeTime.js';
import { TRANSLATABLE_ATTRIBUTES } from './engine/policy.js';

/** NodeFilter.SHOW_TEXT 的值（固定为 4，避免依赖全局 NodeFilter） */
const SHOW_TEXT = 4;
const ELEMENT_NODE = 1;

/**
 * 还原单个文本节点（含整句组成员）
 * @param {Text} node - 文本节点
 * @returns {boolean} 是否发生还原
 */
function restoreTextNode(node) {
  const record = getTextRecord(node);
  if (!record) return false;
  const current = node.nodeValue || '';
  if (current !== record.applied || current === record.source) return false;
  node.nodeValue = record.source;
  return true;
}

/**
 * 还原元素上的可译属性与相对时间 lang
 * @param {Element} element - 目标元素
 * @returns {number} 还原的属性条数
 */
function restoreElementAttributes(element) {
  let restored = 0;
  for (const name of TRANSLATABLE_ATTRIBUTES) {
    const record = getAttrRecord(element, name);
    if (!record) continue;
    const current = element.getAttribute(name) || '';
    if (current !== record.applied || current === record.source) continue;
    element.setAttribute(name, record.source);
    restored++;
  }
  if (restoreRelativeTimeLocale(element)) restored++;
  return restored;
}

/**
 * 解析还原范围（缺省为整页 body）
 * @param {Element} [root] - 范围根
 * @returns {Element|null} 实际根元素
 */
function resolveRoot(root) {
  if (root && root.nodeType === ELEMENT_NODE) return root;
  if (typeof document === 'undefined') return null;
  return document.body || document.documentElement;
}

/**
 * 还原整页（或指定根子树）的英文原文
 * @param {Element} [root] - 范围根，缺省整页
 * @returns {number} 还原的文本与属性条数
 */
export function restoreOriginals(root) {
  const scope = resolveRoot(root);
  if (!scope) return 0;
  let restored = 0;

  const doc = scope.ownerDocument || document;
  const walker = doc.createTreeWalker(scope, SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    if (restoreTextNode(node)) restored++;
    node = walker.nextNode();
  }

  restored += restoreElementAttributes(scope);
  for (const element of scope.querySelectorAll('*')) {
    restored += restoreElementAttributes(element);
  }
  return restored;
}
