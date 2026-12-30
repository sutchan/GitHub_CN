/**
 * DOM 变更队列
 * @file src/userscript/page-monitor/mutationQueue.js
 * @description 所有 MutationRecord 都进队列，不做权重打分、不按页面模式白名单丢弃。
 *   旧版用阈值判断「这次变更值不值得翻」，React 只回写一个文本节点时经常被整批丢掉，
 *   译文就停在英文。队列用 Set 去重，同一节点一轮只处理一次。
 */

/** 待对账的元素（自身文本/属性/整句组） */
const elements = new Set();
/** 待对账的文本节点（正文或非候选宿主） */
const texts = new Set();
/** 待展开对账的新增子树根 */
const subtrees = new Set();
/** 动态跳过/可见性信号触发的目标子树根（限流，避免 class/id 高频变更噪声） */
const skipSubtrees = new Set();

/** 触发目标子树限流入队的属性 */
const SKIP_SIGNAL_ATTRIBUTES = new Set([
  'data-no-translate',
  'translate',
  'itemprop',
  'class',
  'id',
  'hidden',
  'open',
  'data-overflowing',
]);
/** 单批跳过信号子树上限 */
const MAX_SKIP_SUBTREES = 30;

/** 判断节点是否仍挂在文档上 */
function connected(node) {
  return Boolean(node && node.isConnected !== false);
}

/**
 * 把一批 MutationRecord 放入队列
 * @param {MutationRecord[]} records - 观察器回调记录
 * @returns {void}
 */
export function enqueueMutations(records) {
  for (const record of records) {
    const target = record.target;
    if (!connected(target)) continue;

    if (record.type === 'characterData') {
      texts.add(target);
      if (target.parentElement) elements.add(target.parentElement);
      continue;
    }

    if (record.type === 'childList') {
      if (target.nodeType === 1) elements.add(target);
      record.addedNodes.forEach((node) => {
        if (node.nodeType === 1) subtrees.add(node);
        else if (node.nodeType === 3) texts.add(node);
      });
      continue;
    }

    if (record.type === 'attributes' && target.nodeType === 1) {
      // 跳过标记、可见性与溢出状态变化时没有子节点变更，按目标子树限流入队：
      // 由 translation-core 先还原已译文，再按当前 DOM 判定跳过或补翻
      if (SKIP_SIGNAL_ATTRIBUTES.has(record.attributeName)) {
        if (skipSubtrees.size < MAX_SKIP_SUBTREES) skipSubtrees.add(target);
      } else elements.add(target);
    }
  }
}

/**
 * 取出一批待处理节点
 * @param {number} [limit=150] - 每类节点单批上限
 * @returns {{elements: Element[], texts: Text[], subtrees: Element[], restore: Element[]}} 变更集
 */
export function takeMutations(limit = 150) {
  const take = (set) => {
    const out = Array.from(set).slice(0, limit);
    out.forEach((node) => set.delete(node));
    return out;
  };
  const regularSubtrees = take(subtrees);
  const restore = take(skipSubtrees);
  const mergedSubtrees = [
    ...regularSubtrees,
    ...restore.filter((node) => !regularSubtrees.includes(node)),
  ];
  return { elements: take(elements), texts: take(texts), subtrees: mergedSubtrees, restore };
}

/** 队列中待处理节点总数 */
export function pendingCount() {
  return elements.size + texts.size + subtrees.size + skipSubtrees.size;
}

/** 清空队列（停止监控时调用） */
export function clearQueue() {
  elements.clear();
  texts.clear();
  subtrees.clear();
  skipSubtrees.clear();
}
