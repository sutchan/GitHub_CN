/**
 * 词典导入 / 导出 / 合并 / 筛选（纯函数，可在 Node 与浏览器复用）
 * @file src/lib/dictionary/dictionary-io.js
 * @version 1.13.9
 * @description 供「词库管理台」使用的无副作用工具：扁平对象 ↔ 条目数组转换、
 *   关键字筛选、排序、浅合并与容错解析。下载（依赖 DOM）由调用方负责。
 */
import { isTranslatableEntry, UNTRANSLATED_PREFIX } from '../../utils/entryRules.js';

/**
 * 是否为可入库词条：非空键、非空非占位译文，且不是 key === value 的恒等译文
 * @param {unknown} key
 * @param {unknown} value
 * @returns {boolean}
 */
function isValidDictionaryEntry(key, value) {
  return isTranslatableEntry(key, value) && key.trim() !== value.trim();
}

/**
 * 将词典对象转为有序条目数组
 * @param {Record<string, string>} dict
 * @returns {{ key: string, value: string }[]}
 */
export function toEntries(dict) {
  return Object.keys(dict).map((key) => ({ key, value: dict[key] }));
}

/**
 * 按关键字（key 或 value，大小写不敏感）筛选
 * @param {{ key: string, value: string }[]} entries
 * @param {string} query
 * @returns {{ key: string, value: string }[]}
 */
export function filterEntries(entries, query) {
  const q = (query ?? '').trim().toLowerCase();
  if (!q) return entries;
  return entries.filter(
    (e) => e.key.toLowerCase().includes(q) || String(e.value).toLowerCase().includes(q),
  );
}

/**
 * 按字段与方向排序
 * @param {{ key: string, value: string }[]} entries
 * @param {'key' | 'value'} by
 * @param {'asc' | 'desc'} dir
 * @returns {{ key: string, value: string }[]}
 */
export function sortEntries(entries, by = 'key', dir = 'asc') {
  const sorted = [...entries].sort((a, b) =>
    by === 'value' ? a.value.localeCompare(b.value) : a.key.localeCompare(b.key),
  );
  return dir === 'desc' ? sorted.reverse() : sorted;
}

/**
 * 浅合并词典（incoming 覆盖 base），返回新对象
 * @param {Record<string, string>} base
 * @param {Record<string, string>} incoming
 * @returns {Record<string, string>}
 */
export function mergeDictionaries(base, incoming) {
  return { ...base, ...incoming };
}

/**
 * 解析采集导出的 terms 数组（{ exportedAt, total, terms: [{ text, status }] }）。
 *   该格式是「待补译清单」而非可入库词典：缺 value 时写入「待翻译: <text>」占位，
 *   由统一口径拒绝并计入 skipped，绝不生成 key === value 的恒等伪译文。
 * @param {unknown[]} items - terms 数组
 * @param {(key: unknown, value: unknown) => void} accept - 词条接收器
 */
function acceptTermEntries(items, accept) {
  for (const item of items) {
    if (!item || typeof item !== 'object') {
      accept(null, null);
      continue;
    }
    const key = 'key' in item ? item.key : item.text;
    // 缺译文的采集条目填「待翻译: 」占位，使其被 isTranslatableEntry 统一拒绝
    const value = 'value' in item ? item.value : `${UNTRANSLATED_PREFIX}${String(key)}`;
    accept(key, value);
  }
}

/**
 * 容错解析导入文本，支持：扁平对象 { en: zh } / 条目数组 [{ key, value }] /
 *   采集结果包装格式 { exportedAt, total, terms: [{ text, status }] }。
 *   包装格式只消费 terms，显式忽略 exportedAt / total 等元数据，避免生成伪词条；
 *   只有键非空、值为有效译文且非恒等/占位才会入库；对象值不再被
 *   String() 强转成 "[object Object]"，跳过条数通过 skipped 返回给界面提示。
 * @param {string} text
 * @returns {{ ok: true, data: Record<string, string>, count: number, skipped: number }
 *   | { ok: false, error: string }}
 */
