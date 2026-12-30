/**
 * 配置面板焦点管理（Esc 关闭、Tab 焦点循环、关闭后焦点还原）
 * @file src/userscript/ui/configUI/panelFocus.js
 * @description 为 aria-modal 弹层提供键盘无障碍：激活时记录并转移焦点，
 *   在 document 上拦截 Esc 与 Tab；停用时解绑监听并把焦点还给触发元素。
 */

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * 获取弹层内可聚焦控件（按 DOM 顺序）
 * @param {HTMLElement} panel - 面板根节点
 * @returns {HTMLElement[]} 可聚焦元素列表
 */
function getFocusable(panel) {
  return Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('hidden') && el.getAttribute('aria-hidden') !== 'true',
  );
}

/**
 * 创建焦点管理器
 * @param {() => HTMLElement|null} getPanel - 获取面板根节点
 * @param {() => void} onEscape - Esc 关闭回调
 * @returns {{activate: () => void, deactivate: () => void}} 焦点管理接口
 */
export function createPanelFocusManager(getPanel, onEscape) {
  let previousFocus = null;
  let active = false;

  function handleKeyDown(event) {
    const panel = getPanel();
    if (!panel) return;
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
    const current = document.activeElement;
    // Tab 在首尾控件间循环；焦点意外落到面板外时拉回第一个控件
    if (event.shiftKey && (current === first || !panel.contains(current))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (current === last || !panel.contains(current))) {
      event.preventDefault();
      first.focus();
    }
  }

  return {
    activate() {
      const panel = getPanel();
      if (!panel || active) return;
      active = true;
      previousFocus = document.activeElement;
      document.addEventListener('keydown', handleKeyDown);
      // 优先聚焦关闭按钮，保证键盘用户有明确起点
      const closeBtn = panel.querySelector('.github-i18n-config-close');
      (closeBtn || getFocusable(panel)[0] || panel).focus();
    },
    deactivate() {
      if (!active) return;
      active = false;
      document.removeEventListener('keydown', handleKeyDown);
      const target = previousFocus;
      previousFocus = null;
      if (target && typeof target.focus === 'function' && document.contains(target)) {
        target.focus();
      }
    },
  };
}
