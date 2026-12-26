/**
 * 配置面板表单读写
 * @file src/userscript/ui/configUI/settingsForm.js
 * @description 从配置面板 DOM 读取开关值，并写入 CONFIG 实际消费的配置路径。
 */
import { CONFIG } from '../../config/index.js';

/**
 * 读取配置面板上的开关值
 * @returns {{debugMode: boolean, enablePartialMatch: boolean, enableContentTranslation: boolean, autoUpdate: boolean, enableTranslationCache: boolean}} 扁平设置对象
 */
export function readSettingsFromPanel() {
  return {
    debugMode: document.getElementById('github-i18n-debug-mode')?.checked || false,
    enablePartialMatch:
      document.getElementById('github-i18n-enable-partial-match')?.checked || false,
    enableContentTranslation:
      document.getElementById('github-i18n-content-translation')?.checked || false,
    autoUpdate: document.getElementById('github-i18n-auto-update')?.checked || false,
    enableTranslationCache:
      document.getElementById('github-i18n-translation-cache')?.checked || false,
  };
}

/**
 * 把面板设置写入 CONFIG 的实际消费路径
 * @param {object} settings - 面板设置对象
 */
export function applySettingsToConfig(settings) {
  CONFIG.debugMode = settings.debugMode;
  CONFIG.performance.enablePartialMatch = settings.enablePartialMatch;
  CONFIG.performance.enableContentTranslation = settings.enableContentTranslation;
  CONFIG.performance.enableTranslationCache = settings.enableTranslationCache;
  CONFIG.updateCheck.enabled = settings.autoUpdate;
}
