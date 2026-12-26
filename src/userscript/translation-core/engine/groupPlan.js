/**
 * 整句（多文本节点 / 跨子元素）对账
 * @file src/userscript/translation-core/engine/groupPlan.js
 * @description 处理 `Contribution<!-- --> settings` 与
 *   `Updated <relative-time>Dec 8, 2026</relative-time>` 这类被 React 拆碎的句子。
 *   旧版命中后把子节点置空，却只记住元素快照；React 只回写其中一个节点时，
 *   另一半永远丢失。这里把「节点清单 + 各自原文 + 上次写入值」一起登记，
 *   任一节点被改都能重建整句、重新翻译。
 */
import { CONFIG } from '../../config/index.js';
import { dictionaryManager } from '../dictionaryManager.js';
import { performanceData } from '../stats.js';
import { collectPatternTextNodes, translateByPattern } from '../patternTranslations.js';
import { isHiddenElement, isVisuallyHiddenText } from '../selectorUtils/index.js';
import {
  getGroupRecord,
  setGroupRecord,
  clearGroupRecord,
  setTextRecord,
  clearTextRecord,
} from './registry.js';
import { reconcileTextNode, toSafeText } from './textPlan.js';
import { isInsideNavigation, isSkippedElement, isUiHost } from './policy.js';

/** 合并匹配的长度上限，与词典「120 字符以上只做精确匹配」一致 */
const MAX_MERGED_TEXT_LENGTH = 120;
/** 跨子元素模板的长度与节点数上限（Pulse 汇总句会被拆成 17 个文本节点） */
const MAX_PATTERN_TEXT_LENGTH = 160;
const MAX_PATTERN_TEXT_NODES = 24;
const COMMENT_NODE = 8;

/** 元素是否可作为整句翻译宿主 */
function canGroupElement(element) {
  if (!element || element.nodeType !== 1) return false;
  if (!isUiHost(element)) return false;
  if (isSkippedElement(element)) return false;
  if (!isInsideNavigation(element) && isHiddenElement(element) && !isVisuallyHiddenText(element)) {
    return false;
  }
  return !element.closest('code, pre, textarea');
}

/** 取元素自身的直接文本子节点 */
function directTextNodes(element) {
  return Array.from(element.childNodes).filter((node) => node.nodeType === 3);
}

/**
 * 按整串原文规划合并译文
 * @param {string} merged - 合并后的原文
 * @returns {{target: string}|null} 规划结果
 */
function planMerged(merged) {
  const trimmed = merged.trim();
  const minLength = CONFIG.performance?.minTextLengthToTranslate || 3;
  if (trimmed.length < minLength || trimmed.length > MAX_MERGED_TEXT_LENGTH) return null;
  const translated = dictionaryManager.getTranslatedText(trimmed);
  if (!translated || typeof translated !== 'string' || translated === trimmed) return null;
  const safeText = toSafeText(translated);
  if (!safeText || safeText === trimmed) return null;
  const offset = merged.indexOf(trimmed);
  if (offset < 0) return null;
  return { target: merged.slice(0, offset) + safeText };
}

/**
 * 写入整句译文：首节点承载整句，其余节点置空但不删除
 * @param {Element} element - 宿主元素
 * @param {'merged'|'pattern'} kind - 组类型
 * @param {Text[]} nodes - 参与节点
 * @param {string[]} sources - 各节点原文
 * @param {string} target - 整句译文
 * @returns {boolean} 是否发生改写
 */
function applyGroup(element, kind, nodes, sources, target) {
  let changed = false;
  const applied = nodes.map((_node, index) => (index === 0 ? target : ''));
  nodes.forEach((node, index) => {
    if (node.nodeValue !== applied[index]) {
      node.nodeValue = applied[index];
      changed = true;
    }
    setTextRecord(node, {
      source: sources[index],
      target: applied[index],
      applied: applied[index],
      groupOwner: element,
    });
  });
  setGroupRecord(element, { kind, nodes, sources, applied, target });
  if (changed) {
    performanceData.domOperations++;
    performanceData.textsTranslated++;
  }
  return changed;
}

