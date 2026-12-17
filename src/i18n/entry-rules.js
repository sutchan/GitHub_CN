/**
 * 词条口径的统一规则
 * @file src/i18n/entry-rules.js
 * @description 用户脚本运行时与 Next.js 工作台共用同一套「什么叫有效词条」的判定：
 *   空键、非字符串值、「待翻译: 」占位值一律不算可翻译词条。两边各自实现过一次，
 *   结果同一份词典在脚本里能翻、在看板里算缺口，或者导入时把对象值写成
 *   "[object Object]" 混进词典。这里收敛为唯一实现。
 */

/** 采集阶段写出的未翻译占位前缀 */
export const UNTRANSLATED_PREFIX = '待翻译: ';

/** 生成大小写变体的键长上限 */
export const MAX_KEY_LENGTH_FOR_CASE_VARIANTS = 100;

/** Trie 部分匹配的文本长度上限，超过只做精确匹配 */
export const MAX_PARTIAL_MATCH_TEXT_LENGTH = 120;

/**
 * 值是否为可用的译文
 * @param {unknown} value - 词典值
 * @returns {boolean} 非空字符串且不是未翻译占位
 */
export function isTranslatedValue(value) {
  return typeof value === 'string' && value.length > 0 && !value.startsWith(UNTRANSLATED_PREFIX);
}

/**
 * 键值对是否为可入库、可查询的有效词条
 * @param {unknown} key - 原文键
 * @param {unknown} value - 译文值
 * @returns {boolean} 键为非空字符串且值可用
 */
export function isTranslatableEntry(key, value) {
  return typeof key === 'string' && key.trim().length > 0 && isTranslatedValue(value);
}

/**
 * 键归一化：去首尾标点与多余空白、统一小写，仅用于近似键聚类
 * @param {string} key - 原文键
 * @returns {string} 归一化键
 */
export function normalizeEntryKey(key) {
  return String(key)
    .trim()
    .toLowerCase()
    .replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, '')
    .replace(/\s+/g, ' ');
}
