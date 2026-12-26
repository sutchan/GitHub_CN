/**
 * 配置界面渲染模块
 * @file src/userscript/ui/configUI/renderer.js
 */
import { VERSION } from '../../version.js';
import { createSection, createCheckboxItem } from '../components/dom.js';
import { createPerformanceMonitoringSection } from '../components/perfPanel.js';

export const configRenderer = {
  createHeader() {
    const header = document.createElement('div');
    header.id = 'github-i18n-config-header';
    header.className = 'github-i18n-config-header';

    const title = document.createElement('h3');
    title.id = 'github-i18n-config-title';
    title.textContent = 'GitHub 中文翻译';

    const versionBadge = document.createElement('span');
    versionBadge.className = 'github-i18n-config-version';
    versionBadge.textContent = `v${VERSION}`;

    const headerLeft = document.createElement('div');
    headerLeft.className = 'github-i18n-config-header-left';
    headerLeft.appendChild(title);
    headerLeft.appendChild(versionBadge);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.id = 'github-i18n-config-close';
    closeBtn.className = 'github-i18n-config-close';
    closeBtn.setAttribute('aria-label', '关闭配置面板');
    closeBtn.textContent = '×';

    header.appendChild(headerLeft);
    header.appendChild(closeBtn);

    return header;
  },

  createFooter() {
    const footer = document.createElement('div');
    footer.id = 'github-i18n-config-footer';
    footer.className = 'github-i18n-config-footer';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.id = 'github-i18n-config-reset';
    resetBtn.className = 'github-i18n-config-reset';
    resetBtn.textContent = '重置默认';

    const footerRight = document.createElement('div');
    footerRight.id = 'github-i18n-config-footer-actions';
    footerRight.className = 'github-i18n-config-footer-right';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.id = 'github-i18n-config-cancel';
    cancelBtn.className = 'github-i18n-config-cancel';
    cancelBtn.textContent = '取消';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.id = 'github-i18n-config-save';
    saveBtn.className = 'github-i18n-config-save';
    saveBtn.textContent = '保存配置';

    footerRight.appendChild(cancelBtn);
    footerRight.appendChild(saveBtn);

    footer.appendChild(resetBtn);
    footer.appendChild(footerRight);

    return footer;
  },

  createLanguageSection() {
    const section = createSection('页面语言', { id: 'github-i18n-language-section' });

    const group = document.createElement('div');
    group.className = 'github-i18n-language-options';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', '页面语言');

    [
      ['zh', '中文译文'],
      ['en', 'English 原文'],
    ].forEach(([lang, text]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'github-i18n-language-option-btn';
      btn.dataset.lang = lang;
      btn.textContent = text;
      btn.setAttribute('aria-pressed', String(lang === 'zh'));
      group.appendChild(btn);
    });

    section.appendChild(group);
    return section;
  },

  createTranslationSection(config) {
    const section = createSection('翻译设置', { id: 'github-i18n-translation-settings' });
    const grid = document.createElement('div');
    grid.className = 'github-i18n-settings-grid';

    const items = [
      {
        id: 'github-i18n-content-translation',
        label: '翻译页面内容（README / 文件正文）',
        checked: config.performance.enableContentTranslation !== false,
        className: 'github-i18n-config-item-wide',
      },
      {
        id: 'github-i18n-enable-partial-match',
        label: '启用部分匹配',
        checked: config.performance.enablePartialMatch,
      },
      {
        id: 'github-i18n-translation-cache',
        label: '启用翻译缓存',
        checked: config.performance.enableTranslationCache,
      },
      {
        id: 'github-i18n-auto-update',
        label: '自动检查更新',
        checked: config.updateCheck.enabled,
      },
      {
        id: 'github-i18n-debug-mode',
        label: '启用调试模式',
        checked: config.debugMode,
      },
    ];

    items.forEach((item) => {
      grid.appendChild(createCheckboxItem(item));
    });

    section.appendChild(grid);
    return section;
  },

  createContent(config) {
    const content = document.createElement('div');
    content.id = 'github-i18n-config-content';
    content.className = 'github-i18n-config-content';

    content.appendChild(this.createLanguageSection());
    content.appendChild(this.createTranslationSection(config));
    content.appendChild(createPerformanceMonitoringSection());

    return content;
  },
};
