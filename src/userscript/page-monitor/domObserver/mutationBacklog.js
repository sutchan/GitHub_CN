/**
 * DOM 变更记录累计
 * @file src/userscript/page-monitor/domObserver/mutationBacklog.js
 * @description debounce 只把「最后一次调用」的参数交给回调，而 MutationObserver 按微任务
 *   分批投递记录：React 连续重渲染时，前面几批记录会被整批丢掉（导航 tab 的文本回写常常
 *   就在其中，丢掉后既不触发重译、也不会再补）。这里自行累计，回调消费时一次性取走。
 */

/** 累计上限：只用于兜住极端情况下的内存占用，正常批次远小于该值 */
const BACKLOG_LIMIT = 2000;

/** 跨回调累计的变更记录 */
let pending = [];

/**
 * 追加一批变更记录
 * @param {MutationRecord[]} mutations - 观察器本次投递的记录
 * @returns {void}
 */
export function pushMutations(mutations) {
  if (!mutations || mutations.length === 0) return;
  for (const mutation of mutations) pending.push(mutation);
  if (pending.length > BACKLOG_LIMIT) {
    pending = pending.slice(-BACKLOG_LIMIT);
  }
}

/**
 * 取走全部累计记录并清空
 * @returns {MutationRecord[]} 累计的变更记录
 */
export function takeMutations() {
  const taken = pending;
  pending = [];
  return taken;
}

/** 清空累计记录（观察器重建时调用） */
export function resetMutationBacklog() {
  pending = [];
}
