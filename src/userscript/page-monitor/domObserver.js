/**
 * DOM 观察器
 * @file src/userscript/page-monitor/domObserver.js
 * @description 单观察器覆盖整棵文档：childList / characterData / attributes 全量捕获，
 *   队列化后按时间片对账。旧版只在 main 与少数关键区域内观察，并把低权重变更丢掉，
 *   React 回写正文、导航或弹层时没有任何后续补翻机会。
 */
import { ErrorHandler } from '../core/errorHandler/index.js';
import { enqueueMutations, takeMutations, pendingCount, clearQueue } from './mutationQueue.js';

/** 观察配置：整棵文档、文本内容与可翻译属性 */
const OBSERVER_OPTIONS = {
  childList: true,
  subtree: true,
  characterData: true,
  characterDataOldValue: true,
  attributes: true,
  // open / hidden：details 弹层展开或 hidden="until-found" 容器显露时触发子树补翻
  // lang：相对时间组件被回写后恢复中文 locale；data-content：导航占位宽度属性回写后补翻
  // data-overflowing：ActionBar 过滤按钮溢出/展开切换（CSS 控制的可见性翻转，无子节点变更）
  // data-no-translate / translate / itemprop / class / id：动态跳过信号，变化时还原或补翻子树
  attributeFilter: [
    'placeholder',
    'title',
    'aria-label',
    'open',
    'hidden',
    'lang',
    'data-content',
    'data-overflowing',
    'data-no-translate',
    'translate',
    'itemprop',
    'class',
    'id',
  ],
};

/** 单批处理后的让出间隔（毫秒） */
const DRAIN_DELAY_MS = 16;
/** 每批每类节点上限 */
const BATCH_LIMIT = 150;

/** 页面级容器整体更换时改走全量时间片翻译，避免同步遍历整页 */
const PAGE_ROOT_SELECTOR = 'body, .application-main, #js-repo-pjax-container';

export const domObserver = {
  observer: null,
  actions: null,
  scheduled: false,

  /**
   * 启动观察
   * @param {{reconcileBatch?: Function, translate?: Function}} actions - 翻译动作
   * @returns {void}
   */
  init(actions) {
    this.actions = actions || {};
    this.start();
  },

  start() {
    if (this.observer || typeof MutationObserver === 'undefined') return;
    const root = document.documentElement;
    if (!root) return;
    this.observer = new MutationObserver((records) => this.handle(records));
    this.observer.observe(root, OBSERVER_OPTIONS);
  },

  /**
   * 观察器回调：入队并调度，不做任何过滤
   * @param {MutationRecord[]} records - 变更记录
   */
  handle(records) {
    if (!records || records.length === 0) return;
    enqueueMutations(records);
    this.schedule();
  },

  schedule() {
    if (this.scheduled) return;
    this.scheduled = true;
    setTimeout(() => this.drain(), DRAIN_DELAY_MS);
  },

  /** 取一批变更交给引擎；剩余节点继续下一片 */
  drain() {
    this.scheduled = false;
    if (!this.actions?.reconcileBatch) {
      // 动作未注入时没有消费者，清空队列避免无界堆积
      clearQueue();
      return;
    }

    const batch = takeMutations(BATCH_LIMIT);
    const pageRoots = batch.subtrees.filter((node) => {
      try {
        return node.matches(PAGE_ROOT_SELECTOR);
      } catch (_error) {
        return false;
      }
    });

    if (pageRoots.length > 0) {
      // 整页容器被替换：走全量翻译（内部时间片），其余变更下一轮继续
      this.actions.translate?.();
      batch.subtrees = batch.subtrees.filter((node) => !pageRoots.includes(node));
    }

    try {
      this.actions.reconcileBatch(batch);
    } catch (error) {
      ErrorHandler.handleError('DOM 变更对账', error, ErrorHandler.ERROR_TYPES.DOM_OPERATION);
    }

    if (pendingCount() > 0) this.schedule();
  },

  stop() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.scheduled = false;
    clearQueue();
  },
};
