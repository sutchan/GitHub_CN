/**
 * 配置界面基础布局样式（遮罩、面板外壳、头部、底部与全局响应式）
 * @file src/userscript/ui/styles/configUI/base.js
 */

export const baseStyles = `
    /* ========== 设计令牌（限定在配置遮罩内，避免污染宿主页面） ========== */
    .github-i18n-config-container {
      --ghi-bg: #0d1117;
      --ghi-surface: #161b22;
      --ghi-hover: #1c2128;
      --ghi-border: #21262d;
      --ghi-border-strong: #30363d;
      --ghi-text: #e6edf3;
      --ghi-muted: #8b949e;
      --ghi-faint: #6e7681;
      --ghi-green: #3fb950;
      --ghi-green-solid: #238636;
      --ghi-green-hover: #1f883d;
      --ghi-green-active: #196c2e;
      --ghi-focus: #58a6ff;
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      box-sizing: border-box;
      background-color: rgba(1, 4, 9, 0.72);
    }

    /* ========== 面板主体 ========== */
    .github-i18n-config-panel {
      display: flex;
      flex-direction: column;
      width: 600px;
      max-width: 100%;
      max-height: min(760px, calc(100vh - 32px));
      box-sizing: border-box;
      overflow: hidden;
      color: var(--ghi-text);
      color-scheme: dark;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC",
        "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", "Noto Sans",
        Helvetica, Arial, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      text-align: left;
      background-color: var(--ghi-bg);
      border: 1px solid var(--ghi-border-strong);
      border-radius: 12px;
      box-shadow: 0 16px 48px rgba(0, 0, 0, 0.55);
    }

    .github-i18n-config-panel *,
    .github-i18n-config-panel *::before,
    .github-i18n-config-panel *::after {
      box-sizing: border-box;
    }

    /* ========== 面板头部 ========== */
    .github-i18n-config-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
      padding: 14px 18px;
      background-color: var(--ghi-bg);
      border-bottom: 1px solid var(--ghi-border);
    }

    .github-i18n-config-header-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .github-i18n-config-header h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      line-height: 1.4;
      color: var(--ghi-text);
    }

    .github-i18n-config-version {
      padding: 1px 7px;
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
      font-size: 11px;
      font-weight: 500;
      line-height: 1.6;
      color: var(--ghi-muted);
      background-color: var(--ghi-surface);
      border: 1px solid var(--ghi-border-strong);
      border-radius: 999px;
      white-space: nowrap;
    }

    .github-i18n-config-close {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 30px;
      height: 30px;
      padding: 0;
      font-size: 18px;
      line-height: 1;
      color: var(--ghi-muted);
      cursor: pointer;
      background: transparent;
      border: none;
      border-radius: 6px;
      transition: background-color 0.12s ease, color 0.12s ease;
    }

    .github-i18n-config-close:hover {
      color: var(--ghi-text);
      background-color: var(--ghi-border);
    }

    .github-i18n-config-close:focus-visible {
      outline: 2px solid var(--ghi-focus);
      outline-offset: 2px;
    }

    /* ========== 面板底部 ========== */
    .github-i18n-config-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
      padding: 10px 18px;
      background-color: var(--ghi-bg);
      border-top: 1px solid var(--ghi-border);
    }

    .github-i18n-config-footer-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* ========== 窄屏适配 ========== */
    @media (max-width: 520px) {
      .github-i18n-config-container {
        padding: 10px;
      }

      .github-i18n-config-panel {
        max-height: calc(100vh - 20px);
      }

      .github-i18n-config-header,
      .github-i18n-config-footer {
        padding-right: 14px;
        padding-left: 14px;
      }
    }

    /* ========== 减弱动效偏好 ========== */
    @media (prefers-reduced-motion: reduce) {
      .github-i18n-config-panel *,
      .github-i18n-config-panel *::before,
      .github-i18n-config-panel *::after {
        transition: none !important;
        animation: none !important;
      }
    }
`;
