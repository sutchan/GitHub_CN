/**
 * 翻译引擎门面
 * @file src/userscript/translation-core/engine/index.js
 * @description 对外只暴露「翻译这些范围」与「对账这批变更」两类动作。
 *   全量翻译按时间片推进，路由切换时旧的翻译轮次会被自动作废，避免两轮互相覆盖。
 */
import { performanceData, markTranslationStart, markTranslationEnd } from '../stats.js';
import { isTranslationEnabled } from '../../core/languageMode.js';
import { clearRegistry } from './registry.js';
import {
  reconcileBatch,
  reconcileSubtree,
  reconcileNode,
  reconcileElement,
  SHOW_ELEMENT_AND_TEXT,
} from './elementReconcile.js';

/** 每轮全量翻译的编号，新一轮开始时旧轮次停止 */
let runToken = 0;
/** 单个时间片的执行预算（毫秒） */
const SLICE_BUDGET_MS = 12;
/** Document 节点类型（Node.DOCUMENT_NODE） */
const DOCUMENT_NODE = 9;

/** 取高精度时钟，缺失时退回 Date.now */
function now() {
  return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
}

/**
 * 对指定范围做同步对账
 * @param {Array<Element|Document|DocumentFragment>} targets - 范围根
 * @returns {number} 改写次数
 */
export function translateTargets(targets) {
  if (!isTranslationEnabled()) return 0;
  let changed = 0;
  for (const target of targets || []) {
    if (!target) continue;
    changed += reconcileSubtree(target.nodeType === DOCUMENT_NODE ? target.body : target);
  }
  return changed;
}

/**
 * 全量对账整个文档（时间片推进）
 * @returns {Promise<number>} 改写次数
 */
export function translateDocument() {
  if (!isTranslationEnabled()) return Promise.resolve(0);
  const token = ++runToken;
  markTranslationStart();
  return new Promise((resolve) => {
    const root = typeof document === 'undefined' ? null : document.body;
    if (!root) {
      markTranslationEnd();
      resolve(0);
      return;
    }

    let walker = null;
    let changed = 0;

    const step = () => {
      if (token !== runToken) {
        resolve(changed);
        return;
      }
      if (!isTranslationEnabled()) {
        // 切换到英文原文模式：中止本轮时间片，已写入的译文由还原模块负责回滚
        markTranslationEnd();
        resolve(changed);
        return;
      }
      if (!walker) {
        walker = root.ownerDocument.createTreeWalker(root, SHOW_ELEMENT_AND_TEXT);
        if (reconcileNode(root)) changed++;
      }
      const deadline = now() + SLICE_BUDGET_MS;
      while (now() < deadline) {
        const node = walker.nextNode();
        if (!node) {
          markTranslationEnd();
          resolve(changed);
          return;
        }
        if (reconcileNode(node)) changed++;
      }
      setTimeout(step, 0);
    };

    step();
  });
}

/**
 * 对页面监控送来的变更集做对账
 * @param {object} batch - 变更集
 * @returns {number} 改写次数
 */
export function reconcileChanged(batch) {
  if (!isTranslationEnabled()) return 0;
  return reconcileBatch(batch);
}

/** 清空注册表索引（不回滚页面上的译文） */
export function resetRegistry() {
  clearRegistry();
}

/** 读取统计快照 */
export function getStats() {
  return { ...performanceData };
}

export { reconcileBatch, reconcileNode, reconcileElement, reconcileSubtree };
