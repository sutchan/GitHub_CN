/**
 * 页面监控状态模块
 * @file src/userscript/page-monitor/state.js
 * @description 只登记需要统一注销的事件监听。节点检查缓存已随 v2 引擎删除
 *   （引擎按当前 DOM 对账，不再缓存「检查过哪些节点」）。
 */
export const pageMonitorState = {
  eventListeners: [],

  addEventListener(listener) {
    this.eventListeners.push(listener);
    listener.target.addEventListener(listener.type, listener.handler);
  },

  cleanupEventListeners() {
    this.eventListeners.forEach((listener) => {
      try {
        listener.target.removeEventListener(listener.type, listener.handler);
      } catch (error) {
        console.warn('[GitHub 中文翻译] 移除事件监听器失败:', error);
      }
    });
    this.eventListeners = [];
  },
};
