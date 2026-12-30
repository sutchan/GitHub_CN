/**
 * GitHub 中文翻译配置界面模块
 * @file src\userscript\ui\configUI\index.js
 */

import { CONFIG } from '../../config/index.js';
import { addConfigUIStyles } from '../styles/configUI/index.js';
import { updatePerformanceStats } from '../components/perfPanel.js';
import { configStore } from './store.js';
import { configRenderer } from './renderer.js';
import { configBootstrap } from './bootstrap.js';
import { languageSwitch } from './languageSwitch.js';
import { createPanelFocusManager } from './panelFocus.js';
import {
  DEFAULT_SETTINGS,
  readSettingsFromPanel,
  writeSettingsToPanel,
  applySettingsToConfig,
} from './settingsForm.js';

class ConfigUI {
  constructor() {
    this.config = CONFIG;
    this.userConfig = {};
    this.isOpen = false;
    this.container = null;
    this.settings = configStore.loadUserSettings();
    /** 启动时的已存配置必须进入 merge，否则面板里改过的开关重启即失效 */
    this.userConfig = this.settings;
    this.eventListeners = [];
    /** @type {null | (() => Promise<void>)} 翻译动作，由装配根注入，避免 UI 直连核心门面 */
    this.translateAction = null;
    this.panelFocus = createPanelFocusManager(
      () => this.container?.querySelector('#github-i18n-config-panel'),
      () => this.hide(),
    );
  }

  /** 注入翻译动作（由 main/lifecycle 装配时调用） */
  setTranslateAction(fn) {
    this.translateAction = typeof fn === 'function' ? fn : null;
  }

  /** 注入语言切换动作（由 main/lifecycle 装配时调用） */
  setLanguageAction(fn) {
    this.languageAction = typeof fn === 'function' ? fn : null;
    languageSwitch.setAction(this.languageAction);
  }

  /** 初始化配置界面：合并用户配置、注册脚本菜单、创建悬浮工具条 */
  init() {
    this.mergeUserConfig();

    configBootstrap.registerMenuCommands({
      open: () => this.show(),
      translate: () => this.translateAction?.(),
      toggleLanguage: () => languageSwitch.switchTo(languageSwitch.mode === 'en' ? 'zh' : 'en'),
    });

    const { languageToggle } = configBootstrap.createFloatingTool(() => this.toggle());
    languageSwitch.attachToolbarToggle(languageToggle);
  }

  cleanup() {
    this.hide();
    this.cleanupEventListeners();
    configBootstrap.removeFloatingButton();
    this.container = null;
  }

  saveUserSettings(settings) {
    // store 返回落盘用的嵌套结构，直接作为下次 merge 的来源
    this.userConfig = configStore.saveUserSettings(settings);
    this.mergeUserConfig();
  }

  mergeUserConfig() {
    configStore.mergeUserConfig(CONFIG, this.userConfig);
  }

  createUI() {
    if (this.container) return;

    this.container = document.createElement('div');
    this.container.className = 'github-i18n-config-container';

    const configPanel = document.createElement('div');
    configPanel.id = 'github-i18n-config-panel';
    configPanel.className = 'github-i18n-config-panel';
    configPanel.tabIndex = -1;
    configPanel.setAttribute('role', 'dialog');
    configPanel.setAttribute('aria-modal', 'true');
    configPanel.setAttribute('aria-labelledby', 'github-i18n-config-title');

    configPanel.appendChild(configRenderer.createHeader());
    configPanel.appendChild(configRenderer.createContent(this.config));
    configPanel.appendChild(configRenderer.createFooter());

    this.container.appendChild(configPanel);

    addConfigUIStyles();
    this.addEventListeners();
  }

  show() {
    if (this.isOpen) return;
    if (!this.container) {
      this.createUI();
    }

    document.body.appendChild(this.container);
    languageSwitch.attachPanel(this.container);
    // 共享激活令牌拒绝时撤销挂载，避免无焦点管理的 aria-modal 面板出现
    if (!this.panelFocus.activate()) {
      this.container.parentNode?.removeChild(this.container);
      languageSwitch.detachPanel();
      return;
    }
    this.isOpen = true;
    setTimeout(updatePerformanceStats, 100);
  }

  hide() {
    if (!this.isOpen) return;
    this.panelFocus.deactivate();
    this.container?.parentNode?.removeChild(this.container);
    languageSwitch.detachPanel();
    this.isOpen = false;
  }

  toggle() {
    if (this.isOpen) {
      this.hide();
    } else {
      this.show();
    }
  }

  addEventListeners() {
    if (!this.container) return;

    const actions = [
      ['.github-i18n-config-close', () => this.hide()],
      ['.github-i18n-config-save', () => this.handleSave()],
      ['.github-i18n-config-reset', () => this.handleReset()],
      ['.github-i18n-config-cancel', () => this.hide()],
    ];
    for (const [selector, handler] of actions) {
      const element = this.container.querySelector(selector);
      element?.addEventListener('click', handler);
      this.eventListeners.push({ element, event: 'click', handler });
    }

    const handleContainerClick = (e) => {
      if (e.target === this.container) this.hide();
    };
    this.container.addEventListener('click', handleContainerClick);
    this.eventListeners.push({
      element: this.container,
      event: 'click',
      handler: handleContainerClick,
    });
  }

  cleanupEventListeners() {
    this.eventListeners.forEach(({ element, event, handler }) => {
      element?.removeEventListener(event, handler);
    });
    this.eventListeners = [];
  }

  handleSave() {
    const settings = readSettingsFromPanel();
    // 写入消费方实际读取的路径（此前写成 CONFIG 顶层键，4 个开关均为空操作）
    applySettingsToConfig(settings);

    this.saveUserSettings(settings);
    this.hide();
  }

  handleReset() {
    // 语义：设置与语言模式复位默认并触发重译；胶囊位置属界面布局偏好，保留不动
    configStore.resetUserSettings();
    this.userConfig = {};
    this.settings = {};
    applySettingsToConfig(DEFAULT_SETTINGS);
    writeSettingsToPanel(DEFAULT_SETTINGS);
    languageSwitch.switchTo('zh').catch(() => {});
    this.hide();
  }
}

/** 全局配置界面单例（供脚本生命周期与菜单调用） */
const configUI = new ConfigUI();

export { ConfigUI, configUI };
