/**
 * 配置面板焦点管理（Esc 关闭、Tab 焦点循环、关闭后焦点还原）
 * @file src/userscript/ui/configUI/panelFocus.js
 * @description 为 aria-modal 弹层提供键盘无障碍：激活时记录并转移焦点，
 *   在 document 上拦截 Esc 与 Tab；停用时解绑监听并把焦点还给触发元素。
 *   模块级共享激活令牌保证同一时刻只有一个管理器绑定 document 级监听。
 */

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/** 模块级共享激活令牌：{ token, panel, deactivate } */
let activeActivation = null;

/**
 * 判断控件是否可见且可交互
 * @param {HTMLElement} el - 候选元素
 * @returns {boolean} 是否应纳入 Tab 循环
 */
function isVisibleAndEnabled(el) {
  if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') return false;
  if (el.getAttribute('aria-disabled') === 'true') return false;
  if (typeof el.closest === 'function' && el.closest('fieldset[disabled]')) return false;
  if (typeof getComputedStyle !== 'function') return true;
  const style = getComputedStyle(el);
  return (
    style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse'
  );
}

/**
 * 获取弹层内可聚焦控件（按 DOM 顺序）
 * @param {HTMLElement} panel - 面板根节点
 * @returns {HTMLElement[]} 可聚焦元素列表
 */
function getFocusable(panel) {
  return Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR)).filter(isVisibleAndEnabled);
}

/**
 * 创建焦点管理器
 * @param {() => HTMLElement|null} getPanel - 获取面板根节点
 * @param {() => void} onEscape - Esc 关闭回调
 * @returns {{activate: () => boolean, deactivate: () => void}} 焦点管理接口
 */
export function createPanelFocusManager(getPanel, onEscape) {
  const token = Symbol('panelFocus');
  let previousFocus = null;
  let active = false;

  function handleKeyDown(event) {
    if (event.defaultPrevented) return;
    const panel = getPanel();
    if (!panel) return;
    const current = document.activeElement;
    // 仅当焦点位于本面板内时接管键盘事件，避免抢占背景弹层或外部控件
    if (!panel.contains(current)) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      onEscape();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = getFocusable(panel);
    if (focusable.length === 0) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    // Tab 在首尾控件间循环
    if (event.shiftKey && current === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && current === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function deactivate() {
    if (!active) return;
    active = false;
    if (activeActivation?.token === token) activeActivation = null;
    document.removeEventListener('keydown', handleKeyDown);
    const target = previousFocus;
    previousFocus = null;
    if (target && typeof target.focus === 'function' && document.contains(target)) {
      target.focus();
    }
  }

  return {
    activate() {
      const panel = getPanel();
      if (!panel || active) return active;
      // 共享激活令牌：已有其他面板激活且仍挂载时不抢占焦点；已脱离文档则回收
      if (activeActivation && activeActivation.token !== token) {
        if (activeActivation.panel?.isConnected !== false) return false;
        activeActivation.deactivate();
      }
      active = true;
      activeActivation = { token, panel, deactivate };
      previousFocus = document.activeElement;
      document.addEventListener('keydown', handleKeyDown);
      // 优先聚焦可见的关闭按钮，保证键盘用户有明确起点
      const focusable = getFocusable(panel);
      const closeBtn = focusable.find((el) => el.classList?.contains('github-i18n-config-close'));
      (closeBtn || focusable[0] || panel).focus();
      return true;
    },
    deactivate,
  };
}
