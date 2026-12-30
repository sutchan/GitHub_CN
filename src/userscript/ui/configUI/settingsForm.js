/**
 * 配置面板表单读写
 * @file src/userscript/ui/configUI/settingsForm.js
 * @description 从配置面板 DOM 读取开关值，并写入 CONFIG 实际消费的配置路径。
 */
import { CONFIG } from '../../config/index.js';

/** 面板复选框 id 映射（读写共用，避免漂移） */
const CHECKBOX_IDS = {
  debugMode: 'github-i18n-debug-mode',
  enablePartialMatch: 'github-i18n-enable-partial-match',
  enableContentTranslation: 'github-i18n-content-translation',
  autoUpdate: 'github-i18n-auto-update',
  enableTranslationCache: 'github-i18n-translation-cache',
};

/** 从 CONFIG 读取面板对应的扁平设置 */
function readSettingsFromConfig(config) {
  return {
    debugMode: config.debugMode,
    enablePartialMatch: config.performance.enablePartialMatch,
    enableContentTranslation: config.performance.enableContentTranslation,
    autoUpdate: config.updateCheck.enabled,
    enableTranslationCache: config.performance.enableTranslationCache,
  };
}

/** 模块加载时的默认配置快照（早于用户配置 merge），供「重置默认」恢复使用 */
export const DEFAULT_SETTINGS = Object.freeze(readSettingsFromConfig(CONFIG));

/**
 * 读取配置面板上的开关值
 * @returns {{debugMode: boolean, enablePartialMatch: boolean, enableContentTranslation: boolean, autoUpdate: boolean, enableTranslationCache: boolean}} 扁平设置对象
 */
export function readSettingsFromPanel() {
  return {
    debugMode: document.getElementById(CHECKBOX_IDS.debugMode)?.checked || false,
    enablePartialMatch: document.getElementById(CHECKBOX_IDS.enablePartialMatch)?.checked || false,
    enableContentTranslation:
      document.getElementById(CHECKBOX_IDS.enableContentTranslation)?.checked || false,
    autoUpdate: document.getElementById(CHECKBOX_IDS.autoUpdate)?.checked || false,
    enableTranslationCache:
      document.getElementById(CHECKBOX_IDS.enableTranslationCache)?.checked || false,
  };
}

/**
 * 把设置写回面板复选框 DOM（重置默认时同步显示）
 * @param {object} settings - 扁平设置对象
 */
export function writeSettingsToPanel(settings) {
  for (const [key, id] of Object.entries(CHECKBOX_IDS)) {
    const input = document.getElementById(id);
    if (input) input.checked = Boolean(settings[key]);
  }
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
