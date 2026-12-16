/**
 * 页面分析模块
 * @file src\userscript\page-monitor\pageAnalyzer.js
 * @version 1.9.21
 * @date 2026-06-10
 * @author Sut
 * @description 分析页面类型和关键区域
 */
import { CONFIG } from '../config/index.js';
import { GLOBAL_NAVIGATION_SELECTORS } from '../config/selectors.js';

/** 增量关键区域上限：容器粒度很粗，再多就是重复遍历同一棵子树 */
const MAX_KEY_AREA_COUNT = 12;

export const pageAnalyzer = {
  isComplexPage() {
    const complexPaths = [/\/pull\/\d+/, /\/issues\/\d+/, /\/blob\//, /\/commit\//, /\/compare\//];

    return complexPaths.some((pattern) => pattern.test(window.location.pathname));
  },

  getQuickPathThresholdByPageMode(pageMode) {
    const thresholds = {
      search: 5,
      issues: 4,
      pullRequests: 4,
      wiki: 6,
      actions: 5,
      codespaces: 3,
    };
    return thresholds[pageMode] || 3;
  },

  getModeSpecificThreshold(pageMode) {
    const thresholds = {
      issues: 0.35,
      pullRequests: 0.35,
      wiki: 0.4,
      search: 0.3,
      codespaces: 0.25,
    };
    return thresholds[pageMode];
  },

  getMinTextLengthByPageMode(pageMode) {
    const lengths = {
      issues: 4,
      pullRequests: 4,
      wiki: 5,
      search: 3,
    };
    return lengths[pageMode] || CONFIG.performance?.minTextLengthToTranslate || 3;
  },

  shouldSkipElementByPageMode(element, pageMode) {
    if (!element || !pageMode) return false;

    if (
      element.tagName === 'CODE' ||
      element.tagName === 'SCRIPT' ||
      element.tagName === 'STYLE' ||
      element.classList.contains('blob-code')
    ) {
      return true;
    }

    switch (pageMode) {
      case 'codespaces':
        return (
          element.classList.contains('terminal') ||
          element.classList.contains('command-input') ||
          element.dataset.terminal
        );
      case 'wiki':
        return (
          element.classList.contains('codehilite') ||
          element.classList.contains('highlight') ||
          element.closest('.highlight')
        );
      case 'issues':
      case 'pullRequests':
        return element.classList.contains('blob-code') || element.classList.contains('diff-line');
      case 'search':
        if (element.classList.contains('search-match')) {
          return false;
        }
        return element.classList.contains('text-small') || element.classList.contains('link-gray');
      default:
        return false;
    }
  },

  identifyKeyTranslationAreas() {
    const keySelectors = [];
    const path = window.location.pathname;

    if (/\/pull\/\d+/.test(path) || /\/issues\/\d+/.test(path)) {
      keySelectors.push('.js-discussion', '.issue-details', '.js-issue-title', '.js-issue-labels');
    } else if (/\/blob\//.test(path)) {
      keySelectors.push('.blob-wrapper', '.file-header', '.file-info');
    } else if (/\/commit\//.test(path)) {
      keySelectors.push('.commit-meta', '.commit-files', '.commit-body', '.commit-desc');
    } else if (/\/notifications/.test(path)) {
      keySelectors.push('.notifications-list', '.notification-shelf');
    } else if (/\/actions/.test(path)) {
      keySelectors.push('.workflow-run-list', '.workflow-jobs', '.workflow-run-header');
    } else if (/\/settings/.test(path)) {
      keySelectors.push('.settings-content', '.js-settings-content');
    } else if (/\/projects/.test(path)) {
      keySelectors.push('.project-layout', '.project-columns');
    } else if (/\/wiki/.test(path)) {
      keySelectors.push('.wiki-wrapper', '.markdown-body');
    } else if (/\/search/.test(path)) {
      keySelectors.push('.codesearch-results', '.search-title');
    } else if (/\/orgs\//.test(path) || /\/users\//.test(path)) {
      keySelectors.push(
        '.org-profile',
        '.profile-timeline',
        '.user-profile-sticky-header',
        '.user-profile-main',
      );
    } else if (/\/repos\/\w+\/\w+/.test(path)) {
      keySelectors.push('.repository-content', '.repository-meta-content', '.readme');
    } else {
      keySelectors.push('.repository-content', '.profile-timeline', '.application-main', 'main');
    }

    const elements = [];
    for (const selector of keySelectors) {
      const element = document.querySelector(selector);
      if (element) {
        elements.push(element);
      }
    }

    // 弹窗、下拉菜单与命令面板经 Primer Portal 挂载，不在上述任何区域里：
    // 不显式纳入的话，点开菜单后的新文案即便触发翻译也只会在关键区域里打转
    const portalRoot = document.getElementById('__primerPortalRoot__');
    if (portalRoot && portalRoot.childElementCount > 0) {
      elements.push(portalRoot);
    }

    // 个人 / 组织页的横向 UnderlineNav（Overview / Repositories / Projects / …）挂在
    // 全局 header 内，不在 main / 正文关键区域里。React/turbo 把这些 tab 文本回写英文后，
    // 增量翻译若只盯着正文区域，导航会永远停在英文。这里把全局导航容器一并纳入作用域。
    // 取全部命中节点：移动端 / 桌面端各渲染一份，仓库页还同时有「仓库 tab」与「文件列表」。
    GLOBAL_NAVIGATION_SELECTORS.forEach((selector) => {
      let matched;
      try {
        matched = document.querySelectorAll(selector);
      } catch (_error) {
        return;
      }
      for (const element of matched) {
        if (elements.length >= MAX_KEY_AREA_COUNT) break;
        if (!elements.includes(element)) {
          elements.push(element);
        }
      }
    });

    if (elements.length === 0) {
      const genericSelectors = ['#js-pjax-container', '.application-main', 'main', 'body'];
      for (const selector of genericSelectors) {
        const element = document.querySelector(selector);
        if (element) {
          elements.push(element);
          break;
        }
      }
    }

    return elements;
  },
};
