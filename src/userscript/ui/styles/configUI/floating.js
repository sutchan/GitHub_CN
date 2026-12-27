/**
 * 合并悬浮胶囊（语言切换 + 设置入口）样式
 * @file src/userscript/ui/styles/configUI/floating.js
 */

/**
 * 获取悬浮胶囊样式
 * @returns {string} CSS 文本
 */
export function getFloatingToolStyles() {
  return `
    /* ========== 悬浮胶囊容器 ========== */
    #github-i18n-floating-toolbar {
      position: fixed;
      right: 20px;
      bottom: 20px;
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 4px;
      border-radius: 999px;
      border: 1px solid #30363d;
      background: #0d1117;
      z-index: 2147483646;
      cursor: grab;
      touch-action: none;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB",
        "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial, sans-serif;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    #github-i18n-floating-toolbar:hover {
      border-color: #484f58;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
    }
    #github-i18n-floating-toolbar.github-i18n-dragging {
      cursor: grabbing;
    }

    /* ========== 语言切换分段 ========== */
    #github-i18n-language-toggle {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 999px;
      background: transparent;
      color: #8b949e;
      font-size: 12px;
      font-weight: 600;
      line-height: 1;
      font-family: inherit;
      cursor: pointer;
      touch-action: manipulation;
    }
    #github-i18n-language-toggle:focus-visible {
      outline: 2px solid #3fb950;
      outline-offset: 2px;
    }
    .github-i18n-language-option {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 28px;
      height: 26px;
      padding: 0 7px;
      border-radius: 999px;
      box-sizing: border-box;
      transition: background-color 0.15s ease, color 0.15s ease;
    }
    #github-i18n-language-toggle[data-mode="zh"] .github-i18n-language-option[data-lang="zh"],
    #github-i18n-language-toggle[data-mode="en"] .github-i18n-language-option[data-lang="en"] {
      background: #238636;
      color: #ffffff;
    }

    /* ========== 分组分隔线 ========== */
    .github-i18n-floating-divider {
      width: 1px;
      height: 16px;
      margin: 0 4px;
      background: #30363d;
      pointer-events: none;
    }

    /* ========== 设置入口按钮 ========== */
    #github-i18n-floating-button {
      width: 26px;
      height: 26px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: #8b949e;
      cursor: pointer;
      touch-action: manipulation;
      transition: background-color 0.15s ease, color 0.15s ease;
    }
    #github-i18n-floating-button svg {
      width: 15px;
      height: 15px;
      display: block;
      pointer-events: none;
    }
    #github-i18n-floating-button:hover {
      background: #238636;
      color: #ffffff;
    }
    #github-i18n-floating-button:focus-visible {
      outline: 2px solid #3fb950;
      outline-offset: 2px;
    }
    #github-i18n-floating-toolbar.github-i18n-dragging #github-i18n-floating-button:hover {
      background: transparent;
      color: #8b949e;
    }
  `;
}
