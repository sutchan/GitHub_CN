/**
 * 性能监控面板样式（2×2 指标网格、两列明细与操作按钮）
 * @file src/userscript/ui/styles/configUI/metrics.js
 */

export const metricStyles = `
    /* ========== 性能指标 2×2 网格 ========== */
    .github-i18n-perf-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }

    .github-i18n-perf-stat {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      min-height: 40px;
      padding: 8px 12px;
      background-color: var(--ghi-bg);
      border: 1px solid var(--ghi-border);
      border-radius: 8px;
    }

    .github-i18n-perf-stat .k {
      font-size: 12px;
      line-height: 1.4;
      color: var(--ghi-muted);
      white-space: nowrap;
    }

    .github-i18n-perf-stat .v {
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
      font-size: 15px;
      font-weight: 600;
      line-height: 1.4;
      color: var(--ghi-green);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    /* ========== 性能明细（两列） ========== */
    .github-i18n-advanced-stats {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 24px;
      margin-top: 10px;
      padding-top: 4px;
      border-top: 1px solid var(--ghi-border);
    }

    .github-i18n-advanced-stats .github-i18n-config-item {
      padding: 7px 0;
      border-bottom: 1px solid var(--ghi-border);
    }

    .github-i18n-advanced-stats .github-i18n-config-item:last-child {
      border-bottom: none;
    }

    .github-i18n-advanced-stats .github-i18n-config-item:last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }

    .github-i18n-advanced-stats .github-i18n-config-label {
      flex: 0 1 auto;
      font-size: 12px;
      color: var(--ghi-muted);
    }

    .github-i18n-advanced-stats .github-i18n-stat-value {
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
      font-size: 12px;
      color: var(--ghi-text);
      font-variant-numeric: tabular-nums;
    }

    /* ========== 性能操作按钮 ========== */
    .github-i18n-config-actions {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      margin-top: 12px;
      padding-top: 0;
      border-top: none;
    }

    .github-i18n-config-actions button {
      height: 32px;
      padding: 0 12px;
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      line-height: 1;
      color: var(--ghi-text);
      cursor: pointer;
      background-color: var(--ghi-bg);
      border: 1px solid var(--ghi-border-strong);
      border-radius: 6px;
      transition: background-color 0.12s ease, border-color 0.12s ease;
    }

    .github-i18n-config-actions button:hover {
      background-color: var(--ghi-border);
      border-color: var(--ghi-faint);
    }

    .github-i18n-config-actions button:focus-visible {
      outline: 2px solid var(--ghi-focus);
      outline-offset: 2px;
    }

    .github-i18n-config-actions button:disabled {
      cursor: default;
      opacity: 0.6;
    }

    /* ========== 窄屏适配 ========== */
    @media (max-width: 520px) {
      .github-i18n-advanced-stats {
        column-gap: 16px;
      }
    }
`;
