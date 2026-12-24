/**
 * 文本归一化与词典匹配（纯函数，服务端进程内分析用）
 * @file src/lib/collect/text-match.js
 * @version 1.18.0
 * @date 2026-12-24
 * @description 与 scripts/collect-dict.cjs 的归一化 / 匹配规则保持一致，供 /api/collect 与
 *   /api/batch-collect 在无子进程的 serverless 环境直接分析（不再 spawn 脚本）。
 *   规则：解码常见 HTML 实体、压缩空白、去首尾标点与占位符，再按大小写不敏感精确匹配。
 */

/** 常见 HTML 实体（按处理顺序排列，与 collect-dict.cjs 保持一致） */
const NAMED_ENTITIES = [
  ['&nbsp;', ' '],
  ['&amp;', '&'],
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
];

/** 模板 / 占位符 token 正则（printf、Python 命名、编号、mustache、Ruby 命名） */
const TEMPLATE_TOKEN_RE =
  /%(\d+\$)?[sdnioxXfgeEGc%]|%\([^)]+\)[sdnioxX]|\{\d+\}|\{\{[^}]+\}\}|:[A-Za-z_]\w*/g;

/**
 * 归一化候选文本，降低误判
 * @param {string} raw - 原始文本
 * @returns {string} 归一化后的文本
 */
export function normalizeText(raw) {
  let s = (raw ?? '').trim();
  for (const [entity, char] of NAMED_ENTITIES) s = s.replaceAll(entity, char);
  s = s.replace(/&#39;|&apos;/g, "'");
  s = s.replace(/\s+/g, ' ');
  s = s.replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, '').trim();
  return s;
}

/**
 * 剥离模板 / 占位符 token，使含占位符的已翻译串仍可命中普通词典词条
 * @param {string} raw - normalizeText 之后的文本
 * @returns {string} 剥离占位符后的文本
 */
export function stripTemplateTokens(raw) {
  return raw.replace(TEMPLATE_TOKEN_RE, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * 判定归一化文本是否为可翻译候选（过滤纯数字 / 纯标点 / 不含字母或中文的噪声）
 * @param {string} norm - 归一化后的文本
 * @returns {boolean}
 */
export function isTranslatableCandidate(norm) {
  if (norm.length < 2 || norm.length > 300) return false;
  if (/^\d+$/.test(norm)) return false;
  if (/^[\s\p{P}]+$/u.test(norm)) return false;
  if (/^[^a-zA-Z\u4e00-\u9fa5]+$/.test(norm)) return false;
  return true;
}

/**
 * 预构建词典索引（避免逐条文本重复归一化整本词典）
 * @param {Record<string, string>} dictionary - 合并后的词典
 * @returns {{ dictionary: Record<string, string>, normalized: Record<string, string>, stripped: Record<string, string> }}
 */
export function createDictionaryIndex(dictionary = {}) {
  const normalized = {};
  for (const key of Object.keys(dictionary)) {
    normalized[normalizeText(key).toLowerCase()] = dictionary[key];
  }
  const stripped = {};
  for (const nk of Object.keys(normalized)) {
    const sk = stripTemplateTokens(nk);
    if (sk) stripped[sk] = normalized[nk];
  }
  return { dictionary, normalized, stripped };
}

/**
 * 在词典索引中查找归一化文本
 * @param {string} norm - 归一化文本
 * @param {ReturnType<typeof createDictionaryIndex>} index - 词典索引
 * @returns {boolean} 是否命中
 */
export function matchDictionary(norm, index) {
  const key = norm.toLowerCase();
  const strippedKey = stripTemplateTokens(key);
  return Boolean(
    index.dictionary[norm] ||
    index.dictionary[key] ||
    index.dictionary[norm.toUpperCase()] ||
    index.normalized[key] ||
    (strippedKey && index.stripped[strippedKey]),
  );
}

/**
 * 基于已构建索引找出未翻译与已翻译词条
 * @param {string[]} texts - 原始文本列表
 * @param {ReturnType<typeof createDictionaryIndex>} index - 词典索引
 * @returns {{ untranslated: string[], translated: Set<string> }}
 */
export function findUntranslatedWithIndex(texts, index) {
  const untranslated = [];
  const translated = new Set();
  for (const text of texts) {
    const norm = normalizeText(text);
    if (!isTranslatableCandidate(norm)) continue;
    if (matchDictionary(norm, index)) translated.add(norm);
    else untranslated.push(norm);
  }
  return { untranslated, translated };
}

/**
 * 找出未翻译词条（与 scripts/collect-dict.cjs 的 findUntranslated 同口径）
 * @param {string[]} texts - 原始文本列表
 * @param {Record<string, string>} dictionary - 合并后的词典
 * @returns {{ untranslated: string[], translated: Set<string> }}
 */
export function findUntranslated(texts, dictionary) {
  return findUntranslatedWithIndex(texts, createDictionaryIndex(dictionary));
}
