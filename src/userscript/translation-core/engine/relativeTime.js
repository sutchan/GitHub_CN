/**
 * <relative-time> 语言属性对账
 * @file src/userscript/translation-core/engine/relativeTime.js
 * @description 让 GitHub 的 <relative-time> 组件按中文渲染相对时间（如「4 minutes ago」→「4分钟前」）。
 *   改写前登记原始 lang（是否存在与取值），切换到英文原文模式时按登记还原，
 *   避免英文模式下相对时间仍被强制显示为中文。
 */
import {
  getOriginalLangRecord,
  setOriginalLangRecord,
  clearOriginalLangRecord,
} from './registry.js';

const RELATIVE_TIME_TAG = 'RELATIVE-TIME';
const CHINESE_LANG = 'zh-CN';

/**
 * 对 <relative-time> 设置中文 lang，并记录改写前的原始值（只记录第一次）
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否改写了 lang 属性
 */
export function reconcileRelativeTimeLocale(element) {
  if (element.tagName !== RELATIVE_TIME_TAG) return false;
  if (element.getAttribute('lang') === CHINESE_LANG) return false;
  if (!getOriginalLangRecord(element)) {
    setOriginalLangRecord(element, {
      had: element.hasAttribute('lang'),
      value: element.getAttribute('lang'),
    });
  }
  element.setAttribute('lang', CHINESE_LANG);
  return true;
}

/**
 * 还原 <relative-time> 的原始 lang 属性并清除记录
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否发生还原
 */
export function restoreRelativeTimeLocale(element) {
  const record = getOriginalLangRecord(element);
  if (!record) return false;
  if (record.had) {
    element.setAttribute('lang', record.value ?? '');
  } else {
    element.removeAttribute('lang');
  }
  clearOriginalLangRecord(element);
  return true;
}
