/**
 * 配置界面启动引导模块
 * @file src/userscript/ui/configUI/bootstrap.js
 * @description 负责悬浮工具（入口球 + 中英文切换胶囊）注入、用户脚本菜单注册与清理
 */

import { makeDraggable, restoreDragPosition } from './dragController.js';
import { getFloatingToolStyles } from '../styles/configUI/floating.js';

/** 悬浮工具条容器 ID（语义化，便于脚本选取与测试定位） */
export const FLOATING_TOOLBAR_ID = 'github-i18n-floating-toolbar';
/** 悬浮入口球元素 ID */
export const FLOATING_BUTTON_ID = 'github-i18n-floating-button';
/** 中英文切换胶囊元素 ID */
export const LANGUAGE_TOGGLE_ID = 'github-i18n-language-toggle';

const FLOATING_TOOL_STYLE_ID = 'github-i18n-floating-tool-style';

/** 语言切换胶囊的无障碍/提示文案 */
const LANGUAGE_LABELS = {
  zh: '当前显示中文译文，点击切换为英文原文',
  en: '当前显示英文原文，点击切换为中文译文',
};

export const configBootstrap = {
  /**
   * 注入悬浮工具所需样式（幂等）
   */
  injectStyles() {
    if (document.getElementById(FLOATING_TOOL_STYLE_ID)) {
      return;
    }
    const style = document.createElement('style');
    style.id = FLOATING_TOOL_STYLE_ID;
    style.textContent = getFloatingToolStyles();
    document.head.appendChild(style);
  },

  /**
   * 创建页面右下角悬浮工具条（上方语言切换胶囊 + 下方入口球）
   * @param {Function} onOpenPanel - 点击入口球回调
   * @returns {{toolbar: HTMLElement, button: HTMLButtonElement, languageToggle: HTMLButtonElement}} 元素集合
   */
  createFloatingTool(onOpenPanel) {
    this.injectStyles();

    let toolbar = document.getElementById(FLOATING_TOOLBAR_ID);
    if (!toolbar) {
      toolbar = this.buildFloatingTool();
      document.body.appendChild(toolbar);

      // 先恢复上次拖动后的位置，再绑定拖动；点击回调要能区分「拖动结束」与「真点击」
      restoreDragPosition(toolbar);
      const button = toolbar.querySelector(`#${FLOATING_BUTTON_ID}`);
      const isDragClick = makeDraggable(toolbar, button);
      button.addEventListener('click', (event) => {
        if (isDragClick()) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        onOpenPanel?.(event);
      });
    }

    return {
      toolbar,
      button: toolbar.querySelector(`#${FLOATING_BUTTON_ID}`),
      languageToggle: toolbar.querySelector(`#${LANGUAGE_TOGGLE_ID}`),
    };
  },

  /**
   * 构建悬浮工具条 DOM（未挂载）
   * @returns {HTMLElement} 工具条元素
   */
  buildFloatingTool() {
    const toolbar = document.createElement('div');
    toolbar.id = FLOATING_TOOLBAR_ID;

    const languageToggle = document.createElement('button');
    languageToggle.id = LANGUAGE_TOGGLE_ID;
    languageToggle.type = 'button';
    const options = [
      ['zh', '中'],
      ['en', 'EN'],
    ];
    options.forEach(([lang, text]) => {
      const option = document.createElement('span');
      option.className = 'github-i18n-language-option';
      option.dataset.lang = lang;
      option.setAttribute('aria-hidden', 'true');
      option.textContent = text;
      languageToggle.appendChild(option);
    });
    this.updateLanguageToggle(languageToggle, 'zh');

    const button = document.createElement('button');
    button.id = FLOATING_BUTTON_ID;
    button.type = 'button';
    button.title = '打开 GitHub 中文翻译设置';
    button.setAttribute('aria-label', '打开 GitHub 中文翻译设置');
    button.textContent = '中';

    toolbar.appendChild(languageToggle);
    toolbar.appendChild(button);

    return toolbar;
  },

  /**
   * 更新语言切换胶囊的当前模式显示与无障碍文案
   * @param {HTMLButtonElement|null} toggle - 胶囊按钮
   * @param {'zh'|'en'} mode - 当前语言模式
   */
  updateLanguageToggle(toggle, mode) {
    if (!toggle) return;
    const normalized = mode === 'en' ? 'en' : 'zh';
    const label = LANGUAGE_LABELS[normalized];
    toggle.dataset.mode = normalized;
    toggle.title = label;
    toggle.setAttribute('aria-label', label);
  },

  /**
   * 移除悬浮工具条
   */
  removeFloatingButton() {
    const toolbar = document.getElementById(FLOATING_TOOLBAR_ID);
    if (toolbar && toolbar.parentNode) {
      toolbar.parentNode.removeChild(toolbar);
    }
  },

  /**
   * 注册用户脚本管理器菜单命令（管理器不支持时静默跳过）
   * @param {{open: Function, translate: Function, toggleLanguage: Function}} handlers - 菜单回调
   */
  registerMenuCommands(handlers) {
    if (typeof GM_registerMenuCommand !== 'function') {
      return;
    }

    try {
      GM_registerMenuCommand('打开配置面板', handlers.open);
      GM_registerMenuCommand('立即翻译页面', handlers.translate);
      GM_registerMenuCommand('切换中文 / English', handlers.toggleLanguage);
    } catch (_error) {
      // 菜单注册失败不影响主流程
    }
  },
};
