/**
 * 页面监控主模块
 * @file src/userscript/page-monitor/index.js
 * @description v2：单观察器 + 队列 + 路由全量对账。页面监控只负责「何时翻」，
 *   翻什么、翻没翻由翻译引擎的注册表决定。
 */
import { CONFIG } from '../config/index.js';
import { markPageUnloading, registerPageUnloadHandler } from '../core/pageLifecycle.js';
import { pathListener } from './pathListener.js';
import { domObserver } from './domObserver.js';
import { pageMonitorState } from './state.js';

export const pageMonitor = {
  actions: {},

  init() {
    try {
      this.setupPageUnloadHandler();

      pathListener.init(() => {
        this.translateWithThrottle();
      });

      domObserver.init(this.buildObserverActions());

      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 页面监控初始化完成（全量观察）');
      }
    } catch (error) {
      console.error('[GitHub 中文翻译] 页面监控初始化失败:', error);
    }
  },

  /** 观察器只拿到两个动作，不直连翻译核心 */
  buildObserverActions() {
    return {
      reconcileBatch: (batch) => this.actions.reconcileBatch?.(batch),
      translate: () => this.actions.translate?.(),
    };
  },

  setupPageUnloadHandler() {
    const unloadHandler = () => {
      markPageUnloading();
      this.cleanup();
    };

    registerPageUnloadHandler(unloadHandler, (type, handler) => {
      pageMonitorState.addEventListener({ target: window, type, handler });
    });
  },

  /** 路由变化：整页重新对账（内部按时间片推进） */
  translateWithThrottle() {
    return this.actions.translate?.();
  },

  /**
   * 注入翻译动作（由装配根调用）
   * @param {{ translate: Function, translateCriticalElementsOnly?: Function, reconcileBatch?: Function }} actions - 动作集合
   */
  setTranslateActions(actions) {
    this.actions = actions || {};
    if (domObserver.observer) domObserver.actions = this.buildObserverActions();
  },

  stop() {
    try {
      domObserver.stop();
      pathListener.stop();
      // 统一注销 state 注册表里的事件监听，避免 restart() 时重复追加 unload 等监听
      pageMonitorState.cleanupEventListeners();
      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 页面监控已停止');
      }
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 停止监控失败:', error);
      }
    }
  },

  cleanup() {
    try {
      this.stop();
      pageMonitorState.cleanupEventListeners();
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 清理页面监控资源失败:', error);
      }
    }
  },

  restart() {
    this.stop();
    setTimeout(() => this.init(), 100);
  },
};
