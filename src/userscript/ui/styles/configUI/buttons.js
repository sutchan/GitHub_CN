/**
 * 配置界面底部操作按钮样式
 * @file src/userscript/ui/styles/configUI/buttons.js
 */

export const buttonStyles = `
    .github-i18n-config-footer button {
      height: 32px;
      padding: 0 12px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 500;
      line-height: 1;
      color: var(--ghi-text);
      cursor: pointer;
      background-color: transparent;
      border: 1px solid transparent;
      border-radius: 6px;
      transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
    }

    .github-i18n-config-footer button:focus-visible {
      outline: 2px solid var(--ghi-focus);
      outline-offset: 2px;
    }

    .github-i18n-config-footer .github-i18n-config-reset {
      padding: 0 8px;
      color: var(--ghi-muted);
    }

    .github-i18n-config-footer .github-i18n-config-reset:hover,
    .github-i18n-config-footer .github-i18n-config-cancel:hover {
      color: var(--ghi-text);
      background-color: var(--ghi-border);
    }

    .github-i18n-config-footer .github-i18n-config-cancel {
      color: var(--ghi-muted);
    }

    .github-i18n-config-footer .github-i18n-config-save {
      padding: 0 14px;
      color: #ffffff;
      background-color: var(--ghi-green-solid);
      border-color: rgba(240, 246, 252, 0.1);
      box-shadow: 0 1px 0 rgba(240, 246, 252, 0.08) inset;
    }

    .github-i18n-config-footer .github-i18n-config-save:hover {
      background-color: var(--ghi-green-hover);
    }

    .github-i18n-config-footer .github-i18n-config-save:active {
      background-color: var(--ghi-green-active);
    }

    @media (max-width: 520px) {
      .github-i18n-config-footer {
        gap: 8px;
      }

      .github-i18n-config-footer button {
        padding-right: 10px;
        padding-left: 10px;
      }
    }
`;
