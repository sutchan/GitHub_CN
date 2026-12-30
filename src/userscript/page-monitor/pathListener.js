/**
 * 路径变化监听模块
 * @file src\userscript\page-monitor\pathListener.js
 * @version 1.13.34
 * @date 2026-06-10
 * @author Sut
 * @description 监听URL路径变化
 */
import { CONFIG } from '../config/index.js';
import { debounce } from '../../utils/functionUtils.js';
import { pageMonitorState } from './state.js';

export const pathListener = {
  lastPath: '',
  onPathChange: null,
  originalPushState: null,
  originalReplaceState: null,
  /** 已注册的 popstate 回调，供重复 init / stop 精确注销 */
  popstateHandler: null,

  /** 还原 history 方法，避免重复 init 层层包装、cleanup 后仍污染页面 */
  restoreHistoryMethods() {
    if (this.originalPushState && typeof history !== 'undefined') {
      history.pushState = this.originalPushState;
      history.replaceState = this.originalReplaceState;
      this.originalPushState = null;
      this.originalReplaceState = null;
    }
  },

  /** 注销上一次经 pageMonitorState 登记的 popstate 监听，防止 restart/init 叠加 */
  removePopstateListener() {
    if (!this.popstateHandler) return;
    const listeners = pageMonitorState.eventListeners;
    for (let i = listeners.length - 1; i >= 0; i--) {
      const listener = listeners[i];
      if (listener.type === 'popstate' && listener.handler === this.popstateHandler) {
        listener.target.removeEventListener(listener.type, listener.handler);
        listeners.splice(i, 1);
      }
    }
    this.popstateHandler = null;
  },

  init(pathChangeCallback) {
    this.onPathChange = pathChangeCallback;
    this.lastPath = window.location.pathname + window.location.search;
    this.setupPathListener();
  },

  setupPathListener() {
    this.removePopstateListener();
    const popstateHandler = debounce(() => {
      const currentPath = window.location.pathname + window.location.search;
      if (currentPath !== this.lastPath) {
        this.handlePathChange();
      }
    }, CONFIG.routeChangeDelay || 500);

    // 只经 pageMonitorState 注册一次，保证 stop/cleanup 可完整注销
    pageMonitorState.addEventListener({
      target: window,
      type: 'popstate',
      handler: popstateHandler,
    });
    this.popstateHandler = popstateHandler;

    this.restoreHistoryMethods();
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;
    this.originalPushState = originalPushState;
    this.originalReplaceState = originalReplaceState;

    history.pushState = function (...args) {
      originalPushState.apply(this, args);
      pathListener.handlePathChange();
    };

    history.replaceState = function (...args) {
      originalReplaceState.apply(this, args);
      pathListener.handlePathChange();
    };
  },

  stop() {
    this.removePopstateListener();
    this.restoreHistoryMethods();
  },

  handlePathChange() {
    try {
      const currentPath = window.location.pathname + window.location.search;
      if (currentPath === this.lastPath) return;
      this.lastPath = currentPath;

      if (CONFIG.debugMode) {
        console.log(`[GitHub 中文翻译] 页面路径变化: ${currentPath}`);
      }

      if (this.onPathChange) {
        setTimeout(() => {
          this.onPathChange();
        }, CONFIG.routeChangeDelay || 500);
      }
    } catch (error) {
      console.error('[GitHub 中文翻译] 路径变化处理失败:', error);
    }
  },
};
