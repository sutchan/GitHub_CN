/**
 * 悬浮工具（悬浮球 + 语言切换胶囊）样式
 * @file src/userscript/ui/styles/configUI/floating.js
 */

/**
 * 获取悬浮工具样式
 * @returns {string} CSS 文本
 */
export function getFloatingToolStyles() {
  return `
    /* ========== 悬浮工具条 ========== */
    #github-i18n-floating-toolbar {
      position: fixed;
      right: 20px;
      bottom: 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      z-index: 2147483646;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB",
        "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial, sans-serif;
    }

    /* ========== 语言切换胶囊 ========== */
    #github-i18n-language-toggle {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 4px;
      min-width: 64px;
      height: 34px;
      box-sizing: border-box;
      border-radius: 999px;
      border: 1px solid #30363d;
      background: #0d1117;
      color: #8b949e;
      font-size: 12px;
      font-weight: 600;
      line-height: 1;
      font-family: inherit;
      cursor: pointer;
      touch-action: manipulation;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
      transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
    }
    #github-i18n-language-toggle:hover {
      border-color: #484f58;
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
    }
    #github-i18n-language-toggle:focus-visible {
      outline: 2px solid #3fb950;
      outline-offset: 2px;
    }
    .github-i18n-language-option {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 26px;
      height: 24px;
      padding: 0 6px;
      border-radius: 999px;
      box-sizing: border-box;
      transition: background-color 0.15s ease, color 0.15s ease;
    }
    #github-i18n-language-toggle[data-mode="zh"] .github-i18n-language-option[data-lang="zh"],
    #github-i18n-language-toggle[data-mode="en"] .github-i18n-language-option[data-lang="en"] {
      background: #238636;
      color: #ffffff;
    }

    /* ========== 悬浮入口按钮 ========== */
    #github-i18n-floating-button {
      width: 52px;
      height: 52px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      border: 2px solid #2ea44f;
      background: #0d1117;
      color: #2ea44f;
      font-size: 20px;
      font-weight: 600;
      line-height: 1;
      font-family: inherit;
      cursor: grab;
      touch-action: none;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
      transition: transform 0.15s ease, background-color 0.15s ease, color 0.15s ease;
    }
    #github-i18n-floating-button:hover {
      transform: scale(1.08);
      background: #2ea44f;
      color: #ffffff;
    }
    #github-i18n-floating-button:focus-visible {
      outline: 2px solid #3fb950;
      outline-offset: 2px;
    }
    #github-i18n-floating-toolbar.github-i18n-dragging #github-i18n-floating-button {
      cursor: grabbing;
      transform: none;
      transition: none;
    }
  `;
}