/** 解散整句组：把被置空的节点还原成原文，交给逐点对账处理 */
function dissolveGroup(element, group) {
  group.nodes.forEach((node, index) => {
    if (node.isConnected && (node.nodeValue || '') === group.applied[index]) {
      node.nodeValue = group.sources[index];
    }
    clearTextRecord(node);
  });
  clearGroupRecord(element);
}

/**
 * 已有整句组时，按当前节点值重建原文再翻一次
 * @param {Element} element - 宿主元素
 * @param {object} group - 整句记录
 * @returns {boolean} 是否发生改写
 */
function reconcileGroup(element, group) {
  if (group.nodes.some((node) => !node.isConnected)) {
    dissolveGroup(element, group);
    return false;
  }
  const dirty = group.nodes.some((node, index) => (node.nodeValue || '') !== group.applied[index]);
  if (!dirty) return false;

  // 未被 React 改动的节点用登记原文，被改动的用当前值：拼回「这一句现在是什么」
  const sources = group.nodes.map((node, index) => {
    const current = node.nodeValue || '';
    return current === group.applied[index] ? group.sources[index] : current;
  });
  const logical = sources.join('');
  const plan =
    group.kind === 'merged' ? planMerged(logical) : { target: translateByPattern(logical.trim()) };
  if (plan?.target) {
    return applyGroup(element, group.kind, group.nodes, sources, toSafeText(plan.target));
  }

  // 句子已被改写成没有对应词条的内容：还原原文，逐点翻译能翻多少算多少
  dissolveGroup(element, group);
  return false;
}

/**
 * 对元素做整句/逐点对账
 * @param {HTMLElement} element - 候选元素
 * @returns {boolean} 是否发生改写
 */
export function reconcileElementText(element) {
  if (!element || element.nodeType !== 1) return false;

  const group = getGroupRecord(element);
  if (group) {
    if (reconcileGroup(element, group)) return true;
    // 组已解散：继续按当前 DOM 走逐点/整句流程；未变动的组直接结束
    if (getGroupRecord(element)) return false;
  }

  if (!canGroupElement(element)) {
    let changed = false;
    for (const node of directTextNodes(element)) {
      if (reconcileTextNode(node)) changed = true;
    }
    return changed;
  }

  const nodes = directTextNodes(element);
  const onlyText = Array.from(element.childNodes).every(
    (node) => node.nodeType === 3 || node.nodeType === COMMENT_NODE,
  );

  // 纯文本被 React 拆成多节点：必须整串匹配，避免 "Contribution 设置" 半翻
  if (onlyText && nodes.length > 1) {
    const plan = planMerged(nodes.map((node) => node.nodeValue || '').join(''));
    if (plan) {
      const sources = nodes.map((node) => node.nodeValue || '');
      return applyGroup(element, 'merged', nodes, sources, plan.target);
    }
  }

  // 含子元素：先整串模板，避免 "Updated" 被 "Update" 词条拆坏
  if (element.childElementCount > 0 && !element.querySelector('a, button')) {
    const full = collectPatternTextNodes(element, MAX_PATTERN_TEXT_NODES);
    const text = full
      ? full
          .map((node) => node.nodeValue || '')
          .join('')
          .trim()
      : '';
    if (text && text.length <= MAX_PATTERN_TEXT_LENGTH) {
      const translated = translateByPattern(text);
      if (translated) {
        const sources = full.map((node) => node.nodeValue || '');
        return applyGroup(element, 'pattern', full, sources, toSafeText(translated));
      }
    }
  }

  let changed = false;
  for (const node of nodes) {
    if (reconcileTextNode(node)) changed = true;
  }
  return changed;
}
