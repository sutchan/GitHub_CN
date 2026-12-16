/**
 * DOM观察器启动模块
 * @file src/userscript/page-monitor/domObserver/setup.js
 */
import { CONFIG } from '../../config/index.js';
import { debounce } from '../../../utils/functionUtils.js';
import { pageModeDetector } from '../../core/pageModeDetector.js';
import {
  ensureGlobalNavObserved,
  isGlobalNavContentMutation,
  resetGlobalNavObserved,
} from './globalNavRoot.js';
import { domObserverConfig } from './config.js';
import { pushMutations, resetMutationBacklog, takeMutations } from './mutationBacklog.js';
import {
  ensurePortalRootObserved,
  isPortalContentMutation,
  resetPortalRootObserved,
  schedulePortalRootBinding,
} from './portalRoot.js';
import { pageMonitorState } from '../state.js';

export function setupDomObserver(domObserver, translationTriggerCallback) {
  try {
    resetPortalRootObserved();
    resetGlobalNavObserved();
    if (domObserver.observer) {
      try {
        domObserver.observer.disconnect();
        domObserver.observer = null;
      } catch (error) {
        if (CONFIG.debugMode) {
          console.warn('[GitHub 中文翻译] 断开现有observer失败:', error);
        }
      }
    }

    const pageMode = pageModeDetector.detectPageMode();
    const rootNode = domObserverConfig.selectOptimalRootNode(pageMode);
    const observerConfig = domObserverConfig.getOptimizedObserverConfig(pageMode);

    if (CONFIG.debugMode) {
      console.log('[GitHub 中文翻译] 当前页面模式:', pageMode);
    }

    const handleMutations = () => {
      const mutations = takeMutations();
      try {
        // Portal 根由 React 在页面脚本之后才创建，这里每次回调时补绑一次（幂等）
        const portalNewlyBound = ensurePortalRootObserved(
          domObserver.observer,
          rootNode,
          observerConfig,
        );
        // 全局导航容器可能晚于主观察根出现，回调里同样幂等补绑一次
        const globalNavNewlyBound = ensureGlobalNavObserved(domObserver.observer, observerConfig);
        const pageMode = pageModeDetector.detectPageMode();
        // 弹窗与下拉菜单的插入不走常规内容判定（profile / dashboard 模式下 childList 一律返回 false），
        // 这里单独放行，否则「点开才出现」的界面文案会永远停在英文
        const portalChanged = isPortalContentMutation(mutations);
        // 导航 tab 的文本回写常被大批量重渲染记录挤出阈值检查窗口，单独放行
        const globalNavChanged = isGlobalNavContentMutation(mutations);
        if (
          portalNewlyBound ||
          globalNavNewlyBound ||
          portalChanged ||
          globalNavChanged ||
          domObserver.shouldTriggerTranslation(mutations, pageMode)
        ) {
          if (translationTriggerCallback) {
            translationTriggerCallback();
          }
        }
      } catch (error) {
        console.error('[GitHub 中文翻译] 处理DOM变化时出错:', error);
      }
    };

    resetMutationBacklog();
    const debouncedHandle = debounce(handleMutations, CONFIG.debounceDelay || 300);

    domObserver.observer = new MutationObserver((mutations) => {
      // 记录跨回调累计：debounce 只保留最后一次调用的参数，批次会被丢掉
      pushMutations(mutations);
      debouncedHandle();
    });

    if (rootNode) {
      try {
        domObserver.observer.observe(rootNode, observerConfig);
        ensurePortalRootObserved(domObserver.observer, rootNode, observerConfig);
        ensureGlobalNavObserved(domObserver.observer, observerConfig);
        schedulePortalRootBinding(domObserver.observer, rootNode, observerConfig, 0);
        if (CONFIG.debugMode) {
          console.log(
            '[GitHub 中文翻译] DOM观察器已启动，观察范围:',
            rootNode.tagName + (rootNode.id ? '#' + rootNode.id : ''),
          );
        }
      } catch (error) {
        if (CONFIG.debugMode) {
          console.error('[GitHub 中文翻译] 启动DOM观察者失败:', error);
        }
        setupFallbackMonitoring();
      }
    } else {
      console.error('[GitHub 中文翻译] 无法找到合适的观察节点，回退到body');
      const domLoadedHandler = () => {
        try {
          setupDomObserver(domObserver, translationTriggerCallback);
        } catch (error) {
          if (CONFIG.debugMode) {
            console.error('[GitHub 中文翻译] DOMContentLoaded后启动观察者失败:', error);
          }
        }
      };
      document.addEventListener('DOMContentLoaded', domLoadedHandler);
      pageMonitorState.addEventListener({
        target: document,
        type: 'DOMContentLoaded',
        handler: domLoadedHandler,
      });
    }
  } catch (error) {
    console.error('[GitHub 中文翻译] 设置DOM观察器失败:', error);
    setupFallbackMonitoring();
  }
}

export function setupFallbackMonitoring() {
  if (CONFIG.debugMode) {
    console.log('[GitHub 中文翻译] 使用降级监控方案');
  }
}
