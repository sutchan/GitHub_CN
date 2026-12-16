/**
 * Primer Portal 观察根
 * @file src/userscript/page-monitor/domObserver/portalRoot.js
 * @description GitHub 的弹窗、下拉菜单与命令面板都经 portal 挂到 `#__primerPortalRoot__`，
 *   不在 `main` 等常规根节点内：只观察主根节点会漏掉这些「点开才出现」的界面文案。
 *   该容器由 React 稍后创建，因此支持在后续回调中补绑，并在启动阶段有限次重试。
 */
import { CONFIG } from '../../config/index.js';

/** 已绑定的 Primer Portal 根节点（断开观察后需重绑） */
let observedPortalRoot = null;

/** Portal 根延迟绑定定时器 */
let portalBindTimer = null;

/** Portal 根补绑的尝试次数与间隔 */
const PORTAL_BIND_MAX_ATTEMPTS = 6;
const PORTAL_BIND_INTERVAL_MS = 1000;

/** 重置绑定状态并清理定时器（观察器重建时调用） */
export function resetPortalRootObserved() {
  observedPortalRoot = null;
  if (portalBindTimer) {
    clearTimeout(portalBindTimer);
    portalBindTimer = null;
  }
}

/**
 * 确认 Portal 根节点已被观察（幂等）
 * @param {MutationObserver} observer 复用主观察器实例
 * @param {Node} rootNode 已经观察的主根节点
 * @param {MutationObserverInit} observerConfig 主观察器配置
 * @returns {boolean} 本次是否新绑定了 Portal 根
 */
export function ensurePortalRootObserved(observer, rootNode, observerConfig) {
  if (observedPortalRoot && observedPortalRoot.isConnected) return false;
  const portalRoot = document.getElementById('__primerPortalRoot__');
  if (!portalRoot || portalRoot === rootNode) return false;
  try {
    // portal 容器的变化不落在主根节点里，恒需 childList + subtree
    observer.observe(portalRoot, { ...observerConfig, childList: true, subtree: true });
    observedPortalRoot = portalRoot;
    return true;
  } catch (error) {
    if (CONFIG.debugMode) {
      console.warn('[GitHub 中文翻译] 观察 Portal 根节点失败:', error);
    }
    return false;
  }
}

/**
 * 定时补绑 Portal 根：页面加载完再点开菜单时主根节点已静止，
 * 单靠 mutation 回调里的补绑不会再被触发，因此在启动阶段有限次重试。
 * @param {MutationObserver} observer 主观察器实例
 * @param {Node} rootNode 已观察的主根节点
 * @param {MutationObserverInit} observerConfig 主观察器配置
 * @param {number} attempt 当前尝试序号
 * @returns {void}
 */
export function schedulePortalRootBinding(observer, rootNode, observerConfig, attempt) {
  if (attempt >= PORTAL_BIND_MAX_ATTEMPTS) return;
  if (observedPortalRoot && observedPortalRoot.isConnected) return;
  portalBindTimer = setTimeout(() => {
    if (ensurePortalRootObserved(observer, rootNode, observerConfig)) return;
    schedulePortalRootBinding(observer, rootNode, observerConfig, attempt + 1);
  }, PORTAL_BIND_INTERVAL_MS);
}

/**
 * Portal 容器内是否新增了带文本的节点（弹窗、下拉菜单、命令面板）
 * @param {MutationRecord[]} mutations 观察器产生的变更记录
 * @returns {boolean} 是否需要在 Portal 内触发一次翻译
 */
export function isPortalContentMutation(mutations) {
  if (!observedPortalRoot) return false;
  return mutations.some((mutation) => {
    if (mutation.type !== 'childList') return false;
    const target = mutation.target;
    const inPortal =
      target === observedPortalRoot ||
      (target && target.isConnected && observedPortalRoot.contains(target));
    if (!inPortal) return false;
    return Array.from(mutation.addedNodes).some(
      (node) => node.nodeType === Node.ELEMENT_NODE && (node.textContent || '').trim().length > 0,
    );
  });
}
