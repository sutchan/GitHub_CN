/**
 * 单文本节点对账
 * @file src/userscript/translation-core/engine/textPlan.js
 * @description 唯一的「要不要重翻」判据：节点当前值 vs 注册表里的原文/译文/上次写入值。
 *   React 把中文回写成英文时，当前值等于记录的原文，直接复用已算好的译文，
 *   不再查词、不再依赖任何「已翻译」标记。
 */
import { dictionaryManager } from '../dictionaryManager.js';
import { performanceData } from '../stats.js';
import { isTranslationEnabled } from '../../core/languageMode.js';
import { getTextRecord, setTextRecord, isGroupNode } from './registry.js';
import { canTranslateContentText, canTranslateUiText } from './policy.js';

/** 过滤控制字符，避免写入非法文本导致渲染异常 */
export function toSafeText(text) {
  return [...text].filter((c) => c.charCodeAt(0) > 31 && c.charCodeAt(0) !== 127).join('');
}

/**
 * 把当前原文规划成目标值（保留前后空白）
 * @param {string} raw - 节点当前完整文本
 * @returns {{target: string}|null} 规划结果，无译文返回 null
 */
export function planTextValue(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const translated = dictionaryManager.getTranslatedText(trimmed);
  if (!translated || typeof translated !== 'string' || translated === trimmed) return null;
  const safeText = toSafeText(translated);
  if (!safeText || safeText === trimmed) return null;
  const offset = raw.indexOf(trimmed);
  if (offset < 0) return null;
  return { target: raw.slice(0, offset) + safeText + raw.slice(offset + trimmed.length) };
}

/**
 * 写入译文并登记记录
 * @param {Text} node - 文本节点
 * @param {string} source - 写入前的完整原文
 * @param {string} target - 目标文本
 * @returns {boolean} 是否发生写入
 */
export function applyText(node, source, target) {
  const changed = node.nodeValue !== target;
  if (changed) {
    node.nodeValue = target;
    performanceData.domOperations++;
    performanceData.textsTranslated++;
  }
  setTextRecord(node, { source, target, applied: target });
  return changed;
}

/**
 * 对单个文本节点做一次幂等对账
 * @param {Text} node - 文本节点
 * @returns {boolean} 是否改写了节点
 */
export function reconcileTextNode(node) {
  if (!isTranslationEnabled()) return false;
  if (!node || node.nodeType !== 3 || !node.isConnected) return false;
  // 整句组的成员由宿主元素统一处理，单点改写会把句子拆碎
  if (isGroupNode(node)) return false;

  const current = node.nodeValue || '';
  const record = getTextRecord(node);

  if (record) {
    // 已是我们写入的译文：无事可做
    if (current === record.applied) return false;
    // React 回写英文：复用已算好的译文，零词典查询恢复
    if (current === record.source) {
      const recovered = node.nodeValue !== record.target;
      if (recovered) {
        node.nodeValue = record.target;
        performanceData.domOperations++;
        performanceData.textsTranslated++;
        performanceData.revertsRecovered++;
      }
      return recovered;
    }
  }

  if (!canTranslateUiText(node) && !canTranslateContentText(node)) return false;

  const plan = planTextValue(current);
  if (!plan) return false;
  return applyText(node, current, plan.target);
}
