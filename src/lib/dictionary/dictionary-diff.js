/**
 * 词条级词典 diff（纯函数，Node 与浏览器复用）
 * @file src/lib/dictionary/dictionary-diff.js
 * @version 1.17.2
 * @date 2026-12-16
 * @description 计算两轮词典的新增 / 删除 / 变更。唯一实现：`dictionary-io.js`（ESM，前端）
 *   与 `scripts/history-diff.cjs`（CJS，Node 脚本）均复用本模块，避免两份同构代码各自维护。
 */

/**
 * 词条级 diff 两轮词典
 * @param {Record<string, string>} [prev] - 上一轮词典
 * @param {Record<string, string>} [curr] - 本轮词典
 * @returns {{ added: Array<{ term: string, translation: string }>,
 *   removed: Array<{ term: string, translation: string }>,
 *   changed: Array<{ term: string, prev: string, curr: string }> }}
 */
export function diffDictionaries(prev, curr) {
  const p = prev || {};
  const c = curr || {};
  const added = [];
  const removed = [];
  const changed = [];
  const keys = new Set([...Object.keys(p), ...Object.keys(c)]);
  for (const term of keys) {
    const inP = term in p;
    const inC = term in c;
    if (inP && inC) {
      if (p[term] !== c[term]) changed.push({ term, prev: p[term], curr: c[term] });
    } else if (inC) {
      added.push({ term, translation: c[term] });
    } else {
      removed.push({ term, translation: p[term] });
    }
  }
  return { added, removed, changed };
}
