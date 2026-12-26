/**
 * 属性对账（placeholder / title / aria-label）
 * @file src/userscript/translation-core/engine/attributePlan.js
 * @description 旧版靠 `data-github-zh-placeholder` 标记「已翻过」，React 重渲染把
 *   placeholder 写回英文后标记还在，输入框就永远停在英文。这里同样只认注册表记录：
 *   当前值等于原文就重放译文，等于译文就跳过。
 */
import { dictionaryManager } from '../dictionaryManager.js';
import { performanceData } from '../stats.js';
import { isTranslationEnabled } from '../../core/languageMode.js';
import { getAttrRecord, setAttrRecord } from './registry.js';
import { canTranslateAttribute, TRANSLATABLE_ATTRIBUTES } from './policy.js';
import { toSafeText } from './textPlan.js';

/**
 * 对元素上的可翻译属性做一次幂等对账
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否发生改写
 */
export function reconcileAttributes(element) {
  if (!isTranslationEnabled()) return false;
  if (!element || element.nodeType !== 1 || !element.isConnected) return false;
  let changed = false;

  for (const name of TRANSLATABLE_ATTRIBUTES) {
    if (!element.hasAttribute(name)) continue;
    const current = element.getAttribute(name) || '';
    const record = getAttrRecord(element, name);

    if (record) {
      if (current === record.applied) continue;
      if (current === record.source) {
        if (current !== record.target) {
          element.setAttribute(name, record.target);
          performanceData.domOperations++;
          performanceData.textsTranslated++;
          performanceData.revertsRecovered++;
          changed = true;
        }
        continue;
      }
    }

    if (!canTranslateAttribute(element, name, current)) continue;
    const trimmed = current.trim();
    // 属性只接受整串精确命中/模板命中，禁止 Trie 部分替换（避免「上一页 page」这类半翻）
    const translated = dictionaryManager.getTranslatedText(trimmed, true);
    if (!translated || translated === trimmed) continue;
    const safeText = toSafeText(translated);
    if (!safeText) continue;
    const target = current.replace(trimmed, safeText);
    if (element.getAttribute(name) !== target) {
      element.setAttribute(name, target);
      performanceData.domOperations++;
      performanceData.textsTranslated++;
      changed = true;
    }
    setAttrRecord(element, name, { source: current, target, applied: target });
  }

  return changed;
}
