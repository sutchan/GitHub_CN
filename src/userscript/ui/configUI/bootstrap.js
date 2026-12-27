/**
 * 配置界面启动引导模块
 * @file src/userscript/ui/configUI/bootstrap.js
 * @description 负责合并悬浮胶囊（中英文切换 + 设置入口）注入、用户脚本菜单注册与清理
 */

import { makeDraggable, restoreDragPosition } from './dragController.js';
import { getFloatingToolStyles } from '../styles/configUI/floating.js';

/** 悬浮工具条容器 ID（语义化，便于脚本选取与测试定位） */
export const FLOATING_TOOLBAR_ID = 'github-i18n-floating-toolbar';
/** 悬浮胶囊内设置入口按钮 ID */
export const FLOATING_BUTTON_ID = 'github-i18n-floating-button';
/** 中英文切换分段按钮 ID */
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
   * 创建页面右下角合并悬浮胶囊（左侧语言切换 + 右侧设置入口）
   * @param {Function} onOpenPanel - 点击设置入口回调
   * @returns {{toolbar: HTMLElement, button: HTMLButtonElement, languageToggle: HTMLButtonElement}} 元素集合
   */
  createFloatingTool(onOpenPanel) {
    this.injectStyles();

    let toolbar = document.getElementById(FLOATING_TOOLBAR_ID);
    if (!toolbar) {
      toolbar = this.buildFloatingTool();
      document.body.appendChild(toolbar);

      // 先恢复上次拖动后的位置，再绑定拖动；整颗胶囊为拖动柄，点击回调区分「拖动结束」与「真点击」
      restoreDragPosition(toolbar);
      const button = toolbar.querySelector(`#${FLOATING_BUTTON_ID}`);
      const isDragClick = makeDraggable(toolbar, toolbar);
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
   * 构建合并悬浮胶囊 DOM（未挂载）
   * @returns {HTMLElement} 胶囊元素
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

    // 细分隔线：区分「切换语言」与「打开设置」两组操作
    const divider = document.createElement('span');
    divider.className = 'github-i18n-floating-divider';
    divider.setAttribute('aria-hidden', 'true');

    const button = document.createElement('button');
    button.id = FLOATING_BUTTON_ID;
    button.type = 'button';
    button.title = '打开 GitHub 中文翻译设置';
    button.setAttribute('aria-label', '打开 GitHub 中文翻译设置');
    button.appendChild(this.createGearIcon());

    toolbar.appendChild(languageToggle);
    toolbar.appendChild(divider);
    toolbar.appendChild(button);

    return toolbar;
  },

  /**
   * 创建设置入口的齿轮图标（内联 SVG，避免依赖字体）
   * @returns {SVGElement} 图标元素
   */
  createGearIcon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', '12');
    circle.setAttribute('cy', '12');
    circle.setAttribute('r', '3');
    svg.appendChild(circle);

    const path = document.createElementNS(ns, 'path');
    path.setAttribute(
      'd',
      'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z',
    );
    svg.appendChild(path);

    return svg;
  },

  /**
   * 更新语言切换分段的当前模式显示与无障碍文案
   * @param {HTMLButtonElement|null} toggle - 分段按钮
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
