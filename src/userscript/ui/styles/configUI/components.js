/**
 * 配置界面内容区与设置项样式
 * @file src/userscript/ui/styles/configUI/components.js
 */

export const componentStyles = `
    /* ========== 面板内容区 ========== */
    .github-i18n-config-content {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 16px 18px 18px;
      overflow-y: auto;
      overscroll-behavior: contain;
      scrollbar-width: thin;
      scrollbar-color: var(--ghi-border-strong) transparent;
    }

    .github-i18n-config-content::-webkit-scrollbar {
      width: 8px;
    }

    .github-i18n-config-content::-webkit-scrollbar-track {
      background: transparent;
    }

    .github-i18n-config-content::-webkit-scrollbar-thumb {
      background-color: var(--ghi-border-strong);
      border: 2px solid var(--ghi-bg);
      border-radius: 999px;
    }

    .github-i18n-config-content::-webkit-scrollbar-thumb:hover {
      background-color: #484f58;
    }

    /* ========== 配置分组 ========== */
    .github-i18n-config-section {
      flex-shrink: 0;
      padding: 12px 14px;
      background-color: var(--ghi-surface);
      border: 1px solid var(--ghi-border);
      border-radius: 10px;
    }

    .github-i18n-config-section h4 {
      margin: 0 0 10px 0;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.4;
      color: var(--ghi-text);
      display: flex;
      align-items: center;
      gap: 6px;
    }

    /* ========== 页面语言分段 ========== */
    .github-i18n-language-options {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 4px;
      padding: 3px;
      background-color: var(--ghi-bg);
      border: 1px solid var(--ghi-border);
      border-radius: 8px;
    }

    .github-i18n-language-option-btn {
      height: 30px;
      padding: 0 12px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 500;
      line-height: 1;
      color: var(--ghi-muted);
      cursor: pointer;
      background: transparent;
      border: 1px solid transparent;
      border-radius: 6px;
      transition: background-color 0.12s ease, color 0.12s ease;
    }

    .github-i18n-language-option-btn:hover {
      color: var(--ghi-text);
      background-color: var(--ghi-hover);
    }

    .github-i18n-language-option-btn[aria-pressed="true"] {
      color: #ffffff;
      background-color: var(--ghi-green-solid);
      border-color: rgba(240, 246, 252, 0.1);
    }

    .github-i18n-language-option-btn:focus-visible {
      outline: 2px solid var(--ghi-focus);
      outline-offset: 2px;
    }

    /* ========== 翻译设置网格 ========== */
    .github-i18n-settings-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 4px 8px;
      margin: 0 -6px;
    }

    .github-i18n-settings-grid .github-i18n-config-item {
      min-height: 34px;
      padding: 6px 8px;
      border-radius: 6px;
      transition: background-color 0.12s ease;
    }

    .github-i18n-settings-grid .github-i18n-config-item:hover {
      background-color: var(--ghi-bg);
    }

    .github-i18n-config-item-wide {
      grid-column: 1 / -1;
    }

    /* ========== 配置项行 ========== */
    .github-i18n-config-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 6px 0;
    }

    .github-i18n-config-label {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      min-width: 0;
      font-size: 13px;
      line-height: 1.4;
      color: var(--ghi-text);
    }

    label.github-i18n-config-label {
      cursor: pointer;
    }

    .github-i18n-config-label input[type="checkbox"] {
      flex: 0 0 auto;
      width: 15px;
      height: 15px;
      margin: 0;
      cursor: pointer;
      accent-color: var(--ghi-green-solid);
    }

    .github-i18n-config-label input[type="checkbox"]:focus-visible {
      outline: 2px solid var(--ghi-focus);
      outline-offset: 2px;
    }

    /* ========== 配置项提示文字 ========== */
    .github-i18n-config-hint {
      margin-top: 2px;
      font-size: 12px;
      color: var(--ghi-muted);
    }

    /* ========== 窄屏适配 ========== */
    @media (max-width: 520px) {
      .github-i18n-config-content {
        padding: 12px 14px 14px;
      }

      .github-i18n-settings-grid {
        grid-template-columns: 1fr;
      }

      .github-i18n-config-item-wide {
        grid-column: auto;
      }
    }
`;
