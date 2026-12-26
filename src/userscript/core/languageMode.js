/**
 * 页面显示语言模式（中文译文 / 英文原文）
 * @file src/userscript/core/languageMode.js
 * @description 全局单一状态：'zh'（翻译为中文，默认）或 'en'（显示英文原文）。
 *   用户选择持久化到 localStorage（键 github-i18n-language-mode），非法值回退 'zh'。
 *   翻译引擎各对账入口通过 isTranslationEnabled() 读取：切到 'en' 后不再产生新译文。
 */

/** 语言模式持久化键 */
export const LANGUAGE_MODE_STORAGE_KEY = 'github-i18n-language-mode';

/** 默认语言模式（中文译文） */
export const DEFAULT_LANGUAGE_MODE = 'zh';

/** 合法语言模式列表 */
export const LANGUAGE_MODES = Object.freeze(['zh', 'en']);

/** 内存缓存：null 表示尚未从存储读取 */
let currentMode = null;

/**
 * 把任意输入归一化为合法模式（仅 'en' 视为英文，其余一律 'zh'）
 * @param {*} mode - 输入值
 * @returns {'zh'|'en'} 合法模式
 */
export function normalizeLanguageMode(mode) {
  return mode === 'en' ? 'en' : DEFAULT_LANGUAGE_MODE;
}

/**
 * 从 localStorage 读取语言模式（读取失败或非法值回退默认中文）
 * @returns {'zh'|'en'} 存储的语言模式
 */
function readStoredLanguageMode() {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_LANGUAGE_MODE;
    return normalizeLanguageMode(localStorage.getItem(LANGUAGE_MODE_STORAGE_KEY));
  } catch (_error) {
    return DEFAULT_LANGUAGE_MODE;
  }
}

/**
 * 读取当前语言模式（首次调用时从存储加载）
 * @returns {'zh'|'en'} 当前语言模式
 */
export function getLanguageMode() {
  if (currentMode === null) {
    currentMode = readStoredLanguageMode();
  }
  return currentMode;
}

/**
 * 写入语言模式并持久化（存储不可用时仅在本次会话生效）
 * @param {*} mode - 目标模式
 * @returns {'zh'|'en'} 规范化后的模式
 */
export function setLanguageMode(mode) {
  currentMode = normalizeLanguageMode(mode);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LANGUAGE_MODE_STORAGE_KEY, currentMode);
    }
  } catch (_error) {
    // 隐私模式或配额不足：内存状态继续生效
  }
  return currentMode;
}

/**
 * 当前是否允许翻译（仅中文模式启用）
 * @returns {boolean} 是否启用翻译
 */
export function isTranslationEnabled() {
  return getLanguageMode() !== 'en';
}
