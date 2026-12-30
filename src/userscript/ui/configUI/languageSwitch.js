/**
 * 页面语言切换控制器
 * @file src/userscript/ui/configUI/languageSwitch.js
 * @description 串联悬浮工具胶囊与配置面板「页面语言」分段按钮的显示与点击：
 *   读取持久化模式、刷新按钮状态，并把切换请求交给装配根注入的动作（不直连翻译核心）。
 */
import { ErrorHandler } from '../../core/errorHandler/index.js';
import { getLanguageMode, normalizeLanguageMode } from '../../core/languageMode.js';
import { configBootstrap } from './bootstrap.js';

export const languageSwitch = {
  /** 当前语言模式（与核心 languageMode 同步） */
  mode: getLanguageMode(),
  toggle: null,
  panel: null,
  action: null,

  /**
   * 注入语言切换动作（由装配根调用）
   * @param {(mode: 'zh'|'en') => Promise<string>} fn - 切换动作
   */
  setAction(fn) {
    this.action = typeof fn === 'function' ? fn : null;
  },

  /**
   * 绑定悬浮工具胶囊按钮
   * @param {HTMLButtonElement|null} toggle - 胶囊按钮
   */
  attachToolbarToggle(toggle) {
    if (this.toggle) {
      this.toggle.removeEventListener('click', this.handleToggleClick);
    }
    this.toggle = toggle || null;
    this.toggle?.addEventListener('click', this.handleToggleClick);
    this.refresh();
  },

  /**
   * 绑定配置面板语言分段按钮（事件委托）
   * @param {HTMLElement|null} container - 配置面板容器
   */
  attachPanel(container) {
    if (this.panel) {
      this.panel.removeEventListener('click', this.handlePanelClick);
    }
    this.panel = container || null;
    this.panel?.addEventListener('click', this.handlePanelClick);
    this.refresh();
  },

  /** 解除面板绑定 */
  detachPanel() {
    if (this.panel) {
      this.panel.removeEventListener('click', this.handlePanelClick);
    }
    this.panel = null;
  },

  /** 胶囊点击：在中文译文与英文原文间切换 */
  handleToggleClick() {
    const next = languageSwitch.mode === 'en' ? 'zh' : 'en';
    languageSwitch.switchTo(next);
  },

  /**
   * 面板分段点击（事件委托）
   * @param {MouseEvent} event - 点击事件
   */
  handlePanelClick(event) {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    const option = target.closest('.github-i18n-language-option-btn');
    const lang = option?.dataset?.lang;
    if (!lang) return;
    languageSwitch.switchTo(lang);
  },

  /**
   * 切换并应用语言模式：先等核心动作成功再提交 UI 状态，失败回滚并可见记录
   * @param {'zh'|'en'} mode - 目标模式
   * @returns {Promise<'zh'|'en'>} 应用后的模式（失败时返回回滚后的原模式）
   */
  async switchTo(mode) {
    const next = normalizeLanguageMode(mode);
    const previous = this.mode;
    if (this.action) {
      try {
        await this.action(next);
      } catch (error) {
        this.mode = previous;
        this.refresh();
        ErrorHandler.handleError('切换页面语言', error, ErrorHandler.ERROR_TYPES.OTHER);
        return previous;
      }
    }
    this.mode = next;
    this.refresh();
    return next;
  },

  /** 刷新胶囊与面板按钮的视觉/无障碍状态 */
  refresh() {
    configBootstrap.updateLanguageToggle(this.toggle, this.mode);
    if (!this.panel) return;
    for (const btn of this.panel.querySelectorAll('.github-i18n-language-option-btn')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === this.mode));
    }
  },
};