export function parseImportedDictionary(text) {
  const trimmed = (text ?? '').trim();
  if (!trimmed) return { ok: false, error: '内容为空' };
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: 'JSON 解析失败' };
  }
  // 防御原型键：普通对象 {} 写入 k === '__proto__' 时会被 Object.prototype 的 setter
  // 吞掉，词条静默丢失。用无原型对象承载，返回时展开为普通对象以保持对外行为不变。
  const safe = Object.create(null);
  let skipped = 0;
  let wrapped = false;
  const accept = (key, value) => {
    if (isValidDictionaryEntry(key, value)) safe[key] = value;
    else skipped += 1;
  };

  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (item && typeof item === 'object' && 'key' in item && 'value' in item) {
        accept(item.key, item.value);
      } else {
        skipped += 1;
      }
    }
  } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.terms)) {
    // 采集导出包装格式：待补译清单，只解析 terms，元数据不作为词条入库
    wrapped = true;
    acceptTermEntries(parsed.terms, accept);
  } else if (parsed && typeof parsed === 'object') {
    for (const k of Object.keys(parsed)) accept(k, parsed[k]);
  } else {
    return { ok: false, error: '不支持的词典格式' };
  }
  const count = Object.keys(safe).length;
  if (count === 0) {
    return {
      ok: false,
      error: wrapped ? '采集导出为待补译清单，请先为 terms 补充译文再导入' : '未解析到有效词条',
    };
  }
  return { ok: true, data: { ...safe }, count, skipped };
}

/**
 * 计算词典补丁（added / updated 分离，值相同跳过）
 * @param {Record<string, string>} base 当前合并词典
 * @param {Record<string, string>} incoming 待入库词典
 * @returns {{ added: Record<string, string>, updated: Record<string, string> }}
 */
export function buildDictionaryPatch(base, incoming) {
  // 防御原型键：added/updated 均以无原型对象累加，避免 '__proto__' 词条被 setter 吞掉；
  // 返回时展开为普通对象，保持对外返回值原型不变。
  const added = Object.create(null);
  const updated = Object.create(null);
  const b = base || {};
  const i = incoming || {};
  for (const [k, v] of Object.entries(i)) {
    // 恒等译文与「待翻译: 」占位不得新增，更不得覆盖既有中文
    if (!isValidDictionaryEntry(k, v)) continue;
    if (Object.prototype.hasOwnProperty.call(b, k)) {
      if (b[k] !== v) updated[k] = v;
    } else {
      added[k] = v;
    }
  }
  return { added: { ...added }, updated: { ...updated } };
}

/**
 * 应用补丁到词典（不可变，返回新对象）
 * @param {Record<string, string>} base
 * @param {{ added?: Record<string, string>, updated?: Record<string, string> }} patch
 * @returns {Record<string, string>}
 */
export function applyPatch(base, patch) {
  // 防御原型键：以无原型对象作为合并目标，避免补丁里的 '__proto__' 词条被 setter 吞掉；
  // 返回时展开为普通对象，保持对外返回值原型与不可变性不变。
  const next = Object.assign(Object.create(null), base || {});
  for (const [k, v] of Object.entries(patch.added || {})) {
    if (isValidDictionaryEntry(k, v)) next[k] = v;
  }
  for (const [k, v] of Object.entries(patch.updated || {})) {
    if (isValidDictionaryEntry(k, v)) next[k] = v;
  }
  return { ...next };
}

/**
 * 渲染 PR 式 diff 预览文本（供复制 / 下载）
 * @param {{ added?: Record<string, string>, updated?: Record<string, string> }} patch
 * @returns {string}
 */
export function renderDiffPreview(patch) {
  const lines = [];
  for (const [k, v] of Object.entries(patch.added || {})) lines.push(`+ "${k}": "${v}"`);
  for (const [k, v] of Object.entries(patch.updated || {})) lines.push(`~ "${k}": "${v}"`);
  return lines.length ? lines.join('\n') : '(无变更)';
}

// 词条级 diff 复用唯一实现（Node 与浏览器共享）；保留本模块的公开导出契约
export { diffDictionaries } from './dictionary-diff.js';
