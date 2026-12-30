// ==UserScript==
// @name         GitHub 汉化插件（离线词典·不动机翻）
// @name:en      GitHub Chinese Localizer
// @namespace    https://github.com/sutchan/GitHub_CN
// @version      2.6.1
// @description  GitHub 界面汉化油猴脚本：内置离线本地词典，翻译过程零网络请求，只翻界面与 README 术语，代码块、仓库名、用户名、提交信息保持原文；跟随 SPA 路由与懒加载内容，带可拖动配置面板。
// @description:en  Offline local dictionary that localizes the GitHub UI into Simplified Chinese; code blocks, repo names and commit messages stay original. Follows SPA navigation and lazy-loaded content; includes a draggable configuration panel.
// @author       Sut
// @compatible   chrome
// @compatible   edge
// @compatible   firefox
// @compatible   safari
// @match        https://github.com/*
// @match        https://docs.github.com/*
// @grant        unsafeWindow
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @connect      raw.githubusercontent.com
// @connect      github.com
// @run-at       document-idle
// @noframes
// @updateURL    https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js
// @downloadURL  https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js
// @license      GPL-2.0
// @homepage     https://github.com/sutchan/GitHub_CN
// ==/UserScript==

(function() {
'use strict';
/**
 * 版本信息模块
 * @file src\userscript\version.js
 * @version 2.6.1
 * @date 2026-12-30
 * @author Sut
 * @description 统一管理 GitHub Chinese 简体中文的版本信息
 */

/**
 * 当前工具版本号
 * @type {string}
 * @description 这是项目的单一版本源，所有其他版本号引用都应从此处获取
 */
const VERSION = '2.6.1';

/**
 * 当前发版日期（YYYY-MM-DD）
 * @type {string}
 * @description 用户脚本元数据与文档使用；工作台页脚改由构建流程注入 build 编号展示。
 */
const BUILD_DATE = '2026-12-30';

/**
 * 性能相关配置
 * @file src/userscript/config/performance.js
 * @description 仅保留有实际读取点的配置项；零读取的键已删除（避免「配置看着有、行为不生效」）。
 *   读取点由 `grep` 全量核对，新增键必须同时落地消费代码。
 */
const performanceConfig = {
  // 翻译
  enablePartialMatch: true,
  maxDictSize: 2000,
  enableTranslationCache: true,
  // 允许 2 字符界面词（如开关状态 On）精确命中；部分匹配自身仍有长度 ≥5 门槛
  minTextLengthToTranslate: 2,
  // 正文内容翻译：README / 文件页的 .markdown-body 内做本地词典术语补译
  enableContentTranslation: true,

  // 批处理与节流
  batchSize: 50,
  batchDelay: 0,
  logTiming: false,

  // 网络与错误阈值
  networkRequestInterval: 1000,
  maxTranslationErrorCount: 10,
  maxDomErrorCount: 20,
  maxDictionaryErrorCount: 5,
  maxNetworkErrorCount: 3,
  maxPerformanceErrorCount: 15,
  maxOtherErrorCount: 25,
};

/**
 * 选择器与页面匹配模式配置
 * @file src/userscript/config/selectors.js
 */

const selectorsConfig = {
  primary: [
    'h1, h2, h3, h4, h5, h6',
    'p, span, a, button',
    'label, strong, em',
    'li, td, th, option',
    // 设置页等表单/说明列表：定义列表与 details 摘要标题
    'dt, dd, legend, summary',
    // 仓库卡片的元信息行（div.f6 内含「Updated <relative-time>」等），不是 span/p 包裹
    'div.f6',
    // GitHub 的相对时间组件：「Updated <relative-time>Dec 8, 2026</relative-time>」
    'relative-time',
    // 个人页时区提示自定义元素（<profile-timezone>same time</profile-timezone>）
    'profile-timezone',
    // 表格标题（贡献图等表的 sr-only 读屏说明，如 <caption>Contribution Graph</caption>）
    'caption',
    '.btn, .button',
    '.link, .text',
    '.nav-item, .menu-item',
    // Primer ActionList 标签文本包在内部 div 里（Issues 侧栏：Issues / Assigned to me / …）
    'span[class*="ActionList-ItemLabel"] > div',
    // Primer 新版类名（ActionListItem-label）同样会把标签文案包在 div 里（安全侧栏 Advisories 等）
    'span[class*="ActionListItem-label"] > div',
    // 页面副标题说明（如安全公告页 Subhead 描述整句）
    '.Subhead-description',
    // 状态标签页 Open / Closed 文本包在 a[data-component="Text"] > div 里（issues / pulls / projects）
    'a[data-component="Text"] > div',
    // Pulse 统计卡片文本：`<div class="mt-2"><span>0</span> Active pull requests</div>`
    '.Box-row .mt-2',
    // Issues 列表底部 ProTip 提示容器
    'div[class*="ProTipContainer"]',
    // Pulse 等页面的 Highcharts 无障碍描述区（柱状图/坐标轴/数据表按钮文案）
    'div[id^="highcharts-screen-reader-region"] div',
    // 安全公告详情：CVSS 指标侧栏文案位于裸 div 内（Attack vector / High 等）
    '.js-repository-advisory-details div',
    // 安全公告详情头部：发布时间「published」与作者同处 TableObject 项目
    '.gh-header-meta .TableObject-item',
    // 功能预览等模态对话框：Primer Dialog 内裸 div 标签/描述文案
    'dialog, [role="dialog"], dialog div, [role="dialog"] div',
    // 定价 / Copilot 方案卡片的「包含内容：」小标题（裸 div，位于 summary > h3/h4 内）
    'div[data-testid="PricingOptions__featureListHeading"]',
    // Highcharts 可见坐标轴标题（SVG <text>，如 Pulse 图表 Y 轴「Commits」）
    'svg text.highcharts-axis-title',
  ],
  popupMenus: [
    '.dropdown-menu',
    '.menu-dropdown',
    '.context-menu',
    '.notification-popover',
    '.SelectMenu',
    'details-menu',
    '[role="menu"]',
  ],
};

/**
 * 全局导航容器选择器
 * @description 个人 / 组织页的横向 UnderlineNav（Overview / Repositories / Projects /
 *   Packages / Teams / People / Insights / Settings）挂在全局 header 内，位于 main 与
 *   正文关键区域之外。观察根与增量作用域若只覆盖 main，React 回写英文后这些 tab 得不到
 *   重新翻译。集中维护，供观察器补绑、关键区域收集与关键元素兜底共用。
 */
const GLOBAL_NAVIGATION_SELECTORS = [
  'header.GlobalNav',
  'header[class*="appHeader"]',
  // 未登录态仓库页的顶部换成营销头（header.HeaderMktg / data-marketing-header），
  // 类名与 appHeader 不同且常挂在 main 之外：不纳入就既不观察、也不进入增量作用域
  'header[data-marketing-header]',
  'header[class*="HeaderMktg"]',
  'nav[aria-label="User"]',
  'nav[aria-label="Organization"]',
  // 仓库页 tab 栏（代码 / 问题 / 拉取请求 / …）：现行 DOM 用 aria-label="Repository"，
  // 类名 prc-components-UnderlineWrapper-* 会随 Primer 版本改名，这里显式锚定 aria-label
  'nav[aria-label="Repository"]',
  'nav[class*="UnderlineNav"]',
  'nav[class*="UnderlineWrapper"]',
];

const pagePatternsConfig = {
  search: /\/search/,
  repository: /\/[\w-]+\/[\w-]+/,
  issues: /\/[\w-]+\/[\w-]+\/issues/,
  pullRequests: /\/[\w-]+\/[\w-]+\/pull/,
  settings: /\/settings/,
  dashboard: /^\/$/,
  explore: /\/explore/,
  codespaces: /\/codespaces/,
  notifications: /\/notifications/,
  profile: /\/[\w-]+$/,
  organizations: /\/organizations/,
  projects: /\/[\w-]+\/[\w-]+\/projects/,
  wiki: /\/[\w-]+\/[\w-]+\/wiki/,
  actions: /\/[\w-]+\/[\w-]+\/actions/,
  packages: /\/[\w-]+\/[\w-]+\/packages/,
  security: /\/[\w-]+\/[\w-]+\/security/,
  insights: /\/[\w-]+\/[\w-]+\/insights/,
  marketplace: /\/marketplace/,
  topics: /\/topics/,
  stars: /\/stars/,
  trending: /\/trending/,
};

/**
 * GitHub 中文翻译配置文件
 * @file src/userscript/config/index.js
 * @description 用户脚本的唯一配置入口：版本、调试、更新检查、性能与选择器配置。
 */

/**
 * 配置对象，包含所有可配置项
 */
const CONFIG = {
  version: VERSION,
  debounceDelay: 500,
  routeChangeDelay: 500,
  debugMode: false,
  updateCheck: {
    enabled: true,
    intervalHours: 24,
    scriptUrl:
      'https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js',
    autoUpdateVersion: true,
  },
  performance: performanceConfig,
  selectors: selectorsConfig,
  pagePatterns: pagePatternsConfig,
};

/**
 * 安全脱敏工具
 * @file src/utils/string/security.js
 */

function sanitizeErrorMessage(error) {
  try {
    let message = typeof error === 'string' ? error : error.message || String(error);

    message = message.replace(/\/[a-zA-Z0-9_/.-]+:[0-9]+:[0-9]+/g, '[位置]');
    message = message.replace(/\/workspace\//g, '');
    message = message.replace(/at\s+[a-zA-Z0-9_.]+\s+[<(]/g, 'at [函数]');

    message = message.replace(
      /(password|token|secret|key)\s*[=:]\s*['"][^'"]*['"]/gi,
      '$1=[已隐藏]',
    );
    message = message.replace(/['"][a-zA-Z0-9+/=]{20,}['"]/g, '[已隐藏]');

    if (message.length > 200) {
      message = message.substring(0, 200) + '...';
    }

    return message;
  } catch (_error) {
    return '[未知错误]';
  }
}

/**
 * 错误处理常量与类型定义
 * @file src/userscript/core/errorHandler/constants.js
 */

const RECOVERY_BASE_DELAY_MS = 100;
const RECOVERY_MAX_DELAY_MS = 2000;
const DEFAULT_THRESHOLD = 20;
const BATCH_DELAY_MIN_MS = 50;
const NETWORK_INTERVAL_MIN_MS = 1000;
const NETWORK_INTERVAL_MAX_MS = 5000;
const BATCH_DELAY_FALLBACK_MS = 100;
/** 翻译类错误持续出现时的最小批处理延迟（降速，避免错误雪崩） */
const BATCH_DELAY_TRANSLATION_MS = 200;

const ERROR_TYPES = {
  TRANSLATION: 'translation',
  DOM_OPERATION: 'dom_operation',
  DICTIONARY: 'dictionary',
  NETWORK: 'network',
  PERFORMANCE: 'performance',
  OTHER: 'other',
};

/**
 * 错误阈值判定与紧急降级措施
 * @file src/userscript/core/errorHandler/overflow.js
 * @version 1.13.35
 * @date 2026-12-07
 * @author Sut
 * @description 从 ErrorHandler 抽出的纯策略层：只读 CONFIG.performance 与注入的恢复钩子，
 *   不持有任何计数状态，便于单测与复用。
 */

/**
 * 解析某类错误的触发阈值
 * @param {string} type - 错误类型
 * @param {Object} [performance] - CONFIG.performance 配置
 * @returns {number} 阈值
 */
function resolveErrorThreshold(type, performance = {}) {
  const thresholds = {
    [ERROR_TYPES.TRANSLATION]: performance.maxTranslationErrorCount || 10,
    [ERROR_TYPES.DOM_OPERATION]: performance.maxDomErrorCount || DEFAULT_THRESHOLD,
    [ERROR_TYPES.DICTIONARY]: performance.maxDictionaryErrorCount || 5,
    [ERROR_TYPES.NETWORK]: performance.maxNetworkErrorCount || 3,
    [ERROR_TYPES.PERFORMANCE]: performance.maxPerformanceErrorCount || 15,
    [ERROR_TYPES.OTHER]: performance.maxOtherErrorCount || 25,
  };

  return thresholds[type] || DEFAULT_THRESHOLD;
}

/**
 * 按错误类型应用紧急降级措施（就地修改 performance 配置）
 * @param {string} type - 错误类型
 * @param {Object} performance - CONFIG.performance 配置对象
 * @param {null | (() => void)} dictionaryRecovery - 词典恢复钩子
 * @returns {void}
 */
function applyEmergencyMeasure(type, performance, dictionaryRecovery) {
  switch (type) {
    case ERROR_TYPES.TRANSLATION:
      // 翻译类错误持续出现时降速，避免错误雪崩
      performance.batchDelay = Math.max(performance.batchDelay || 0, BATCH_DELAY_TRANSLATION_MS);
      break;
    case ERROR_TYPES.DOM_OPERATION:
      performance.batchDelay = Math.max(performance.batchDelay || 0, BATCH_DELAY_MIN_MS);
      break;
    case ERROR_TYPES.DICTIONARY:
      // 词典恢复由上层注册的钩子执行：不复用 translationCore.init()（后者会重复挂载卸载钩子与定时器）
      if (typeof dictionaryRecovery === 'function') {
        try {
          dictionaryRecovery();
        } catch (error) {
          console.error('[GitHub 中文翻译] 词典紧急恢复失败:', error);
        }
      }
      break;
    case ERROR_TYPES.NETWORK:
      // 网络异常时拉长间隔（上限），而非强制恒定值
      performance.networkRequestInterval = Math.min(
        Math.max(
          performance.networkRequestInterval || NETWORK_INTERVAL_MIN_MS,
          NETWORK_INTERVAL_MIN_MS,
        ),
        NETWORK_INTERVAL_MAX_MS,
      );
      break;
    default:
      performance.batchDelay = Math.max(performance.batchDelay || 0, BATCH_DELAY_FALLBACK_MS);
      break;
  }
}

/**
 * 错误恢复逻辑模块
 * @file src/userscript/core/errorHandler/recovery.js
 * @version 1.13.28
 * @description 同步与异步恢复函数统一支持：await 恢复结果后再决定是否重试，
 *   避免 Promise rejection 绕过 try/catch 导致调用方永远收不到结果。
 */

/** 等待指定毫秒（指数退避用） */
function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

const recoveryManager = {
  /**
   * 尝试恢复（支持返回 Promise 的异步恢复函数）
   * @param {string} context - 错误上下文
   * @param {() => unknown | Promise<unknown>} recoveryFn - 恢复函数，可同步或异步
   * @param {number} maxRetries - 最大尝试次数
   * @param {number} [currentAttempt] - 当前已尝试次数
   * @returns {Promise<boolean>} 是否恢复成功（重试耗尽返回 false）
   */
  async attemptRecovery(context, recoveryFn, maxRetries, currentAttempt = 0) {
    try {
      await recoveryFn();
      if (CONFIG.debugMode) {
        console.log(`[GitHub 中文翻译] ${context} - 恢复操作成功 (尝试: ${currentAttempt + 1})`);
      }
      return true;
    } catch (recoveryError) {
      const attempt = currentAttempt + 1;
      if (CONFIG.debugMode) {
        console.error(
          `[GitHub 中文翻译] ${context} - 恢复操作失败 (尝试: ${attempt}/${maxRetries}):`,
          recoveryError,
        );
      }

      if (attempt < maxRetries) {
        // 指数退避重试；await 保证重试结果能回传给调用方
        const delay = Math.min(
          Math.pow(2, attempt) * RECOVERY_BASE_DELAY_MS,
          RECOVERY_MAX_DELAY_MS,
        );
        await wait(delay);
        return this.attemptRecovery(context, recoveryFn, maxRetries, attempt);
      }
      return false;
    }
  },
};

/**
 * 错误处理模块
 * @file src\userscript\core\errorHandler\index.js
 * @version 1.13.35
 */

/**
 * 词典紧急恢复钩子：由上层（translation-core）在装配时注册，避免 core 反向依赖业务层
 * @type {null | (() => void)}
 */
let dictionaryRecoveryFn = null;

const ErrorHandler = {
  // 错误计数器
  errorCounts: new Map(),

  // 错误类型定义
  ERROR_TYPES,

  /**
   * 初始化错误处理器
   */
  init() {
    this.errorCounts.clear();
    // 初始化所有错误类型的计数器
    Object.values(this.ERROR_TYPES).forEach((type) => {
      this.errorCounts.set(type, 0);
    });
  },

  /**
   * 处理错误
   * @param {string} context - 错误发生的上下文
   * @param {Error} error - 错误对象
   * @param {string} type - 错误类型
   * @param {Object} [options] - 错误处理选项
   * @param {boolean} [options.retryable] - 是否可重试
   * @param {Function} [options.recoveryFn] - 恢复函数
   * @param {number} [options.maxRetries] - 最大重试次数
   */
  handleError(context, error, type = this.ERROR_TYPES.OTHER, options = {}) {
    // 更新错误计数
    const currentCount = this.errorCounts.get(type) || 0;
    this.errorCounts.set(type, currentCount + 1);

    // 记录错误日志
    this.logError(context, error, type);

    // 检查是否需要进行恢复
    // 检查是否需要采取紧急措施
    this.checkErrorThreshold(type, currentCount + 1);

    // 把恢复结果回传给调用方（异步恢复可能失败），由调用方决定 resolve / reject
    if (options.recoveryFn && typeof options.recoveryFn === 'function') {
      return recoveryManager.attemptRecovery(context, options.recoveryFn, options.maxRetries || 1);
    }
    return undefined;
  },

  /**
   * 记录错误日志
   * @param {string} context - 错误发生的上下文
   * @param {Error} error - 错误对象
   * @param {string} type - 错误类型
   */
  logError(context, error, type) {
    const sanitizedMessage = sanitizeErrorMessage(error);
    const errorMessage = `[GitHub 中文翻译] ${context}时出错 (${type}): ${sanitizedMessage}`;

    if (CONFIG.debugMode) {
      console.error(errorMessage);
    } else {
      console.error(errorMessage);
    }
  },

  /**
   * 检查错误阈值
   * @param {string} type - 错误类型
   * @param {number} count - 当前错误计数
   */
  checkErrorThreshold(type, count) {
    const threshold = resolveErrorThreshold(type, CONFIG.performance);

    if (count >= threshold) {
      this.handleErrorOverflow(type, count, threshold);
    }
  },

  /**
   * 注册词典紧急恢复钩子（由 translation-core 装配时注入，core 层不感知词典实现）
   * @param {() => void} fn - 词典重建函数
   */
  registerDictionaryRecovery(fn) {
    dictionaryRecoveryFn = typeof fn === 'function' ? fn : null;
  },

  /**
   * 处理错误溢出
   * @param {string} type - 错误类型
   * @param {number} count - 当前错误计数
   * @param {number} threshold - 阈值
   */
  handleErrorOverflow(type, count, threshold) {
    if (CONFIG.debugMode) {
      console.warn(`[GitHub 中文翻译] ${type} 错误超过阈值 (${count}/${threshold})，采取紧急措施`);
    }

    if (type === this.ERROR_TYPES.DICTIONARY && typeof dictionaryRecoveryFn !== 'function') {
      if (CONFIG.debugMode) {
        console.warn('[GitHub 中文翻译] 词典恢复钩子未注册，跳过词典紧急恢复');
      }
    }

    // 降级策略抽到 overflow.js：本模块只负责计数、日志与调度
    applyEmergencyMeasure(type, CONFIG.performance, dictionaryRecoveryFn);

    // 重置错误计数
    this.errorCounts.set(type, 0);
  },

  /**
   * 获取错误统计信息
   * @returns {Object} 错误统计对象
   */
  getErrorStats() {
    const stats = {};
    this.errorCounts.forEach((count, type) => {
      stats[type] = count;
    });
    return stats;
  },

  /**
   * 重置错误计数
   * @param {string} [type] - 可选的错误类型，不提供则重置所有
   */
  resetErrorCounts(type) {
    if (type) {
      this.errorCounts.set(type, 0);
    } else {
      this.init();
    }
  },
};

// 初始化错误处理器
ErrorHandler.init();

/**
 * 页面显示语言模式（中文译文 / 英文原文）
 * @file src/userscript/core/languageMode.js
 * @description 全局单一状态：'zh'（翻译为中文，默认）或 'en'（显示英文原文）。
 *   用户选择持久化到 localStorage（键 github-i18n-language-mode），非法值回退 'zh'。
 *   翻译引擎各对账入口通过 isTranslationEnabled() 读取：切到 'en' 后不再产生新译文。
 */

/** 语言模式持久化键 */
const LANGUAGE_MODE_STORAGE_KEY = 'github-i18n-language-mode';

/** 默认语言模式（中文译文） */
const DEFAULT_LANGUAGE_MODE = 'zh';

/** 合法语言模式列表 */
const LANGUAGE_MODES = Object.freeze(['zh', 'en']);

/** 内存缓存：null 表示尚未从存储读取 */
let currentMode = null;

/**
 * 把任意输入归一化为合法模式（仅 'en' 视为英文，其余一律 'zh'）
 * @param {*} mode - 输入值
 * @returns {'zh'|'en'} 合法模式
 */
function normalizeLanguageMode(mode) {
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
function getLanguageMode() {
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
function setLanguageMode(mode) {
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
function isTranslationEnabled() {
  return getLanguageMode() !== 'en';
}

/**
 * 页面生命周期状态与卸载事件统一注册
 * @file src/userscript/core/pageLifecycle.js
 * @description 全脚本唯一的「页面是否正在卸载」事实源，以及统一的 beforeunload /
 *   unload / pagehide 注册清单。此前该状态在 6 个对象上各自维护一份、perfPanel 还读了一个
 *   从未被赋值的 window 全局，现统一收口到本模块。
 */

/** 页面卸载事件清单（三个事件覆盖刷新、关闭、往返缓存） */
const PAGE_UNLOAD_EVENTS = ['beforeunload', 'unload', 'pagehide'];

/** @type {boolean} 页面是否进入卸载流程（模块级单例状态） */
let pageUnloading = false;

/**
 * 标记页面进入卸载流程（幂等，可重复调用）
 * @returns {void}
 */
function markPageUnloading() {
  pageUnloading = true;
}

/**
 * 查询页面是否正在卸载
 * @returns {boolean} 正在卸载返回 true
 */
function isPageUnloading() {
  return pageUnloading;
}

/**
 * 注册页面卸载处理
 * @param {Function} handler - 卸载回调
 * @param {(type: string, handler: Function) => void} [register] - 自定义注册器；
 *   默认直接绑定到 window（需要记录监听器以便清理的域可传入自己的注册器）
 * @returns {void}
 */
function registerPageUnloadHandler(handler, register) {
  const add =
    register ||
    ((type, fn) => {
      window.addEventListener(type, fn);
    });
  for (const type of PAGE_UNLOAD_EVENTS) add(type, handler);
}

/**
 * 页面模式检测模块
 * @file src/userscript/core/pageModeDetector.js
 * @version 1.13.35
 * @date 2026-12-07
 * @author Sut
 * @description 检测当前页面的模式；translation-core 与 page-monitor 共用，故归入 core 层
 */

const pageModeDetector = {
  currentPageMode: null,

  pageModeConfig: {
    default: {
      batchSize: CONFIG.performance?.batchSize,
      enablePartialMatch: CONFIG.performance?.enablePartialMatch,
    },
    search: { batchSize: 100, enablePartialMatch: false },
    repository: { batchSize: 50, enablePartialMatch: false },
    issues: { batchSize: 75, enablePartialMatch: true },
    pullRequests: { batchSize: 75, enablePartialMatch: true },
    explore: { batchSize: 100, enablePartialMatch: false },
    notifications: { batchSize: 60, enablePartialMatch: true },
    marketplace: { batchSize: 80, enablePartialMatch: true },
    codespaces: { batchSize: 50, enablePartialMatch: false },
    wiki: { batchSize: 120, enablePartialMatch: true },
    actions: { batchSize: 60, enablePartialMatch: false },
  },

  detectPageMode() {
    try {
      const currentPath = window.location.pathname;

      for (const [mode, pattern] of Object.entries(CONFIG.pagePatterns)) {
        if (pattern && pattern instanceof RegExp && pattern.test(currentPath)) {
          if (mode === 'repository') {
            const isSubPage = [
              'issues',
              'pullRequests',
              'projects',
              'wiki',
              'actions',
              'packages',
              'security',
              'insights',
            ].some((subMode) => CONFIG.pagePatterns[subMode]?.test(currentPath));
            if (!isSubPage) {
              this.currentPageMode = mode;
              return mode;
            }
          } else {
            this.currentPageMode = mode;
            return mode;
          }
        }
      }

      this.currentPageMode = 'default';
      return 'default';
    } catch (error) {
      if (CONFIG.debugMode) {
        console.warn('[GitHub 中文翻译] 检测页面模式失败:', error);
      }
      this.currentPageMode = 'default';
      return 'default';
    }
  },

  getCurrentPageModeConfig() {
    const mode = this.currentPageMode || this.detectPageMode();
    return this.pageModeConfig[mode] || this.pageModeConfig.default;
  },
};

/**
 * 词条口径的统一规则
 * @file src/utils/entryRules.js
 * @description 用户脚本运行时与 Next.js 工作台共用同一套「什么叫有效词条」的判定：
 *   空键、非字符串值、「待翻译: 」占位值一律不算可翻译词条。两边各自实现过一次，
 *   结果同一份词典在脚本里能翻、在看板里算缺口，或者导入时把对象值写成
 *   "[object Object]" 混进词典。这里收敛为唯一实现。
 */

/** 采集阶段写出的未翻译占位前缀 */
const UNTRANSLATED_PREFIX = '待翻译: ';

/** 生成大小写变体的键长上限 */
const MAX_KEY_LENGTH_FOR_CASE_VARIANTS = 100;

/** Trie 部分匹配的文本长度上限，超过只做精确匹配 */
const MAX_PARTIAL_MATCH_TEXT_LENGTH = 120;

/**
 * 值是否为可用的译文
 * @param {unknown} value - 词典值
 * @returns {boolean} 非空字符串且不是未翻译占位
 */
function isTranslatedValue(value) {
  return typeof value === 'string' && value.length > 0 && !value.startsWith(UNTRANSLATED_PREFIX);
}

/**
 * 键值对是否为可入库、可查询的有效词条
 * @param {unknown} key - 原文键
 * @param {unknown} value - 译文值
 * @returns {boolean} 键为非空字符串且值可用
 */
function isTranslatableEntry(key, value) {
  return typeof key === 'string' && key.trim().length > 0 && isTranslatedValue(value);
}

/**
 * 键归一化：去首尾标点与多余空白、统一小写，仅用于近似键聚类
 * @param {string} key - 原文键
 * @returns {string} 归一化键
 */
function normalizeEntryKey(key) {
  return String(key)
    .trim()
    .toLowerCase()
    .replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, '')
    .replace(/\s+/g, ' ');
}

/**
 * 导航与菜单翻译
 * @file src/dictionaries/common/nav.js
 */

const navDictionary = {
  // ===== 导航和菜单 =====
  'Navigation Menu': '导航菜单',
  'Toggle navigation': '切换导航',
  'Skip to content': '跳转到内容',

  // ===== 用户操作 =====
  'Sign in': '登录',
  'Sign up': '注册',
  'Sign out': '登出',
  'Sign in with a passkey': '使用通行密钥登录',
  'Set status': '设置状态',
  'Clear status': '清除状态',
  'Set status message': '设置状态消息',
  'Set status emoji': '设置状态表情',
  'Set status until': '设置状态至',
  Available: '有空',
  Busy: '忙碌',
  'Do not disturb': '请勿打扰',
  'In a meeting': '会议中',
  Commuting: '通勤中',
  Sick: '生病',
  Vacationing: '休假中',
  'Working remotely': '远程工作中',
  Focusing: '专注中',
  Presenting: '演示中',
  'Custom status': '自定义状态',
  "What's on your mind?": '你在想什么？',
  Never: '从不',
  Today: '今天',
  'This week': '本周',
  'Custom date': '自定义日期',

  // ===== 用户下拉菜单 =====
  'Your profile': '您的个人资料',
  'Your repositories': '您的仓库',
  'Your projects': '您的项目',
  'Your stars': '您的星标',
  'Your gists': '您的代码片段',
  'Feature preview': '功能预览',
  Help: '帮助',
  Settings: '设置',

  // ===== 新建菜单 =====
  New: '新建',
  'New repository': '新建仓库',
  'Import repository': '导入仓库',
  'New organization': '新建组织',
  'New project': '新建项目',
  'New gist': '新建代码片段',

  // ===== 顶部导航 =====
  'Pull requests': '拉取请求',
  Issues: '问题',
  Codespaces: '代码空间',
  Explore: '探索',
  Marketplace: '应用市场',

  // ===== 全局导航面板（汉堡菜单） =====
  Home: '首页',
  Feed: '动态',
  'All issues': '全部问题',
  'All pull requests': '全部拉取请求',
  'All repositories': '全部仓库',
  'Top repositories': '常用仓库',
  'Show more': '显示更多',

  // ===== 头像下拉菜单 =====
  Profile: '个人资料',
  Gists: '代码片段',
  Organizations: '组织',
  Enterprises: '企业',
  'Copilot settings': 'Copilot 设置',
  Appearance: '外观',
  Accessibility: '无障碍',
  'Try Enterprise': '试用企业版',
  Free: '免费',
  'Edit status': '编辑状态',
  'Account switcher': '切换账号',
  'Create new...': '新建...',
  'Create new repository': '新建仓库',

  // ===== 贡献图图例与活动区 =====
  Less: '较少',
  More: '较多',
  'No contributions.': '无贡献。',
  'Low contributions.': '较少贡献。',
  'Medium-low contributions.': '中低贡献。',
  'Medium-high contributions.': '中高贡献。',
  'High contributions.': '较多贡献。',
  'Private contributions': '私有贡献',
  'Activity overview': '活动概览',
  'Retry.': '重试。',
  'Save pins': '保存固定项',
  'Show more activity': '显示更多活动',
  'Load more': '加载更多',
  'Learn how we count contributions': '了解我们如何统计贡献',
  'Seeing something unexpected? Take a look at the': '看到异常内容？请查看',
  'GitHub profile guide': 'GitHub 个人资料指南',
  Community: '社区',

  // ===== 仓库列表（repositories 页） =====
  Starred: '星标',
  'Edit profile': '编辑个人资料',
  'Change your avatar': '更换头像',
  Other: '其他',
  Previous: '上一页',
  'Next page': '下一页',
  Updated: '更新于',
  Type: '类型',
  Language: '语言',
  Sort: '排序',
  'Find a repository…': '查找仓库…',
  'Find a repository...': '查找仓库...',
  'GNU General Public License v2.0': 'GNU 通用公共许可证 v2.0',
  'GNU General Public License v3.0': 'GNU 通用公共许可证 v3.0',
  'GNU General Public License': 'GNU 通用公共许可证',
  'GNU Affero General Public License v3.0': 'GNU Affero 通用公共许可证 v3.0',
  'GNU Affero General Public License': 'GNU Affero 通用公共许可证',
  'MIT License': 'MIT 许可证',
  'Select type': '选择类型',
  'Select language': '选择语言',
  'Select order': '选择排序',
  All: '全部',
  Sources: '源仓库',
  Forks: '复刻',
  Archived: '已归档',
  Mirrors: '镜像',
  Templates: '模板',
  'Can be sponsored': '可接受赞助',
  'Last updated': '最近更新',
  'Shenzhen, China': '中国 深圳',
  'Create list': '创建列表',
  'Sorry, something went wrong.': '抱歉，出了点问题。',
  "You don't have any lists yet.": '你还没有任何列表。',

  // ===== 语言名（原样保留，避免被 Type / Go 这类短词条拆开） =====
  TypeScript: 'TypeScript',
  JavaScript: 'JavaScript',
  PHP: 'PHP',
  HTML: 'HTML',
  CSS: 'CSS',
  SCSS: 'SCSS',
  Go: 'Go',
  Dart: 'Dart',
  'C++': 'C++',
  Java: 'Java',
  Kotlin: 'Kotlin',
  Swift: 'Swift',
  Ruby: 'Ruby',
  Python: 'Python',
  Shell: 'Shell',
  Lua: 'Lua',

  // ===== 编辑个人资料表单 =====
  Bio: '简介',
  Pronouns: '代词',
  'Social accounts': '社交账号',
  Hometown: '家乡',
  'Display current local time': '显示当前本地时间',
  "Don't specify": '不指定',
  Custom: '自定义',
  'Add a bio': '添加简介',
  Company: '公司',
  Location: '位置',
  'Link to social profile 1': '社交资料链接 1',
  'Link to social profile 2': '社交资料链接 2',
  'Link to social profile 3': '社交资料链接 3',
  'Link to social profile 4': '社交资料链接 4',
  'You can @mention other users and organizations to link to them.':
    '你可以 @提及 其他用户和组织，为它们建立链接。',

  // ===== 搜索 =====
  'Search or jump to...': '搜索或跳转到...',
  Search: '搜索',
  Clear: '清除',
  'Search syntax tips': '搜索语法提示',
  'Provide feedback': '提供反馈',
  'We read every piece of feedback, and take your input very seriously.':
    '我们会阅读每一条反馈，并非常重视您的意见。',
  'Submit feedback': '提交反馈',
  'Saved searches': '已保存的搜索',
  'Use saved searches to filter your results more quickly': '使用已保存的搜索更快地筛选结果',
  Name: '名称',
  Query: '查询',
  'To see all available qualifiers, see our documentation.': '查看我们的文档了解所有可用的限定符。',
  'Create saved search': '创建已保存的搜索',
  'Resetting focus': '重置焦点',
};

/**
 * 仓库相关翻译
 * @file src/dictionaries/common/repo.js
 */

const repoDictionary = {
  // ===== 仓库页面 =====
  Code: '代码',
  Discussions: '讨论',
  Actions: '操作',
  Agents: '智能体',
  Wiki: '维基',
  Security: '安全',
  'Security and quality': '安全与质量',
  Insights: '洞察',
  Projects: '项目',

  // ===== 许可证串（仓库页右侧栏 About 与 Code 页底部；MIT 写法由 nav 分册的 `MIT License` 覆盖）=====
  'Apache-2.0 license': 'Apache-2.0 许可证',
  'GPL-2.0 license': 'GPL-2.0 许可证',
  'GPL-3.0 license': 'GPL-3.0 许可证',
  'AGPL-3.0 license': 'AGPL-3.0 许可证',
  'BSD-3-Clause license': 'BSD-3-Clause 许可证',
  'MPL-2.0 license': 'MPL-2.0 许可证',

  // ===== 仓库设置侧栏 =====
  General: '常规',
  Collaborators: '协作者',
  Moderation: '审核',
  Rulesets: '规则集',
  Branches: '分支',
  Tags: '标签',
  Webhooks: 'Webhook',
  Planning: '规划',
  Environments: '环境',
  Pages: '页面',
  'Advanced Security': '高级安全',
  'Deploy keys': '部署密钥',
  'Secrets and variables': '密钥和变量',
  'GitHub Apps': 'GitHub 应用',

  // ===== 仓库操作 =====
  'Use this template': '使用此模板',
  Rename: '重命名',
  'Template repository': '模板仓库',
  Releases: '发行版本',
  'Enable release immutability': '启用发行版本不可变',
  'Social preview': '社交预览',
  'Download template': '下载模板',
  'Generate new repository': '生成新仓库',
  'Use this template to create a new repository': '使用此模板创建新仓库',
  'Include all branches': '包含所有分支',
  Star: '星标',
  Unstar: '取消星标',
  Fork: '复刻',
  Watch: '关注',
  Unwatch: '取消关注',

  // ===== 仓库信息 =====
  Owner: '所有者',
  'Repository name': '仓库名称',
  'Description (optional)': '描述（可选）',
  Public: '公开',
  'Anyone on the internet can see this repository. You choose who can commit.':
    '互联网上的任何人都可以看到此仓库。您选择谁可以提交。',
  Private: '私有',
  'You choose who can see and commit to this repository.': '您选择谁可以查看和提交到此仓库。',
  'Create repository': '创建仓库',
  'Add a README file': '添加 README 文件',
  'Add .gitignore': '添加 .gitignore',
  'Choose a license': '选择许可证',

  // ===== 文件操作 =====
  'Add file': '添加文件',
  'Create new file': '创建新文件',
  'Upload files': '上传文件',
  'Find file': '查找文件',
  'Go to file': '前往文件',
  'Add directory': '添加目录',
  'Edit file': '编辑文件',
  'Delete file': '删除文件',
  'Copy path': '复制路径',
  'Copy file': '复制文件',
  Download: '下载',
  'View raw': '查看原始文件',
  Blame: '责备',
  History: '历史',
  Preview: '预览',
  'Preview changes': '预览更改',
  'No changes': '无更改',
  'Edit new file': '编辑新文件',

  // ===== 分支操作 =====
  Branch: '分支',
  'Switch branches': '切换分支',
  'Find or create branch': '查找或创建分支',
  'Create branch': '创建分支',
  'Delete branch': '删除分支',
  'Rename branch': '重命名分支',
  'Switch to default branch': '切换到默认分支',
  'View more branches': '查看更多分支',
  'Showing recent branches': '显示最近的分支',
  'Default branch': '默认分支',

  // ===== 仓库侧栏 / 筛选器通用 =====
  'Repository navigation': '仓库导航',
  'Collapse sidebar': '收起侧边栏',
  'Assigned to me': '分配给我的',
  'Created by me': '由我创建',
  Mentioned: '提及我的',
  'Recent activity': '近期活动',
  Views: '视图',
  Milestones: '里程碑',
  Author: '作者',
  Types: '类型',
  Newest: '最新',
  Label: '标签',
  Reviews: '审核',
  Assignee: '负责人',
  'ProTip!': '小提示！',
  'What’s not been updated in a month:': '如果一个月内没有更新：',
  'Close navigation menu': '关闭导航菜单',
  'Global navigation menu': '全局导航菜单',
  Breadcrumbs: '面包屑导航',
  Repository: '仓库',
  Suggestions: '建议',
  'Filter by author': '按作者筛选',
  'Filter by labels': '按标签筛选',
  'Filter by projects': '按项目筛选',
  'Filter by milestones': '按里程碑筛选',
  'Filter by assignees': '按负责人筛选',
  'Filter by issue type': '按问题类型筛选',
  'Filter by label': '按标签筛选',
  'Filter by reviews': '按审核筛选',
  'Filter by assignee': '按负责人筛选',
  'Sort by Newest descending': '按最新降序排序',

  // ===== 项目 / Wiki / 安全 =====
  'No projects found': '未找到项目',
  'There are no projects linked to this repository.': '此仓库未关联任何项目。',
  'Repository projects': '仓库项目',
  'Recently updated': '最近更新',
  'Filter projects by state': '按状态筛选项目',
  'Search by name…': '按名称搜索…',
  'Clone this wiki locally': '在本地克隆此 Wiki',
  'Find a page or section…': '查找页面或章节…',
  'Find a page or section': '查找页面或章节',
  'Clone URL for this wiki': '此 Wiki 的克隆 URL',
  'Copy to clipboard': '复制到剪贴板',
  "There aren't any published security advisories": '尚未发布任何安全公告',
  Advisories: '安全公告',
  'Security Advisories': '安全公告',
  "View information about security vulnerabilities from this repository's maintainers.":
    '查看此仓库维护者提供的安全漏洞信息。',

  // ===== 洞察（Pulse 等） =====
  Pulse: '脉冲',
  Contributors: '贡献者',
  'Community standards': '社区准则',
  'Code frequency': '代码频率',
  'Dependency graph': '依赖关系图',
  Network: '网络',
  'Period:': '周期：',
  'Active pull requests': '活跃拉取请求',
  'Active issues': '活跃问题',
  'Merged pull requests': '已合并拉取请求',
  'New issues': '新问题',
  'Open pull requests': '打开的拉取请求',
  'Closed issues': '已关闭问题',
  Summary: '摘要',
  'Top committers': '提交排行',
  additions: '新增',
  deletions: '删除',
  'have changed and there have been': '有变更，并有',
  'Excluding merges,': '排除合并后，',
  'has pushed': '已推送',
  'to all branches.': '至所有分支。',
  'Insights:': '洞察：',
  'releases published': '已发布发行版本',
  'View as data table, Chart': '以数据表查看，图表',
  'End of interactive chart.': '交互式图表结束。',
  person: '人',

  // ===== 提交 =====
  'Commit changes': '提交更改',
  'Commit directly to the main branch.': '直接提交到 main 分支。',
  'Create a new branch for this commit and start a pull request.':
    '为此提交创建一个新分支并开始拉取请求。',
  'Learn more about pull requests.': '了解更多关于拉取请求的信息。',
  'Propose new file': '提议新文件',
  'Propose changes': '提议更改',
  Commit: '提交',
  Commits: '提交',
  'Commit history': '提交历史',
  'Recent commits': '最近提交',
};

/**
 * 拉取请求相关翻译
 * @file src/dictionaries/common/pr.js
 */

const prDictionary = {
  // ===== 拉取请求 =====
  'Create pull request': '创建拉取请求',
  'Draft pull request': '草稿拉取请求',
  'Create draft pull request': '创建草稿拉取请求',
  'Pull request': '拉取请求',
  'Open a pull request': '创建拉取请求',
  'Compare changes': '比较更改',
  'Choose a branch': '选择分支',
  'base:': '基础分支:',
  'compare:': '比较分支:',
  'Ability to merge': '合并能力',
  'This branch has no conflicts with the base branch': '此分支与基础分支没有冲突',
  'This branch has conflicts that must be resolved': '此分支有必须解决的冲突',
  'Resolve conflicts': '解决冲突',
  'Merging can be performed automatically.': '可以自动执行合并。',
  'Merge pull request': '合并拉取请求',
  'Squash and merge': '压缩并合并',
  'Rebase and merge': '变基并合并',
  'Create merge commit': '创建合并提交',
  'Confirm merge': '确认合并',
  'Restore branch': '恢复分支',

  // ===== PR 审查 =====
  Conversation: '对话',
  'Files changed': '文件已更改',
  Checks: '检查',
  'Review required': '需要审查',
  Write: '写入',
  'Leave a comment': '发表评论',
  'Write a review': '撰写审查意见',
  'Suggest a change': '建议更改',
  'Attach files by dragging & dropping, selecting or pasting them.':
    '通过拖放、选择或粘贴来附加文件。',
  'Styling with Markdown is supported': '支持 Markdown 样式',
  'Start a review': '开始审查',
  'Add your review': '添加您的审查',
  'Submit review': '提交审查',
  Approve: '批准',
  'Request changes': '请求更改',
  Comment: '评论',
  Approved: '已批准',
  'Changes requested': '已请求更改',
  Commented: '已评论',
  'Pending review': '待审查',
  'Review has been dismissed': '审查已被驳回',

  // ===== 拉取请求列表与筛选 =====
  'New pull request': '新建拉取请求',
  'Search pull requests': '搜索拉取请求',
  descending: '降序',
  'Pull request filters': '拉取请求筛选器',
  'Pull requests display density': '拉取请求显示密度',
  'No pull requests matched your search': '没有与搜索匹配的拉取请求',
  'Learn more about searching and filtering pull requests.': '详细了解搜索和筛选拉取请求。',
};

/**
 * 问题与标签相关翻译
 * @file src/dictionaries/common/issue.js
 */

const issueDictionary = {
  // ===== 问题 =====
  'New issue': '新建问题',
  'Open a blank issue': '开启空白问题',
  'Get started': '开始',
  'Submit new issue': '提交新问题',
  Title: '标题',
  'Add title': '添加标题',
  Body: '正文',
  'Add body': '添加正文',
  Assignees: '负责人',
  Labels: '标签',
  Milestone: '里程碑',
  'No milestone': '无里程碑',
  'No assignees': '无负责人',
  'No labels': '无标签',
  'Nobody assigned': '未分配',
  'Add labels': '添加标签',
  'Set milestone': '设置里程碑',
  'Set assignees': '设置负责人',
  'Set project': '设置项目',

  // ===== 问题状态 =====
  Open: '打开',
  Closed: '已关闭',
  'Closed as completed': '已关闭（已完成）',
  'Closed as not planned': '已关闭（未计划）',
  'Close issue': '关闭问题',
  'Close as completed': '标记为已完成',
  'Close as not planned': '标记为未计划',
  'Reopen issue': '重新打开问题',
  'Edit issue': '编辑问题',
  'Delete issue': '删除问题',
  'Transfer issue': '转移问题',
  'Pin issue': '置顶问题',
  'Unpin issue': '取消置顶问题',
  'Lock conversation': '锁定对话',
  'Unlock conversation': '解锁对话',

  // ===== 问题列表与筛选 =====
  'Search issues': '搜索问题',
  'Issue filters': '问题筛选器',
  'Issue list controls': '问题列表控件',
  'Issues sidebar navigation': '问题侧边栏导航',
  'Issues display density': '问题显示密度',
  'Filter issues by state': '按状态筛选问题',
  'No results matched your search': '没有与搜索匹配的结果',
  'Try a different search query.': '请尝试其他搜索查询。',
  'Learn more about searching and filtering': '详细了解搜索和筛选',
  'Learn more about searching and filtering issues and pull requests.':
    '详细了解搜索和筛选问题与拉取请求。',
  'issues and pull requests': '问题和拉取请求',

  // ===== 标签类型 =====
  bug: '错误',
  documentation: '文档',
  duplicate: '重复',
  enhancement: '增强',
  'good first issue': '适合新手',
  'help wanted': '需要帮助',
  invalid: '无效',
  question: '问题',
  wontfix: '不予修复',
};

/**
 * 杂项词典 — 组织 / 探索 / 通知 / 页脚 / 提示信息
 * @file src/dictionaries/common/miscOrganization.js
 */

const miscOrganizationDictionary = {
  // ===== 组织和团队 =====
  Organization: '组织',
  People: '人员',
  Teams: '团队',
  Repositories: '仓库',
  Members: '成员',
  'Outside collaborators': '外部协作者',
  'Pending invitations': '待处理邀请',
  'Invite member': '邀请成员',
  'Invite outside collaborator': '邀请外部协作者',

  // ===== 探索页面 =====
  Trending: '趋势',
  Collections: '收藏集',
  'Trending repositories': '趋势仓库',
  'Trending developers': '趋势开发者',
  'Explore repositories': '探索仓库',

  // ===== 通知 =====
  Notifications: '通知',
  'Mark all as read': '全部标记为已读',
  'Mark as read': '标记为已读',
  'Mark as unread': '标记为未读',
  Unread: '未读',
  Read: '读取',
  'All notifications': '所有通知',
  Watching: '关注中',
  Participating: '参与中',
  Done: '完成',
  'No new notifications': '没有新通知',

  // ===== 页脚 =====
  Terms: '条款',
  Privacy: '隐私',
  Docs: '文档',
  'Manage cookies': '管理 Cookie',
  'Do not share my personal information': '不要分享我的个人信息',
  About: '关于',
  API: 'API',
  Training: '培训',
  Shop: '商店',

  // ===== 功能预览（Feature preview） =====
  'Get early access to new features and give feedback': '抢先体验新功能并提供反馈',
  'Help us improve this and make your experience even better.':
    '帮助我们改进，让您的体验更上一层楼。',
  'Give feedback': '提供反馈',
  Enabled: '已启用',
  Disabled: '已禁用',
  Enable: '启用',
  Disable: '禁用',
  'Learn more': '了解更多',
  BETA: '测试版',
  On: '开启',
  Off: '关闭',
  'Colorblind themes': '色盲主题',
  'Colorblind theme': '色盲主题',
  'Organization Custom Instructions': '组织自定义指令',
  'Rich Jupyter Notebook Diffs': '丰富的 Jupyter Notebook 差异',
  'New Issue Timeline': '新问题时间线',
  'New Pull Requests Overview': '新拉取请求概览',
  'New Files Changed Experience': '新文件更改体验',
  'Pull Request Artifacts': '拉取请求产物',
  'New Files Changed Perf Experiment': '新文件更改性能实验',
  'New Repository Pull Requests Dashboard': '新仓库拉取请求仪表板',
  'Slash Commands': '斜杠命令',
  'Light Protanopia & Deuteranopia': '浅色红色盲与绿色盲',
  'Dark Protanopia & Deuteranopia': '深色红色盲与绿色盲',
  'Light Tritanopia': '浅色蓝色盲',
  'Dark Tritanopia': '深色蓝色盲',
  'Varying by gender and geography, color blindness can affect on average 8% of men and up to 0.5% of women. Our previous colorblind theme has been split into two new themes:':
    '受性别和地域影响，色盲平均可影响 8% 的男性和多达 0.5% 的女性。我们之前的色盲主题已拆分为两个新主题：',
  'Light/dark Protanopia & Deuteranopia for red/green color blindness.':
    '浅色/深色红色盲与绿色盲主题，适用于红绿色盲。',
  'Light/dark Tritanopia for blue/yellow color blindness.': '浅色/深色蓝色盲主题，适用于蓝黄色盲。',

  // ===== 提示信息 =====
  'You signed in with another tab or window. Reload to refresh your session.':
    '您已在另一个标签页或窗口中登录。请重新加载以刷新您的会话。',
  'You signed out in another tab or window. Reload to refresh your session.':
    '您已在另一个标签页或窗口中登出。请重新加载以刷新您的会话。',
  Reload: '重新加载',
  'Dismiss alert': '关闭警告',
  "You can't perform that action at this time.": '您现在无法执行此操作。',
  'Uh oh!': '哎呀！',
  'There was an error while loading. Please reload this page.':
    '加载时发生错误。请重新加载此页面。',
  'Please reload this page': '请重新加载此页面',
  "You're all set!": '一切就绪！',
  'The repository has been created.': '仓库已创建。',
  'The file has been added.': '文件已添加。',
  'The file has been updated.': '文件已更新。',
  'The file has been deleted.': '文件已删除。',
  'The pull request has been created.': '拉取请求已创建。',
  'The issue has been created.': '问题已创建。',
  'The comment has been added.': '评论已添加。',
  'The issue has been closed.': '问题已关闭。',
  'The issue has been reopened.': '问题已重新打开。',
  'The pull request has been closed.': '拉取请求已关闭。',
  'The pull request has been reopened.': '拉取请求已重新打开。',
  'The pull request has been merged.': '拉取请求已合并。',
  'The branch has been deleted.': '分支已删除。',
  'The branch has been restored.': '分支已恢复。',
  'Copied!': '已复制！',
};

/**
 * 杂项词典 — 空仓库提示 / 个人资料 / 首页 / 产品 / 企业 / 解决方案
 * @file src/dictionaries/common/miscMarketing.js
 */

const miscMarketingDictionary = {
  // ===== 空仓库提示 =====
  "Quick setup — if you've done this kind of thing before": '快速设置 — 如果您之前做过这种事',
  'Get started by creating a new file or uploading an existing file. We recommend every repository include a README, LICENSE, and .gitignore.':
    '通过创建新文件或上传现有文件开始。我们建议每个仓库都包含 README、LICENSE 和 .gitignore。',
  '…or create a new repository on the command line': '…或在命令行上创建新仓库',
  '…or push an existing repository from the command line': '…或从命令行推送现有仓库',
  '…or import code from another repository': '…或从另一个仓库导入代码',
  'You can initialize this repository with code from a Subversion, Mercurial, or TFS project.':
    '您可以使用 Subversion、Mercurial 或 TFS 项目的代码初始化此仓库。',
  'Import code': '导入代码',

  // ===== 个人资料 =====
  Overview: '概览',
  Stars: '星标',
  Followers: '关注者',
  Following: '关注中',
  Achievements: '成就',
  Pinned: '置顶',
  'Contribution settings': '贡献设置',
  'Contribution activity': '贡献活动',
  'Yearly contributions': '年度贡献',
  'Contribution graph': '贡献图',
  'Customize your pins': '自定义固定项',
  'Pinned Loading': '置顶内容加载中',
  // 贡献日历/活动时间线的无障碍与表头文本
  'Day of Week': '星期',
  January: '1 月',
  Jan: '1 月',
  February: '2 月',
  Feb: '2 月',
  March: '3 月',
  Mar: '3 月',
  April: '4 月',
  Apr: '4 月',
  May: '5 月',
  June: '6 月',
  Jun: '6 月',
  July: '7 月',
  Jul: '7 月',
  August: '8 月',
  Aug: '8 月',
  September: '9 月',
  Sep: '9 月',
  October: '10 月',
  Oct: '10 月',
  November: '11 月',
  Nov: '11 月',
  December: '12 月',
  Dec: '12 月',
  Sunday: '星期日',
  Sun: '星期日',
  Monday: '星期一',
  Mon: '星期一',
  Tuesday: '星期二',
  Tue: '星期二',
  Wednesday: '星期三',
  Wed: '星期三',
  Thursday: '星期四',
  Thu: '星期四',
  Friday: '星期五',
  Fri: '星期五',
  Saturday: '星期六',
  Sat: '星期六',

  // ===== GitHub 首页 =====
  'The future of building happens together': '共同构建未来',
  'Try GitHub Copilot': '尝试 GitHub Copilot',
  'GitHub features': 'GitHub 功能',
  'GitHub customers': 'GitHub 客户',
  'Accelerate your entire workflow': '加速您的工作流程',
  'Automate your path to production': '自动化您的生产之路',
  'Code instantly from anywhere': '随时随地即时编写代码',
  'Keep momentum on the go': '随时保持动力',
  'Shape your toolchain': '塑造您的工具链',
  'Built-in application security where found means fixed': '内置应用安全，发现即修复',
  'Work together, achieve more': '协作共进',
  'Millions of developers and businesses call GitHub home': '数百万开发者与业务选择 GitHub',
  Technology: '科技',
  Automotive: '汽车',
  'Figma streamlines development and strengthens security': 'Figma 简化开发并加强安全',
  'Mercedes-Benz standardizes source code and automates onboarding':
    '梅赛德斯-奔驰标准化源代码并自动化入职流程',
  'Mercado Libre cuts coding time by 50%': 'Mercado Libre 将编码时间缩短 50%',

  // ===== 产品特性 =====
  'Automate any workflow': '自动化任何工作流',
  Packages: '包',
  'Host and manage packages': '托管和管理包',
  'Find and fix vulnerabilities': '查找和修复漏洞',
  'Instant dev environments': '即时开发环境',
  Copilot: 'Copilot',
  'Write better code with AI': '用 AI 写出更好的代码',
  'Manage code changes': '管理代码变更',
  'Plan and track work': '计划和跟踪工作',
  'Collaborate outside of code': '代码外的协作',

  // ===== 企业版 =====
  'AI-powered developer platform': '人工智能驱动的开发者平台',
  'Enterprise-grade AI features': '企业级人工智能功能',
  'Enterprise-grade 24/7 support': '企业级 24/7 支持',

  // ===== 解决方案 =====

  // ===== 未登录营销顶栏 =====
  Products: '产品',
  Developers: '开发者',
  Businesses: '企业',
  Resources: '资源',

  // ===== 个人资料页操作与本地时间 =====
  Follow: '关注',
  'Block or report user': '屏蔽或举报用户',
  'Block user': '屏蔽用户',
  'same time': '同一时间',

  // ===== 无障碍属性（aria-label / title，仅精确命中） =====
  'Search or jump to, type / to search': '搜索或跳转，输入 / 即可搜索',
  'User profile': '用户资料',
  Global: '全局',
  Homepage: '主页',
  'GitHub Homepage': 'GitHub 主页',
  Pagination: '分页',
  'Close menu': '关闭菜单',
  'Dismiss error': '关闭错误提示',
  '(opens in a new tab)': '（在新标签页中打开）',

  // ===== 仓库列表分页 =====
  'Previous page': '上一页',
  Next: '下一页',

  // ===== MCP =====
};

/**
 * 杂项词典 — 通用操作按钮 / 状态 / 仓库信息
 * @file src/dictionaries/common/miscActions.js
 */

const miscActionsDictionary = {
  // ===== 保存按钮 =====
  Save: '保存',
  Edit: '编辑',
  Delete: '删除',
  Create: '创建',
  Update: '更新',
  Submit: '提交',
  Confirm: '确认',
  Close: '关闭',
  'Save changes': '保存更改',
  'Cancel changes': '取消更改',

  // ===== 状态 =====
  Success: '成功',
  Failure: '失败',
  Error: '错误',
  Pending: '待定',
  'In progress': '进行中',
  Queued: '排队中',
  Running: '运行中',
  Completed: '已完成',
  Skipped: '已跳过',
  Cancelled: '已取消',
  'Action required': '需要操作',
  Waiting: '等待中',
  'On hold': '暂停',

  // ===== 错误提示 =====
  // 页面把 "Uh oh!" 与后续说明作为一整串文本渲染（中间带缩进换行），
  // 需按整串匹配，单行版本另有词条覆盖
  'Uh oh!\n\n              There was an error while loading. Please reload this page.':
    '哎呀！\n\n              加载时发生错误。请重新加载此页面。',

  // ===== Actions 工作流 =====
  'All workflows': '所有工作流',
  Workflows: '工作流',
  Management: '管理',
  Caches: '缓存',
  Deployments: '部署',
  Lockfile: '锁文件',
  'Showing runs from all workflows': '显示所有工作流的运行记录',
  'Workflow runs': '工作流运行',
  Workflow: '工作流',
  Event: '事件',
  Actor: '操作者',
  pushed: '推送了',
  'Search runs': '搜索运行记录',
  'Filter workflow runs': '筛选工作流运行',
  'Workflow run filters': '工作流运行筛选器',
  'Workflow runs results': '工作流运行结果',
  'completed successfully:': '已成功完成：',
  'failed:': '失败：',

  // ===== 其他常见文本 =====
  'About this repository': '关于此仓库',
  Readme: 'README',
  License: '许可证',
  Contributing: '贡献指南',
  'Code of conduct': '行为准则',
  'Security policy': '安全政策',
  Website: '网站',
  Languages: '语言',
  'View license': '查看许可证',
  'View documentation': '查看文档',
  Contribute: '贡献',
  'Report a bug': '报告问题',
  'Request a feature': '请求功能',
  'Get help': '获取帮助',
  Sponsor: '赞助',
  Sponsors: '赞助者',
  'Sponsor this project': '赞助此项目',
  'Become a sponsor': '成为赞助者',
  'View sponsors': '查看赞助者',
  // 设置页等表单的通用动作与验证状态
  Remove: '移除',
  Add: '添加',
  Change: '更改',
  Back: '返回',
  Dismiss: '忽略',
  Reply: '回复',
  Verified: '已验证',
  Unverified: '未验证',
  // 加载态与骨架屏读屏文本
  Loading: '加载中',
};

/**
 * 杂项词典 — 仓库页 / 文件页 / Issues / Pull requests 列表补充
 * @file src/dictionaries/common/repoUi.js
 */

const repoUiDictionary = {
  // ===== 仓库首页 / 文件页 =====
  'Latest commit': '最新提交',
  'Folders and files': '文件夹和文件',
  'Last commit message': '上次提交信息',
  'Last commit date': '上次提交时间',
  Activity: '活动',
  Watchers: '关注者',
  'Report repository': '报告仓库',
  Latest: '最新',
  'This path skips through empty directories': '此路径跳过空目录',
  'You must be signed in to fork a repository': '您必须登录才能复刻仓库',
  'You must be signed in to star a repository': '您必须登录才能为仓库加星标',
  'Open pull request': '打开拉取请求',

  // ===== 个人页贡献活动里的动作句 =====
  'Created a pull request in': '在以下仓库创建了拉取请求：',
  'Created an issue in': '在以下仓库创建了问题：',

  // ===== Issues / Pull requests 列表与侧栏 =====
  Attachments: '附件',
  Dependencies: '依赖项',
  Bot: '机器人',
  Contributor: '贡献者',
  Collaborator: '协作者',
  Member: '成员',
  Backlog: '待办',
  Active: '活跃',
  'Drag and drop pinned issues list': '拖放以重新排序固定的问题列表',
  opened: '打开了',
  'In review': '审核中',
  Draft: '草稿',
  'Copy code to clipboard': '复制代码到剪贴板',
  'Sort by': '排序方式',
  results: '条结果',
  'Merged pull request': '已合并的拉取请求',
  'Closed pull request': '已关闭的拉取请求',

  // ===== 洞察（Pulse）/ 安全公告页 =====
  'Interactive chart': '交互式图表',
  'Top committers. Interactive chart.': '提交排行。交互式图表。',
  'Available filters': '可用筛选器',
  'Clear filters': '清除筛选器',
  'Filter advisories': '筛选安全公告',

  // ===== 404 页 =====
  'Find code, projects, and people on GitHub:': '在 GitHub 上查找代码、项目和用户：',
};

/**
 * 杂项词典 — 个人主页贡献活动补充
 * @file src/dictionaries/common/profileActivity.js
 */

const profileActivityDictionary = {
  'Skip to contributions year list': '跳到贡献年份列表',
  'lines changed': '变更行数',
};

/**
 * 杂项词典 — 营销页通用导航 / 页脚 / 订阅区块
 * @file src/dictionaries/common/marketingFooter.js
 */

const marketingFooterDictionary = {
  // ===== 页脚通用链接 =====
  'Site-wide Links': '全站链接',
  'The developer newsletter': '开发者新闻简报',
  'Get tips, technical guides, and best practices. Twice a month. Right in your inbox':
    '获取提示、技术指南和最佳实践。每月两次，直接发送到您的收件箱',
  Subscribe: '订阅',
  Team: '团队',
  Roadmap: '路线图',
  'Compare GitHub': '对比 GitHub',
  'Developer API': '开发者 API',
  Education: '教育',
  Integrations: '集成',
  'Build with Copilot': '使用 Copilot 构建',
  Support: '支持',
  'Professional Services': '专业服务',
  Sitemap: '网站地图',
  'Why GitHub': '为什么选择 GitHub',
  Careers: '职业机会',
  Inclusion: '包容性',
  Partners: '合作伙伴',
  'Social Impact': '社会影响',
  'What is Git': '什么是 Git',

  // ===== 社交媒体与语言选择 =====
  'GitHub on LinkedIn': 'GitHub 在 LinkedIn',
  'GitHub on Instagram': 'GitHub 在 Instagram',
  'GitHub on YouTube': 'GitHub 在 YouTube',
  'GitHub on X': 'GitHub 在 X',
  'GitHub on TikTok': 'GitHub 在 TikTok',
  'GitHub on Twitch': 'GitHub 在 Twitch',
  "GitHub's organization on GitHub": 'GitHub 在 GitHub 上的组织',
  English: '英语',
  'English - Select language': '英语 - 选择语言',
  'Go to GitHub homepage': '前往 GitHub 首页',
  'Legal and Resource Links': '法律与资源链接',
  "GitHub's Social Media Links": 'GitHub 社交媒体链接',
  'GitHub’s organization on GitHub': 'GitHub 在 GitHub 上的组织',
};

/**
 * Explore 页面翻译词典
 * @file explore.js
 * @version 1.9.21
 * @date 2026-06-10
 * @author Sut
 * @description 包含 GitHub Explore 页面的翻译词典
 */

const exploreDictionary = {
  'Sign in\n          \n              \n    \n        \n    \n\nAppearance settings':
    '登录\n          \n              \n    \n        \n    \n\n外观设置',
  'Appearance settings': '外观设置',
  'Actions\n\n        \n\n        Automate any workflow':
    'Actions\n\n        \n\n        自动化任何工作流',
  'Codespaces\n\n        \n\n        Instant dev environments':
    'Codespaces\n\n        \n\n        即时开发环境',
  'Issues\n\n        \n\n        Plan and track work':
    'Issues\n\n        \n\n        计划和跟踪工作',
  'Code Review\n\n        \n\n        Manage code changes':
    '代码审查\n\n        \n\n        管理代码变更',
  'Code Review': '代码审查',
  'Discussions\n\n        \n\n        Collaborate outside of code':
    '讨论\n\n        \n\n        代码外的协作',
  'Code Search\n\n        \n\n        Find more, search less':
    '代码搜索\n\n        \n\n        查找更多，搜索更少',
  'Code Search': '代码搜索',
  Blog: '博客',
  'MCP Registry': 'MCP 注册表',
  'View all features': '查看全部功能',
  'By company size': '按公司规模',
  'Small and medium teams': '中小型团队',
  'By use case': '按使用场景',
  'App Modernization': '应用现代化',
  DevOps: '开发运维',
  'CI/CD': '持续集成/持续部署',
  'View all use cases': '查看全部使用场景',
  'By industry': '按行业',
  'Financial services': '金融服务',
  'View all industries': '查看全部行业',
  'View all solutions': '查看全部解决方案',
  Topics: '主题',
  AI: '人工智能',
  'Software Development': '软件开发',
  'View all': '查看全部',
  'Learning Pathways': '学习路径',
  'Events & Webinars': '活动与网络研讨会',
  'Ebooks & Whitepapers': '电子书与白皮书',
  'Customer Stories': '客户案例',
  'Executive Insights': '高管见解',
  'Open Source': '开源',
  'The ReadME Project': 'ReadME 项目',
  'Enterprise platform\n\n        \n\n        AI-powered developer platform':
    '企业平台\n\n        \n\n        人工智能驱动的开发者平台',
  'Enterprise platform': '企业平台',
  'Available add-ons': '可用附加组件',
  'Copilot for business\n\n        \n\n        Enterprise-grade AI features':
    '商业版 Copilot\n\n        \n\n        企业级人工智能功能',
  'Copilot for business': '商业版 Copilot',
  'Premium Support\n\n        \n\n        Enterprise-grade 24/7 support':
    '高级支持\n\n        \n\n        企业级 24/7 支持',
  'Premium Support': '高级支持',
  Pricing: '价格',
  'Cancel\n\n              Submit feedback': '取消\n\n              提交反馈',
  Cancel: '取消',
  'Saved searches\n      \n        Use saved searches to filter your results more quickly':
    '已保存的搜索\n      \n        使用已保存的搜索更快地筛选结果',
  'Cancel\n\n              Create saved search': '取消\n\n              创建已保存的搜索',
  Events: '活动',
  'Collections\n    Curated lists and insight into burgeoning industries, topics, and communities.':
    '收藏集\n    精选列表和对新兴行业、主题和社区的洞察。',
  'Curated lists and insight into burgeoning industries, topics, and communities.':
    '精选列表和对新兴行业、主题和社区的洞察。',
  'Pixel Art Tools': '像素艺术工具',
  'Learn to Code\n    Resources to help people learn to code':
    '学习编程\n    帮助人们学习编程的资源',
  'Learn to Code': '学习编程',
  'Resources to help people learn to code': '帮助人们学习编程的资源',
  '#\n    Game Engines\n    Frameworks for building games across multiple platforms.':
    '#\n    游戏引擎\n    用于跨平台构建游戏的框架。',
  'Game Engines': '游戏引擎',
  'Frameworks for building games across multiple platforms.': '用于跨平台构建游戏的框架。',
  'How to choose (and contribute to) your first open source project':
    '如何选择（并贡献于）您的第一个开源项目',
  'Clean code linters': '代码整洁检查工具',
  'Open journalism': '开放新闻业',
  'Design essentials': '设计基础',
  '#\n    \n\n    \n      Music\n      Drop the code bass with these musically themed repositories.':
    '#\n    \n\n    \n      音乐\n      用这些音乐主题的仓库释放代码节奏。',
  'Music\n      Drop the code bass with these musically themed repositories.':
    '音乐\n      用这些音乐主题的仓库释放代码节奏。',
  Music: '音乐',
  'Government apps': '政府应用',
  'DevOps tools': 'DevOps 工具',
  'Front-end JavaScript frameworks': '前端 JavaScript 框架',
  'Hacking Minecraft': 'Minecraft 黑客技术',
  'JavaScript Game Engines': 'JavaScript 游戏引擎',
  'Learn to Code\n      Resources to help people learn to code':
    '学习编程\n      帮助人们学习编程的资源',
  'Getting started with machine learning': '机器学习入门',
  'Made in Africa': '非洲制造',
  'Net neutrality\n      Software, research, and organizations protecting the free and open internet.':
    '网络中立性\n      保护自由开放互联网的软件、研究和组织。',
  'Net neutrality': '网络中立性',
  'Open data': '开放数据',
  'Open source organizations\n      A showcase of organizations showcasing their open source projects.':
    '开源组织\n      展示开源项目的组织展示。',
  'Open source organizations': '开源组织',
  'Software productivity tools': '软件生产力工具',
  'Load more…': '加载更多…',
  Footer: '页脚',
  'Footer navigation': '页脚导航',
  Status: '状态',
  Contact: '联系',
  'The Download': 'The Download',
  'Get the latest developer and open source news': '获取最新的开发者和开源新闻',
  'Trending repository': '热门仓库',
  'juspay          /\n          hyperswitch': 'juspay          /\n          hyperswitch',
  juspay: 'juspay',
  'Star\n          35.6k': '星标\n          35.6k',
  '35.6k': '35.6k',
  'An open source payments switch written in Rust to make payments fast, reliable and affordable':
    '一个用 Rust 编写的开源支付交换机，使支付变得快速、可靠且经济实惠',
  rust: 'rust',
  redis: 'redis',
  'open-source': '开源',
  finance: '金融',
  sdk: 'SDK',
  'high-performance': '高性能',
  'beginner-friendly': '对初学者友好',
  'works-with-react': '兼容 React',
  'Updated\n            Oct 4, 2025': '更新于\n            2025年10月4日',

  // ===== Explore / Trending / Topics 列表补充 =====
  "Here's what's popular on GitHub today": '以下是今天 GitHub 上的热门内容',
  'Popular topic': '热门话题',
  'Popular topics': '热门话题',
  'Browse popular topics on GitHub': '在 GitHub 上浏览热门话题',
  'All featured topics': '所有精选话题',
  'Collection recommended by GitHub': 'GitHub 推荐的合集',
  'This recommendation was created by GitHub staff': '此推荐由 GitHub 员工创建',
  'This recommendation was generated by GitHub computers': '此推荐由 GitHub 计算机生成',
  'See more trending developers': '查看更多趋势开发者',
  'Explore navigation': '探索导航',
  'See what the GitHub community is most excited about today': '看看 GitHub 社区今天最关注的内容',
  'Date range': '日期范围',
  'Built by': '构建者',
  Any: '不限',
  'Spoken language:': '口语语言：',
  'Language:': '语言：',
  'Filter spoken languages': '筛选口语语言',
  'Filter languages': '筛选语言',
  'Type or choose a spoken language': '输入或选择口语语言',
  'Type or choose a language': '输入或选择语言',
};

/**
 * Marketplace 页面翻译词典
 * @file src/dictionaries/marketplace.js
 */

const marketplaceDictionary = {
  // ===== 列表与分类 =====
  'Enhance your workflow with extensions': '使用扩展增强您的工作流程',
  'Tools from the community and partners to simplify tasks and automate processes':
    '来自社区和合作伙伴的工具，用于简化任务和自动化流程',
  'Search Marketplace': '搜索应用市场',
  App: '应用',
  Apps: '应用',
  Featured: '精选',
  Recommended: '推荐',
  'Recently added': '最近添加',
  'Marketplace categories': '应用市场分类',
  'Marketplace navigation': '应用市场导航',
  'View recommended or recent marketplace listings navigation': '查看推荐或最近的应用市场列表导航',

  // ===== 分类与列表补充 =====
  'All apps': '所有应用',
  'Agent apps': '智能体应用',
  'AI Assisted': 'AI 辅助',
  'API management': 'API 管理',
  'Backup Utilities': '备份工具',
  Chat: '聊天',
  'Code Scanning Ready': '支持代码扫描',
  'Container CI': '容器 CI',
  'Continuous integration': '持续集成',
  'Dependency management': '依赖项管理',
  Deployment: '部署',
  'Deployment Protection Rules': '部署保护规则',
  'Desktop tools': '桌面工具',
  IDEs: 'IDE',
  Learning: '学习',
  Localization: '本地化',
  Mobile: '移动端',
  'Mobile CI': '移动端 CI',
  Monitoring: '监控',
  'Open Source management': '开源管理',
  Publishing: '发布',
  Reporting: '报告',
  Sustainability: '可持续发展',
  Testing: '测试',
  'Time tracking': '时间跟踪',
  Utilities: '实用工具',
  'All actions': '所有操作',
  'Game CI': '游戏 CI',
  'Search for apps and actions': '搜索应用和操作',
  'View recommended or recent marketplace listings': '查看推荐或最近的应用市场列表',
};

/**
 * docs.github.com 文档站导航词典
 * @file src/dictionaries/docsSite.js
 */

const docsSiteDictionary = {
  // ===== 顶部与语言切换 =====
  'Skip to main content': '跳到主要内容',
  'This article is also available in': '本文还提供以下语言版本：',
  'Simplified Chinese': '简体中文',
  'Github Home': 'GitHub 首页',
  'Docs home': '文档首页',
  'Header logo and title': '页眉徽标与标题',
  'Search or ask Copilot': '搜索或询问 Copilot',
  'Search for anything': '搜索任何内容',
  'Select language: current language is English': '选择语言：当前语言为英语',

  // ===== 文档导航分类 =====
  'All docs': '所有文档',
  Migrations: '迁移',
  Authentication: '身份验证',
  'Site policy': '站点政策',
  'Collaborative coding': '协作编码',
  Tutorials: '教程',
  'GitHub Copilot Cookbook': 'GitHub Copilot 手册',
  'Customization library': '自定义库',
  'Secure your secrets': '保护您的机密信息',
  'Find and fix code vulnerabilities': '查找并修复代码漏洞',
  'Secure your supply chain': '保护您的供应链',
  'Maintain quality code': '维护代码质量',
  'Secure at scale': '大规模安全保障',
  'Client apps': '客户端应用',
  'Project management': '项目管理',
  'Enterprise and teams': '企业和团队',
  'Enterprise onboarding': '企业入门',
  'Enterprise administrators': '企业管理员',
  'Building communities': '构建社区',
  'GitHub Education': 'GitHub 教育',
  'GitHub for Nonprofits': 'GitHub 非营利组织',
  'GitHub Support': 'GitHub 支持',
  'CodeQL query writing': '编写 CodeQL 查询',
  'GitHub Well-Architected': 'GitHub 良好架构',

  // ===== 文档底部反馈 =====
  'Was this Doc helpful': '本文档对您有帮助吗？',
  Yes: '是',
  No: '否',
  'Make a contribution': '做出贡献',
  'Still need help': '仍需要帮助？',
  'Ask the GitHub community': '向 GitHub 社区提问',
  'Expert services': '专家服务',

  // ===== 文档站导航与搜索补充 =====
  'Search Docs': '搜索文档',
  'Search for anything...': '搜索任何内容...',
  Menu: '菜单',
  'Markdown version': 'Markdown 版本',
  'Metadata + markdown in JSON format': 'JSON 格式的元数据 + Markdown',
  'LLM-friendly index of all GitHub Docs content': '适用于 LLM 的全部 GitHub 文档内容索引',
  '(external site)': '（外部站点）',
  'Account and profile': '账户和资料',
  'Subscriptions & notifications': '订阅和通知',
  'Billing and payments': '账单和支付',
  'GitHub Discussions': 'GitHub 讨论',
  'Search on GitHub': '在 GitHub 上搜索',
  'Contribute to GitHub Docs': '为 GitHub 文档做出贡献',
  'More docs': '更多文档',
  'Back to top': '返回顶部',
  'Help and support': '帮助和支持',
  'Help us make GitHub Docs great!': '帮助我们完善 GitHub 文档！',
  "All docs are open source. See something that's wrong or unclear? Submit a pull request.":
    '所有文档都是开源的。发现错误或不清楚之处？提交拉取请求。',
  'Contact support': '联系支持',
  'Free, Pro, & Team': '免费版、Pro 版和团队版',
};

/**
 * 营销页词典 — 首页 / Pricing / Copilot / Sponsors 通用文案
 * @file src/dictionaries/marketingPages.js
 */

const marketingPagesDictionary = {
  // ===== 首页与产品页 =====
  'Product walkthrough': '产品演示',
  'GitHub activity': 'GitHub 动态',
  'repositories created every minute': '每分钟创建的仓库',
  'pull requests merged each month': '每月合并的拉取请求',
  'developers building on GitHub': '在 GitHub 上构建的开发者',
  'Let Copilot handle the models': '让 Copilot 处理模型',
  'GitHub Platform': 'GitHub 平台',
  'Code Quality': '代码质量',
  'Code Security': '代码安全',
  'Secret Protection': '机密信息保护',
  "Whatever you're building, you can build it on GitHub":
    '无论您在构建什么，都可以在 GitHub 上实现',
  'What our customers say': '客户评价',
  'Companies using GitHub': '使用 GitHub 的公司',
  'Featured repositories': '精选仓库',
  'Built with GitHub': '使用 GitHub 构建',
  "Join the world's largest developer community": '加入全球最大的开发者社区',
  'Sign up for GitHub': '注册 GitHub',
  'Pause activity': '暂停动态',
  'Play video': '播放视频',
  'Pause animation': '暂停动画',
  'Software still starts with you': '软件仍由您开启',

  // ===== Sponsors / Pricing =====
  'Support the developers who power open source': '支持推动开源发展的开发者',
  'Given back to our maintainers': '回馈我们的维护者',
  'Regions supported globally': '全球支持的地区',
  'For maintainers': '面向维护者',
  'For sponsors': '面向赞助者',
  'See your top dependencies': '查看您的热门依赖项',
  'Get sponsored': '获得赞助',
  'Frequently Asked Questions': '常见问题',
  'Select your plan': '选择您的方案',

  // ===== 首页 / 营销页补充 =====
  'Product walkthrough chapters': '产品演示章节',
  'Pause the product walkthrough': '暂停产品演示',
  'GitHub Copilot desktop interface': 'GitHub Copilot 桌面界面',
  'Testimonial navigation': '客户评价导航',
  'Review changes': '审查更改',
  'Direct the fix': '指导修复',
  'Check the results': '检查结果',
  'Approve and merge': '批准并合并',
  'See it shipped': '查看发布',
  'Enter your email': '输入您的电子邮箱',
  'Start for free': '免费开始',
  'Start Enterprise free trial': '开始企业版免费试用',
  'See plans and pricing': '查看方案和定价',
  'Download GitHub Copilot app': '下载 GitHub Copilot 应用',
  'Copilot Fusion selects or combines models to balance quality, speed, and cost for the task.':
    'Copilot Fusion 会根据任务选择或组合模型，以平衡质量、速度和成本。',
  'Repository hosting, code review, and collaboration': '仓库托管、代码审查和协作',
  'AI coding agent for tasks, projects, and automated work':
    '用于任务、项目和自动化工作的 AI 编码智能体',
  'More ways to use GitHub': '更多使用 GitHub 的方式',
  'Quality analysis, fixes, and enforcement': '质量分析、修复和执行',
  'Vulnerability detection and response': '漏洞检测和响应',
  'Secret scanning and leak prevention': '机密信息扫描和泄露防护',
  'Cloud development environments': '云端开发环境',
  'public and open source repositories': '公共和开源仓库',
  "GitHub is one of the de facto tools that engineers want to use, and because of that, we don't have long, expensive onboarding periods or productivity gaps.":
    'GitHub 是工程师们想要使用的标准工具之一，因此我们没有漫长而昂贵的入职培训期，也不会出现生产力断层。',
  'Every project adds something new to the community. Explore what developers are building across GitHub, then create an account and contribute your own.':
    '每个项目都为社区带来新内容。探索开发者在 GitHub 上构建的作品，然后创建账户并贡献您自己的项目。',
  'How to manage cookie preferences': '如何管理 Cookie 偏好设置',
  'Privacy Statement': '隐私声明',
  'Third-Party Cookies': '第三方 Cookie',
  Accept: '接受',
  Reject: '拒绝',
  'All features': '所有功能',
  'Community Forum': '社区论坛',
  'What is Git?': '什么是 Git？',
};

/**
 * 营销页词典 — Pricing / Copilot 文案
 * @file src/dictionaries/pricingCopilot.js
 */

const pricingCopilotDictionary = {
  // ===== Pricing 方案与对比表 =====
  Includes: '包含',
  'Compare plans': '对比方案',
  'Start free for 30 days': '免费试用 30 天',
  'Try the Copilot-powered platform': '体验由 Copilot 驱动的平台',
  'The basics for individuals and organizations': '面向个人和组织的基础功能',
  'Create a free organization': '创建免费组织',
  'Unlimited public/private repositories': '无限公共/私有仓库',
  'Dependabot security and version updates': 'Dependabot 安全和版本更新',
  'Advanced collaboration for individuals and organizations': '面向个人和组织的高级协作',
  'Continue with Team': '继续使用团队版',
  'Everything from Free, plus:': '免费版的所有功能，外加：',
  'Everything from Team, plus:': '团队版的所有功能，外加：',
  'Everything in Free and:': '免费版的所有功能，外加：',
  'Everything in Pro and:': 'Pro 版的所有功能，外加：',
  'Everything in Pro+ and:': 'Pro+ 版的所有功能，外加：',
  'Access to GitHub Codespaces': '访问 GitHub 代码空间',
  'Repository rules': '仓库规则',
  'Multiple reviewers in pull requests': '拉取请求中的多位审核者',
  'Required reviewers': '必需的审核者',
  'Pages and Wikis': 'Pages 和 Wiki',
  'Environment deployment branches and secrets': '环境部署分支和机密信息',
  'Web-based support': '基于 Web 的支持',
  'AI-powered development, governed at enterprise scale': 'AI 驱动的开发，按企业规模治理',
  'Start a free trial': '开始免费试用',
  'Contact Sales': '联系销售',
  'GitHub Enterprise now includes access to GitHub Copilot.':
    'GitHub Enterprise 现已包含 GitHub Copilot 访问权限。',
  'GitHub Copilot access': 'GitHub Copilot 访问权限',
  'Agent governance': '智能体治理',
  'Data residency': '数据驻留',
  'Enterprise Managed Users': '企业托管用户',
  'User provisioning through SCIM': '通过 SCIM 配置用户',
  'Enterprise accounts to centrally manage multiple organizations':
    '企业账户，用于集中管理多个组织',
  'Environment protection rules': '环境保护规则',
  'Audit Log API': '审计日志 API',
  'SAML single sign-on': 'SAML 单点登录',
  'Advanced auditing': '高级审计',
  'Exclusive add-on': '专属附加组件',
  'Additional add-ons': '其他附加组件',
  'See pricing': '查看定价',
  'See pricing details': '查看定价详情',
  'Collapse all features': '折叠所有功能',
  'Join for free': '免费加入',
  'Show description': '显示说明',
  'Public repositories': '公共仓库',
  'Private repositories': '私有仓库',
  'Repository insights': '仓库洞察',
  'Automatic code review assignment': '自动代码审查分配',
  Collaboration: '协作',
  'Collaborators for private repositories': '私有仓库的协作者',
  'Organization and team management': '组织和团队管理',
  'Multiple issue assignees': '多个问题负责人',
  'Push protection': '推送保护',
  'Secret scanning': '机密信息扫描',
  'Provider patterns': '提供商模式',
  'For individuals': '面向个人',
  'For businesses': '面向企业',
  "What's included:": '包含内容：',
  'per user / month': '每位用户/月',
  'Unlimited code completion and next edit suggestions': '无限代码补全和下次编辑建议',
  'Audit logs': '审计日志',
  'Best value': '最超值',
  'Priority access to new models and features': '优先访问新模型和新功能',
  'Compare all plan features': '对比所有方案功能',
  'Responsible AI': '负责任的 AI',
  'Used by more than 90% of the Fortune 100': '《财富》100 强中超过 90% 在使用',
  'Pricing plans': '定价方案',

  // ===== Copilot 产品页 =====
  'What is GitHub Copilot?': '什么是 GitHub Copilot？',
  'See how it works': '查看工作原理',
  'Get GitHub Copilot': '获取 GitHub Copilot',
  'Extend Copilot': '扩展 Copilot',
  FAQ: '常见问题',
  'Use cases': '使用场景',
  Changelog: '更新日志',
  'See Copilot in action': '查看 Copilot 实际效果',
  'Copilot use cases': 'Copilot 使用场景',
  'Get the most out of GitHub Copilot': '充分利用 GitHub Copilot',
  'Start with your repository': '从您的仓库开始',
  'Add your instructions': '添加您的指令',
  'Connect your services': '连接您的服务',
  'Find more tools': '查看更多工具',
  'Get hands-on training with the Copilot App': '通过 Copilot 应用获得实操培训',
  Announcement: '公告',
  'Anchored navigation': '锚点导航',
  'Pause video': '暂停视频',
  'Open in IDE': '在 IDE 中打开',
  'GitHub Copilot App download options': 'GitHub Copilot 应用下载选项',
  'Copilot CLI install options': 'Copilot CLI 安装选项',
  'GitHub Copilot benchmarks': 'GitHub Copilot 基准测试',
  'Choose your model': '选择您的模型',
  'Add cloud or local models': '添加云端或本地模型',
  'Connect your models': '连接您的模型',
  'Add instructions or skills': '添加指令或技能',
  'Use repository context': '使用仓库上下文',
  'Discover tools': '发现工具',
  'Run tasks in parallel': '并行运行任务',
  'Continue work across surfaces': '跨平台继续工作',
  'Automate recurring work': '自动化重复工作',
  'Review local changes': '审查本地更改',
  'Review pull requests': '审查拉取请求',
  'Use the right model for each task': '为每项任务选择合适的模型',
  'Let Copilot choose': '让 Copilot 选择',
  'Start from an issue or pull request': '从问题或拉取请求开始',
  'Work with Copilot from task to merge': '使用 Copilot 完成从任务到合并的全过程',
  'Explore agent delegation': '探索智能体委派',
  'Explore Copilot surfaces': '探索 Copilot 使用界面',
  'Create an automation': '创建自动化',
  'Review a change': '审查更改',
  'See plans & pricing': '查看方案和定价',
};

/**
 * 营销页词典 — Pricing 功能对比与方案说明
 * @file src/dictionaries/pricingFeatures.js
 */

const pricingFeaturesDictionary = {
  'Multiple pull request assignees': '多个拉取请求负责人',
  'Provider notification': '提供商通知',
  'Validity checks': '有效性检查',
  'Not included': '未包含',
  Included: '已包含',
  'AI-detected secrets for alerts': '用于警报的 AI 检测机密信息',
  'AI-detected secrets in push protection': '推送保护中的 AI 检测机密信息',
  'Generic patterns': '通用模式',
  'Scan history API': '扫描历史 API',
  'Third party extensibility for code scanning alerts': '代码扫描警报的第三方扩展能力',
  'Contextual vulnerability intelligence and advice': '上下文漏洞情报与建议',
  'Dependency review action': '依赖项审查操作',
  'Dependabot custom auto-triage rules': 'Dependabot 自定义自动分诊规则',
  'Dependabot security updates with grouped updates': '带分组更新的 Dependabot 安全更新',
  'Dependabot version updates': 'Dependabot 版本更新',
  'Platform security and compliance': '平台安全与合规',
  SBOMs: 'SBOM',
  'Artifact attestations': '构件证明',
  'Role-based access control': '基于角色的访问控制',
  'Required 2FA': '强制双重身份验证',
  'Audit log': '审计日志',
  'Pre-receive hooks': '预接收钩子',
  'Invoice billing': '发票账单',
  'Self-hosted deployment': '自托管部署',
  'Usage-based': '按用量计费',
  'per user/month': '每位用户/月',
  "We get it, there's a lot you can do with GitHub. That's why we've packed all of it into a single risk-free trial that includes GitHub Enterprise, Copilot, and Advanced Security.":
    '我们明白，GitHub 能做的事情很多。因此我们将其全部整合到一次无风险的试用中，其中包含 GitHub Enterprise、Copilot 和 Advanced Security。',
  'Ensure your secrets stay secure. Mitigate risk associated with exposed secrets in your repositories, while preventing new leaks before they happen with push protection.':
    '确保您的机密信息安全无虞。降低仓库中机密信息泄露带来的风险，并通过推送保护在泄露发生前加以阻止。',
  'Find and fix vulnerabilities in your code before they reach production. Prioritize your Dependabot alerts with automated triage rules.':
    '在代码进入生产环境之前发现并修复漏洞。通过自动分诊规则确定 Dependabot 警报的优先级。',
  'With Premium, get a 30-minute SLA on Urgent tickets and 24/7 web and phone support via callback request. With Premium Plus, get everything in Premium, assigned Customer Reliability Engineer and more.':
    '使用 Premium，可享受紧急工单 30 分钟响应 SLA，以及通过回拨请求获得的 7×24 小时网络和电话支持。使用 Premium Plus，还可获得 Premium 的全部内容、专属客户可靠性工程师等。',
  'Get expert help for Enterprise Cloud and Enterprise—any hour your team needs it.':
    '为 Enterprise Cloud 和 Enterprise 获取专家协助——随时满足您团队的需求。',
  'Starting at $0.18 per hour of compute and $0.07 per GB of storage.':
    '计算资源每小时 0.18 美元起，存储每 GB 0.07 美元起。',
  'Run Copilot agent workflows in isolated, resumable cloud environments.':
    '在隔离且可恢复的云环境中运行 Copilot 智能体工作流。',
  '$5 per month for 50 GB bandwidth and 50 GB of storage.':
    '每月 5 美元，包含 50 GB 带宽和 50 GB 存储。',
  'Fix maintainability and reliability issues in pull requests, and enforce standards with rulesets.':
    '修复拉取请求中的可维护性和可靠性问题，并通过规则集强制执行标准。',
  'Find vulnerabilities with CodeQL and AI Scan, then assign alerts to Copilot to fix.':
    '使用 CodeQL 和 AI Scan 发现漏洞，然后将警报分配给 Copilot 进行修复。',
  'Grupo Boticário increases developer productivity by 94% with Copilot':
    'Grupo Boticário 借助 Copilot 将开发者效率提升了 94%',
  'We love people who are changing the world': '我们热爱改变世界的人们',
  'Students and teachers': '学生和教师',
  'We’ve partnered with industry leaders to give students and teachers free access to the best developer tools—for the school year and beyond.':
    '我们与行业领导者合作，为学生和教师免费提供最优质的开发者工具——贯穿整个学年及之后。',
  Nonprofits: '非营利组织',
  'GitHub sandbox': 'GitHub 沙盒',
  'GitHub Code Security': 'GitHub 代码安全',
  'GitHub Secret Protection': 'GitHub 机密信息保护',
  'GitHub Code Quality': 'GitHub 代码质量',
  'Git Large File Storage': 'Git 大文件存储',
  'With policies and controls': '附带策略和控制措施',
  'Ability to increase spend limit': '可提高支出上限',
  '$0 spend limit': '0 美元支出上限',
  '$0 USD': '0 美元',
  '2,000 minutes/month': '每月 2,000 分钟',
  '3,000 minutes/month': '每月 3,000 分钟',
  '50,000 minutes/month': '每月 50,000 分钟',
  'IP allow list': 'IP 允许列表',
  'SOC1, SOC2, type 2 reports annually': '每年提供 SOC1、SOC2 Type 2 报告',
  'FedRAMP Tailored Authority to Operate (ATO)': 'FedRAMP 定制运营授权（ATO）',
  'GitHub Codespaces Access': 'GitHub 代码空间访问',
  ', get an instant dev environment in the cloud, so you can code anywhere on any device.':
    '，即可获得云端的即时开发环境，随时随地使用任何设备编写代码。',
};

/**
 * 营销页词典 — Copilot 产品页长文案
 * @file src/dictionaries/copilotPage.js
 */

const copilotPageDictionary = {
  '30% off Copilot Fusion usage until Dec 31.': '12 月 31 日前 Copilot Fusion 用量享 7 折优惠。',
  'Ai coding agent': 'AI 编程智能体',
  'Move from a single task to a project spanning repositories without losing context. Bring in the tools you use, automate recurring work, and decide what ships.':
    '从一个任务扩展到跨仓库的项目，同时不丢失上下文。接入您常用的工具，自动化重复工作，并决定交付内容。',
  'GitHub Copilot Desktop App': 'GitHub Copilot 桌面应用',
  'GitHub Copilot CLI': 'GitHub Copilot CLI',
  'Start a session': '开始会话',
  'Give each task its own session and track progress from one view.':
    '为每个任务分配独立会话，并在一个视图中跟踪进度。',
  'Let long-running tasks continue, then check progress or resume them from the Copilot app, CLI, editor, github.com, or GitHub Mobile.':
    '让长时间运行的任务持续进行，然后从 Copilot 应用、CLI、编辑器、github.com 或 GitHub Mobile 查看进度或恢复任务。',
  'Run reusable agent tasks on demand, on a schedule, or from supported triggers.':
    '按需、按计划或通过支持的触发器运行可复用的智能体任务。',
  'Find code quality and security issues before opening a pull request, then ask Copilot to address the findings you choose.':
    '在创建拉取请求之前发现代码质量和安全问题，然后让 Copilot 处理您选择的发现项。',
  'Combine Copilot code review with team feedback and checks. Delegate follow-up changes to the Copilot cloud agent when needed.':
    '将 Copilot 代码审查与团队反馈和检查相结合。需要时将后续更改委派给 Copilot 云智能体。',
  'Match each task with one or more models, balancing quality, speed, and cost.':
    '为每项任务匹配一个或多个模型，平衡质量、速度和成本。',
  'Select a specific model when you want direct control.': '需要直接控制时，可选择特定模型。',
  'Connect supported cloud model providers with your own API key, or run models locally with Ollama and Foundry Local.':
    '使用自己的 API 密钥连接受支持的云模型提供商，或使用 Ollama 和 Foundry Local 在本地运行模型。',
  'Compare models in GitHub Copilot’s agent harness, or compare harnesses using the same model across established agentic benchmarks.':
    '在 GitHub Copilot 的智能体测试框架中比较模型，或在既定智能体基准中比较使用同一模型的测试框架。',
  'Compare models and harnesses': '比较模型和测试框架',
  'Use code, pull requests, issues, and search results to give Copilot context for the task.':
    '利用代码、拉取请求、问题和搜索结果，为 Copilot 提供任务上下文。',
  'Define coding standards and repeatable workflows with repository instructions and skills.':
    '通过仓库指令和技能定义编码标准与可重复的工作流。',
  'Use Copilot Connectors to bring in data and tools from the services you already use.':
    '使用 Copilot Connectors 引入您现有服务中的数据和工具。',
  'Discover MCP servers, skills, and plugins on GitHub, then add the ones you choose.':
    '在 GitHub 上发现 MCP 服务器、技能和插件，然后添加您选择的项目。',
  'Take flight with GitHub Copilot': '与 GitHub Copilot 一起腾飞',
  'For getting started with GitHub Copilot.': '用于入门 GitHub Copilot。',
  '2,000 completions per month': '每月 2,000 次补全',
  'For everyday coding with agents in GitHub Copilot.':
    '适用于 GitHub Copilot 中智能体的日常编码。',
  'code completion and next edit suggestions': '代码补全和下次编辑建议',
  '$15 monthly total credits for Pro': 'Pro 每月总计 15 美元额度',
  'For more complex development with premium models.': '适用于使用高级模型的更复杂开发。',
  '4x+ included usage than Pro': '包含用量为 Pro 的 4 倍以上',
  '$70 monthly total credits for Pro+': 'Pro+ 每月总计 70 美元额度',
  'For sustained, high-volume agent workflows with GitHub Copilot.':
    '适用于 GitHub Copilot 持续、高强度的智能体工作流。',
  '2.9x+ included usage than Pro+': '包含用量为 Pro+ 的 2.9 倍以上',
  '$200 monthly total credits for Max': 'Max 每月总计 200 美元额度',
  'Build what’s next': '打造未来',
  "Whether you're charged with scaling enterprise operations or boosting developer productivity, GitHub Copilot equips you to build what’s next.":
    '无论您负责扩展企业运营还是提升开发者效率，GitHub Copilot 都能帮助您打造未来。',
  'GitHub Copilot is an AI coding agent that helps you write, understand, and ship software. It helps you across every step of the software development lifecycle including exploring your codebase, planning your project, automating your workflows, reviewing your changes, and resolving merge conflicts.':
    'GitHub Copilot 是一个 AI 编程智能体，可帮助您编写、理解并交付软件。它伴随软件开发生命周期的每一步，包括探索代码库、规划项目、自动化工作流、审查更改和解决合并冲突。',
  'Because Copilot is built into GitHub, it works within the development workflow you already use:':
    '由于 Copilot 内置于 GitHub，因此可在您现有的开发工作流中直接使用：',
  'Your code and its history.': '您的代码及其历史记录。',
  'The issues and pull requests you already use to track work.':
    '您用来跟踪工作的现有问题和拉取请求。',
  'The automations you run in your repository.': '您在仓库中运行的自动化。',
  'A change can start as an issue, be picked up by an agent, return as a pull request, get reviewed for quality and security, and be merged. You and Copilot work on it in the same place, with the same context, instead of moving code into separate tools and back again.':
    '一项更改可以从问题开始，由智能体接手，以拉取请求的形式返回，接受质量和安全审查，最终合并。您和 Copilot 在同一个地方、基于相同的上下文协作，无需在多个工具之间来回搬运代码。',
  'What languages, IDE, and surfaces does GitHub Copilot support?':
    'GitHub Copilot 支持哪些语言、IDE 和界面？',
  'GitHub Copilot is trained on all languages that appear in public repositories.':
    'GitHub Copilot 基于公共仓库中出现的所有语言进行训练。',
  'How can I get started using GitHub Copilot?': '如何开始使用 GitHub Copilot？',
  'You can find a plethora of resources on': '您可以在以下位置找到大量资源：',
  'including quickstart guides for multiple surfaces and best practices. Our community has built':
    '其中包括针对多种界面的快速入门指南和最佳实践。我们的社区已构建',
  'to share reusable agents, skills, instructions, hooks, and tools built by developers to help you ship faster with Copilot. You can also find':
    '用于分享开发者构建的可复用智能体、技能、指令、钩子和工具，帮助您借助 Copilot 更快交付。您还可以找到',
  'YouTube videos': 'YouTube 视频',
  'to help you get started today!': '帮助您立即开始使用！',
  Footnotes: '脚注',
  'Response times may vary during periods of high usage. Requests may be subject to rate limiting.':
    '在高峰期响应时间可能有所变化。请求可能会受到速率限制。',
  'Flex allotments will vary over time.': '灵活配额会随时间变化。',
  'What languages, IDEs, and surfaces does GitHub Copilot support?':
    'GitHub Copilot 支持哪些语言、IDE 和界面？',
  'GitHub Copilot is available in multiple IDEs including Visual Studio Code, Visual Studio, JetBrains IDEs, XCode, Vim, Neovim, Zed, and Eclipse. GitHub Copilot is also available in the terminal/CLI, through the GitHub Copilot desktop app, on the web, on mobile, in Slack, and in Teams. You can easily start working on one surface and continue the same session on another. Learn more':
    'GitHub Copilot 支持多种 IDE，包括 Visual Studio Code、Visual Studio、JetBrains IDE、XCode、Vim、Neovim、Zed 和 Eclipse。GitHub Copilot 还可用于终端/CLI、GitHub Copilot 桌面应用、网页、移动端、Slack 和 Teams。您可以轻松在一个界面开始工作，并在另一个界面继续同一会话。了解更多请访问',
  here: '此处',
};

/**
 * GitHub 个人设置词典 — 设置侧栏 / 公开资料 / 账户
 * @file src/dictionaries/settingsProfile.js
 */

const settingsProfileDictionary = {
  // 设置侧栏
  'Personal settings': '个人设置',
  'Public profile': '公开资料',
  Account: '账户',
  'Billing and plans': '账单和套餐',
  Emails: '邮箱',
  'Password and authentication': '密码和身份验证',
  Sessions: '会话',
  'SSH and GPG keys': 'SSH 和 GPG 密钥',
  'Saved replies': '已保存的回复',
  'Scheduled reminders': '定时提醒',
  'Security log': '安全日志',
  'Sponsorship log': '赞助日志',
  'Blocked users': '已屏蔽的用户',
  'Interaction limits': '互动限制',
  'Code review limits': '代码审查限制',
  'Developer settings': '开发者设置',
  Applications: '应用程序',

  // 公开资料（/settings/profile）
  'Profile picture': '头像',
  'Change avatar': '更换头像',
  'Enter your name': '输入您的名字',
  'Your name may appear around GitHub where you contribute or are mentioned. You can remove it at any time.':
    '您的名字可能会显示在您贡献或被提及的 GitHub 各处。您可以随时移除它。',
  'Public email': '公开邮箱',
  'Select a verified email to display': '选择要显示的已验证邮箱',
  'You can manage verified email addresses in your email settings.':
    '您可以在邮箱设置中管理已验证的邮箱地址。',
  "Don't show my email": '不显示我的邮箱',
  'Tell us a little about yourself': '简单介绍一下您自己',
  URL: '网址',
  'Available for hire': '可接单',
  'Update profile': '更新资料',
  'Contributions & activity': '贡献与活动',
  'Include private contributions on my profile': '在我的个人资料中包含私有贡献',
  'Contributions settings': '贡献设置',
  'Change username': '更改用户名',
  'Profile README': '个人资料 README',

  // 账户（/settings/admin）
  'Account settings': '账户设置',
  'Your account': '您的账户',
  'Changing your username can have unintended side effects.':
    '更改用户名可能会产生意想不到的副作用。',
  'Really change your username?': '真的要更改您的用户名吗？',
  "I understand, let's change my username": '我了解，更改我的用户名',
  'Enter a new username': '输入新用户名',
  'Change my username': '更改我的用户名',
  'Delete your account': '删除您的账户',
  'Danger zone': '危险区域',
  'Once you delete your account, there is no going back. Please be certain.':
    '删除账户后无法恢复。请务必确认。',
  'Delete account': '删除账户',
  "You'll be prompted to verify your identity before account deletion.":
    '删除账户前，系统会提示您验证身份。',
  'Export account data': '导出账户数据',
  'Start export': '开始导出',

  // 个人资料深层（头像 / 导出 / 成就 / 主页展示）
  Avatar: '头像',
  'Backup email address': '备用邮箱地址',
  'Create a profile README': '创建个人资料 README',
  'Exports will be available for 7 days.': '导出文件将在 7 天内可用。',
  'Too many exports in progress. Please try again later.': '进行中的导出过多，请稍后重试。',
  'Make profile private and hide activity': '将个人资料设为私有并隐藏活动',
  'Show Achievements on my profile': '在我的个人资料上显示成就',
  'Your achievements will be shown on your profile.': '您的成就将显示在您的个人资料上。',
  'View profile': '查看个人资料',
  'Your GitHub profile': '您的 GitHub 个人资料',
};

/**
 * GitHub 个人设置词典 — 外观 / 无障碍 / 邮箱
 * @file src/dictionaries/settingsPreferences.js
 */

const settingsPreferencesDictionary = {
  // 外观（/settings/appearance）
  'Theme preferences': '主题偏好',
  'Theme mode': '主题模式',
  Theme: '主题',
  'Choose how GitHub looks to you. Select a single theme, or sync with your system and automatically switch between day and night themes. Selections are applied immediately and saved automatically.':
    '选择 GitHub 的显示方式。选择单一主题，或与系统同步并在浅色和深色主题之间自动切换。选择会立即生效并自动保存。',
  'Single theme': '单一主题',
  'Sync with system': '与系统同步',
  System: '系统',
  Light: '浅色',
  Dark: '深色',
  'Light theme': '浅色主题',
  'Dark theme': '深色主题',
  'GitHub Light': 'GitHub 浅色',
  'GitHub Dark': 'GitHub 深色',
  'GitHub Dark Dimmed': 'GitHub 深色柔和',
  'GitHub Dark High Contrast': 'GitHub 深色高对比度',
  'GitHub Light High Contrast': 'GitHub 浅色高对比度',
  'GitHub Light Colorblind': 'GitHub 浅色色盲',
  'GitHub Dark Colorblind': 'GitHub 深色色盲',
  'GitHub Light Tritanopia': 'GitHub 浅色蓝黄色盲',
  'GitHub Dark Tritanopia': 'GitHub 深色蓝黄色盲',
  'This theme will be active when your system is set to "light mode"':
    '当您的系统设置为“浅色模式”时，此主题将生效',
  'This theme will be active when your system is set to "dark mode"':
    '当您的系统设置为“深色模式”时，此主题将生效',
  'GitHub theme will match your system active settings': 'GitHub 主题将跟随您的系统当前设置',
  'Tab size preference': '制表符宽度偏好',
  'Tab size': '制表符宽度',
  'Choose the number of spaces a tab is equal to when rendering code.':
    '选择渲染代码时一个制表符等于多少个空格。',

  // 无障碍（/settings/accessibility）
  'Keyboard shortcuts': '键盘快捷键',
  'Enable keyboard shortcuts': '启用键盘快捷键',
  'Disable keyboard shortcuts': '禁用键盘快捷键',
  'Character key shortcuts': '字符键快捷键',
  'Underline links': '为链接添加下划线',
  'Link underlines': '链接下划线',
  Hovercards: '悬浮卡片',
  Motion: '动态效果',
  'Reduce motion': '减少动态效果',
  'Save keyboard shortcut preferences': '保存键盘快捷键偏好',
  'View all keyboard shortcuts': '查看所有键盘快捷键',
  'Keyboard shortcuts could not be loaded due to an unknown error. If the problem persists, please contact support.':
    '由于未知错误，无法加载键盘快捷键。如果问题持续存在，请联系支持。',

  // 邮箱（/settings/emails）
  'Email settings': '邮箱设置',
  'Add email address': '添加邮箱地址',
  'Add email': '添加邮箱',
  'New email address': '新邮箱地址',
  'Primary email address': '主邮箱地址',
  'Primary email': '主邮箱',
  'Make primary': '设为主邮箱',
  'Resend verification email': '重新发送验证邮件',
  'Keep my email addresses private': '保密我的邮箱地址',
  'Email preferences': '邮箱偏好',
  'Default notifications email': '默认通知邮箱',

  // 外观选择器 / 无障碍深层 / 邮箱验证
  'Dark theme picker': '深色主题选择器',
  'Light theme picker': '浅色主题选择器',
  'Single theme picker': '单一主题选择器',
  'Selected theme:': '已选主题：',
  'GitHub will use your selected theme': 'GitHub 将使用您选择的主题',
  'Show link underlines': '显示链接下划线',
  'Hide link underlines': '隐藏链接下划线',
  'Show hovercards': '显示悬浮卡片',
  'Save hovercard preferences': '保存悬浮卡片偏好',
  'Press escape to close this hovercard': '按 Esc 关闭此悬浮卡片',
  'Save motion preferences': '保存动态效果偏好',
  'Adopts your system preference for reduced motion': '采用您系统的减少动态效果偏好',
  'Accessibility Statement': '无障碍声明',
  'Email addresses': '邮箱地址',
  'Verify via email': '通过邮箱验证',
  Verify: '验证',
};

/**
 * GitHub 个人设置词典 — 通知 / 密码与身份验证 / 会话 / SSH 与 GPG / 审核限制 / 已保存的回复
 * @file src/dictionaries/settingsSecurity.js
 */

const settingsSecurityDictionary = {
  // 通知（/settings/notifications）
  'Notification settings': '通知设置',
  'Default notification settings': '默认通知设置',
  'Notification preferences': '通知偏好',
  'Email notifications': '邮箱通知',
  Email: '邮箱',
  'Participating, @mentions and custom': '参与、@提及 和自定义',
  'Only receive notifications for threads I participate in': '仅接收我参与的讨论串的通知',
  'Include your unread notifications in the daily digest email': '在每日摘要邮件中包含您的未读通知',
  'Daily digest': '每日摘要',
  'You must be signed in to change notification settings': '您必须登录才能更改通知设置',
  Ignoring: '忽略',

  // 密码和身份验证（/settings/security）
  'Change password': '更改密码',
  'Current password': '当前密码',
  'New password': '新密码',
  'Confirm new password': '确认新密码',
  'Update password': '更新密码',
  'Old password': '旧密码',
  Password: '密码',
  'Forgot password?': '忘记密码？',
  'Two-factor authentication': '双因素身份验证',
  'Enable two-factor authentication': '启用双因素身份验证',
  'Disable two-factor authentication': '禁用双因素身份验证',
  'Two-factor methods': '双因素验证方式',
  'Authenticator app': '身份验证器应用',
  'SMS/Text message': '短信/文本消息',
  'Security keys': '安全密钥',
  'Security key': '安全密钥',
  'GitHub Mobile': 'GitHub Mobile',
  'Recovery codes': '恢复码',
  'View recovery codes': '查看恢复码',
  'Generate new recovery codes': '生成新的恢复码',
  'Enable two-factor authentication (2FA)': '启用双因素身份验证（2FA）',
  'Two-factor authentication is not enabled yet.': '尚未启用双因素身份验证。',
  'Two-factor authentication adds an additional layer of security to your account by requiring more than just a password to sign in.':
    '双因素身份验证要求登录时不仅需要密码，为您的账户增加了一层额外的安全保障。',
  'Are you sure you want to disable two-factor authentication?': '您确定要禁用双因素身份验证吗？',
  'Set your preferred method to use for two-factor authentication when signing into GitHub.':
    '设置登录 GitHub 时双因素身份验证首选使用的方式。',
  'Passwordless sign-in with biometrics or security keys': '使用生物识别或安全密钥进行无密码登录',
  Passkeys: '通行密钥',
  'Add a passkey': '添加通行密钥',
  'Sudo mode': 'Sudo 模式',
  'Confirm your password': '确认您的密码',
  'Confirm password': '确认密码',

  // 会话（/settings/sessions）
  'Web sessions': '网页会话',
  'Active sessions': '活动会话',
  Revoke: '撤销',
  'Revoke all': '全部撤销',
  'Revoke session': '撤销会话',
  'Sign out all other sessions': '退出所有其他会话',
  'Last accessed': '最近访问',
  'Current session': '当前会话',
  'This is a list of devices that have logged into your account. Revoke any sessions that you do not recognize.':
    '这是已登录您账户的设备列表。请撤销任何您不认识的会话。',
  'GitHub CLI': 'GitHub CLI',
  'GitHub Desktop': 'GitHub Desktop',

  // SSH 和 GPG 密钥（/settings/keys）
  'SSH keys': 'SSH 密钥',
  'SSH key': 'SSH 密钥',
  'New SSH key': '新建 SSH 密钥',
  'Add SSH key': '添加 SSH 密钥',
  'GPG keys': 'GPG 密钥',
  'GPG key': 'GPG 密钥',
  'New GPG key': '新建 GPG 密钥',
  'Add GPG key': '添加 GPG 密钥',
  'There are no SSH keys associated with your account.': '您的账户没有关联 SSH 密钥。',
  'There are no GPG keys associated with your account.': '您的账户没有关联 GPG 密钥。',
  'Flag unsigned commits as unverified': '将未签名提交标记为未验证',
  'Vigilant mode': '警惕模式',
  'Key type': '密钥类型',
  'Authentication key': '身份验证密钥',
  'Signing key': '签名密钥',
  Key: '密钥',

  // 审核 / 互动限制 / 代码审查限制
  'Block a user': '屏蔽用户',
  Unblock: '取消屏蔽',
  'Manage blocked users': '管理被屏蔽的用户',
  'Warn me when blocked users have contributed to a repository':
    '当被屏蔽的用户在仓库中有贡献时警告我',
  'Additionally, blocked users are not able to:': '此外，被屏蔽的用户无法：',
  'Enable interaction limits for:': '为以下对象启用互动限制：',
  'Enable interaction limit to existing users': '对现有用户启用互动限制',
  'Enable interaction limit to prior contributors': '对既往贡献者启用互动限制',
  'Enable interaction limit to repository collaborators': '对仓库协作者启用互动限制',
  'Code review limits are currently managed individually for all repositories. Enable limits to permit only users who have explicitly been granted access to each repository to submit reviews that "approve" or "request changes". Remove limits to allow all users to submit pull request reviews. All users able to submit comment pull request reviews will continue to be able to do so.':
    '代码审查限制目前针对所有仓库单独管理。启用限制以仅允许已被明确授予每个仓库访问权限的用户提交“批准”或“请求更改”的审查。移除限制以允许所有用户提交拉取请求审查。所有能够提交评论式拉取请求审查的用户将继续可以这样做。',
  'Code review limits may already be specified by individual repositories. Any changes here will override those limits until unset.':
    '代码审查限制可能已由各个仓库指定。此处的任何更改都将覆盖这些限制，直到取消设置。',

  // 已保存的回复与定时提醒（/settings/replies、/settings/reminders）
  'Saved reply': '已保存的回复',
  'New saved reply': '新建已保存的回复',
  'Add a saved reply': '添加已保存的回复',
  'Create a new saved reply': '创建新的已保存回复',
  'Add saved reply': '添加已保存回复',
  'Add your saved reply': '添加您的已保存回复',
  'Saved reply title': '已保存回复的标题',
  'Edit saved reply': '编辑已保存的回复',
  'Delete saved reply': '删除已保存的回复',
  'No saved replies yet.': '还没有已保存的回复。',
  'Search saved replies': '搜索已保存的回复',
  "Saved replies are re-usable text snippets that you can use throughout GitHub comment fields. Saved replies can save you time if you're often typing similar responses.":
    '已保存的回复是可复用的文本片段，您可以在 GitHub 的各个评论字段中使用。如果您经常输入类似的回复，已保存的回复可以节省您的时间。',
  'Learn more about working with saved replies': '了解关于使用已保存回复的更多信息',
  'New reminder': '新建提醒',

  // 设置页补充词条（2FA / 邮箱 / 账户数据）
  'Recovery code': '恢复码',
  'Add security key': '添加安全密钥',
  'Phone number': '电话号码',
  'Email address': '邮箱地址',
  'Verify email address': '验证邮箱地址',
  'Participating and @mentions': '参与和 @提及',
  'Account data export': '账户数据导出',
  'Remove photo': '移除照片',
  'Are you sure?': '您确定吗？',
  Resend: '重新发送',

  // 双因素 / 通行密钥 / 设备会话 / 屏蔽与限制深层
  'Alternative 2FA option:': '其他 2FA 方式：',
  'Preferred 2FA method': '首选 2FA 方式',
  'Recovery options': '恢复选项',
  'Download your recovery codes': '下载您的恢复码',
  'Keep your recovery codes in a safe spot': '将恢复码保存在安全的地方',
  'Learn more about enabling 2FA': '进一步了解如何启用 2FA',
  'Learn more about two-factor authentication': '进一步了解双因素身份验证',
  'Learn more about strong passwords': '进一步了解强密码',
  'I forgot my password': '我忘记了我的密码',
  'Incorrect password.': '密码不正确。',
  'Too many password attempts. Please wait and try again.': '密码尝试次数过多，请稍后重试。',
  'Sudo authentication failed.': 'Sudo 身份验证失败。',
  'Continue with passkey': '继续使用通行密钥',
  'Add passkey': '添加通行密钥',
  'CLI session': 'CLI 会话',
  'CLI session connected': 'CLI 会话已连接',
  'VS Code session': 'VS Code 会话',
  'VS Code session connected': 'VS Code 会话已连接',
  'JetBrains session': 'JetBrains 会话',
  'JetBrains session connected': 'JetBrains 会话已连接',
  'GitHub Mobile sessions': 'GitHub Mobile 会话',
  'Manage session': '管理会话',
  'View latest session': '查看最近的会话',
  'Delete session': '删除会话',
  'Your current session': '您当前的会话',
  'common SSH problems': '常见 SSH 问题',
  'connecting to GitHub using SSH keys': '使用 SSH 密钥连接 GitHub',
  'generate a GPG key and add it to your account': '生成 GPG 密钥并将其添加到您的账户',
  'SSH keys associated with your account.': '与您账户关联的 SSH 密钥。',
  'SSH signing keys': 'SSH 签名密钥',
  'Currently blocked': '当前已屏蔽',
  'Find blocked users': '查找被屏蔽的用户',
  'You have not blocked any users.': '您尚未屏蔽任何用户。',
  'You have not blocked anyone.': '您还没有屏蔽任何人。',
  'Block user from organization': '屏蔽组织中的用户',
  'Failed to block user from organization': '屏蔽组织中的用户失败',
  'Remove review limits from all repositories': '移除所有仓库的审查限制',
  'Interaction limits on repositories': '仓库上的互动限制',
};

/**
 * GitHub 个人设置词典 — 账单和套餐（/settings/billing）
 * @file src/dictionaries/settingsBilling.js
 */

const settingsBillingDictionary = {
  // 账单和套餐
  Billing: '账单',
  'Plans and usage': '套餐和用量',
  'Payment information': '付款信息',
  'Payment method': '付款方式',
  'Payment history': '付款记录',
  'Billing history': '账单历史',
  'Budgets and alerts': '预算和提醒',
  Budgets: '预算',
  Budget: '预算',
  'Add payment method': '添加付款方式',
  'Update payment method': '更新付款方式',
  'Remove payment method': '移除付款方式',
  'Default payment method': '默认付款方式',
  'Spending limits': '支出限额',
  Usage: '用量',
  'Usage report': '用量报告',
  Plans: '套餐',
  Plan: '套餐',
  'Current plan': '当前套餐',
  Upgrade: '升级',
  Downgrade: '降级',
  'Change plan': '更改套餐',
  'Cancel plan': '取消套餐',
  'Manage subscription': '管理订阅',
  'Billing email': '账单邮箱',
  'Billing information': '账单信息',
  'Additional billing details': '其他账单信息',
  'Tax information': '税务信息',
  'Education benefits': '教育优惠',
  Licensing: '许可',
  'Next payment due': '下次付款日期',
  'You have not added a payment method.': '您还没有添加付款方式。',
  'You have not made any payments.': '您还没有进行任何付款。',
  'Loading payment information…': '正在加载付款信息…',
  'Usage by products': '按产品查看用量',
  'Usage by repository': '按仓库查看用量',
  'Copilot usage': 'Copilot 用量',
  'Premium requests': '高级请求',

  // 账单 / 订阅 / 预算 / 用量深层
  'Billing & plans': '账单和套餐',
  'Billing and licensing': '账单和许可',
  'Billing updates': '账单更新',
  'Manage billing': '管理账单',
  'Manage budget': '管理预算',
  'Manage budgets': '管理预算',
  'New budget': '新建预算',
  'Edit budget': '编辑预算',
  'Budget table': '预算表',
  'Budget utilization': '预算使用率',
  'Account budgets': '账户预算',
  'Additional usage': '额外用量',
  'Included usage': '包含用量',
  'Metered usage': '计量用量',
  'Current included usage': '当前包含用量',
  'Current metered usage': '当前计量用量',
  'Billable usage': '计费用量',
  'Active subscription': '有效订阅',
  Subscriptions: '订阅',
  'Your subscriptions': '您的订阅',
  'Manage subscriptions': '管理订阅',
  Invoices: '发票',
  'Add billing information': '添加账单信息',
  'Save billing information': '保存账单信息',
  'Extra billing information': '额外账单信息',
  'Add your information to show on every invoice': '添加要在每张发票上显示的信息',
  'You have not added any billing information.': '您还没有添加任何账单信息。',
  'Learn about invoiced billing': '了解发票式账单',
  'Usage details': '用量详情',
  'Usage metrics': '用量指标',
  'AI usage': 'AI 用量',
  'No usage': '无用量',
  'No usage data found for the selected filters.': '所选筛选条件下没有用量数据。',
  'Loading usage data...': '正在加载用量数据…',
  'Loading budgets': '正在加载预算',
  'Refresh for latest usage': '刷新以获取最新用量',
  'Get usage report': '获取用量报告',
  'Usage blocked': '用量已被阻止',
  'consumed usage': '已使用量',
  'Failed job usage': '失败作业用量',
  'Enable additional usage': '启用额外用量',
};

/**
 * GitHub 个人设置词典 — 组织 / 企业 / 仓库 / 代码空间 / Copilot
 * @file src/dictionaries/settingsWorkspace.js
 */

const settingsWorkspaceDictionary = {
  // 组织与企业（/settings/organizations 等）
  'Organization settings': '组织设置',
  'Enterprise settings': '企业设置',
  'Leave organization': '离开组织',
  'Create organization': '创建组织',
  'Verified domains': '已验证的域名',
  'There are no verified domains.': '没有已验证的域名。',
  'Verify domains to restrict who can publish GitHub Pages on them.':
    '验证域名以限制谁可以在这些域名上发布 GitHub Pages。',

  // 仓库（/settings/repositories）
  'Repository defaults': '仓库默认设置',
  'Default branch name': '默认分支名称',
  'Update defaults': '更新默认设置',
  'Manage repositories': '管理仓库',
  'Repository settings': '仓库设置',

  // 代码空间（/settings/codespaces）
  'Codespaces settings': '代码空间设置',
  'Default editor': '默认编辑器',
  Editor: '编辑器',
  Dotfiles: '点文件',
  'Dotfiles repository': '点文件仓库',
  'Automatically install dotfiles': '自动安装点文件',
  'Default region': '默认区域',
  Region: '区域',
  'Default machine type': '默认机器类型',
  'Machine type': '机器类型',
  'Idle timeout': '空闲超时',
  'Default idle timeout': '默认空闲超时',
  'Retention period': '保留期限',
  'Codespace retention period': '代码空间保留期限',
  'Codespaces can have GPG commit signing capabilities so that GitHub can verify that commits made in the codespace come from a trusted source. When enabled, this setting will be applied to your list of trusted repositories.':
    '代码空间可以具备 GPG 提交签名能力，以便 GitHub 验证代码空间中进行的提交来自可信来源。启用后，此设置将应用于您的可信仓库列表。',
  'GPG signing will be available in Codespaces': 'GPG 签名将在代码空间中可用',

  // Copilot（/settings/copilot）
  'GitHub Copilot': 'GitHub Copilot',
  Features: '功能',
  'Copilot Chat': 'Copilot 聊天',
  'Copilot code review': 'Copilot 代码审查',
  'Copilot content exclusion': 'Copilot 内容排除',
  'Copilot cloud agent': 'Copilot 云代理',
  'Copilot in the cloud': '云端 Copilot',
  'Copilot can search the web': 'Copilot 可以搜索网络',
  'Suggestions matching public code': '匹配公共代码的建议',
  Allowed: '已允许',
  Blocked: '已阻止',
  Allow: '允许',
  Block: '阻止',
  Models: '模型',
  Model: '模型',
  'Premium request analytics': '高级请求分析',

  // Copilot 策略与内容排除
  'Copilot policies': 'Copilot 策略',
  Policy: '策略',
  Policies: '策略',
  'Organization policies': '组织策略',
  'Auto model selection': '自动模型选择',
  'Copilot auto model selection': 'Copilot 自动模型选择',
  'Enable Copilot code review': '启用 Copilot 代码审查',
  'Allow suggestions matching public code': '允许匹配公共代码的建议',
  'Block suggestions matching public code': '阻止匹配公共代码的建议',

  // 代码空间高级设置
  'Trusted repositories': '受信任的仓库',
  'GPG verification': 'GPG 验证',
  'Add repositories': '添加仓库',
  'Search repositories': '搜索仓库',
  'No repositories selected': '未选择仓库',
  'Default retention period': '默认保留期限',
  'Codespaces secrets': '代码空间密钥',

  // 域名 / 组织与企业 / 代码空间 / Copilot 深层
  'Add a domain': '添加域名',
  'Custom domain': '自定义域名',
  'Learn more about configuring custom domains': '进一步了解如何配置自定义域名',
  'Learn more about verified organizations': '进一步了解组织验证',
  'Learn more about enterprises': '进一步了解企业账户',
  'Learn more about organizations': '进一步了解组织',
  'All organizations': '全部组织',
  'Filter organizations': '筛选组织',
  'Select an organization': '选择组织',
  'Start your first organization': '创建您的第一个组织',
  'Your organizations': '您的组织',
  'Your enterprises': '您的企业',
  "You don't have any enterprises": '您没有任何企业账户',
  'You are not a member of any organizations.': '您不是任何组织的成员。',
  'You do not belong to any organizations.': '您不属于任何组织。',
  'Enterprise organizations': '企业组织',
  'Enterprise teams': '企业团队',
  'Enterprise people': '企业人员',
  'Enterprise permissions': '企业权限',
  'Enterprise SCIM': '企业 SCIM',
  'Enterprise billing': '企业账单',
  'Enterprise single sign-on': '企业单点登录',
  'Enterprise license policy': '企业许可证策略',
  'Enterprise credentials': '企业凭据',
  'Enterprise AI controls': '企业 AI 控制',
  'Custom enterprise roles': '自定义企业角色',
  'Custom organization roles': '自定义组织角色',
  'Organization credentials': '组织凭据',
  'Organization announcement banners': '组织公告横幅',
  'Organization Copilot metrics': '组织 Copilot 指标',
  'Organization codespaces': '组织代码空间',
  'Organization codespaces secrets': '组织代码空间密钥',
  'Organization codespaces settings': '组织代码空间设置',
  'Organization private registries': '组织私有注册表',
  'Organization members and teams.': '组织成员和团队。',
  'Organization custom property values': '组织自定义属性值',
  'Codespaces metadata': '代码空间元数据',
  'Codespaces user secrets': '代码空间用户密钥',
  'Codespace user secrets': '代码空间用户密钥',
  'Codespace access limited': '代码空间访问受限',
  'Create a codespace': '创建代码空间',
  'Create a new codespace': '新建代码空间',
  'Open in a codespace': '在代码空间中打开',
  'Open in codespace': '在代码空间中打开',
  'Prebuild configuration': '预构建配置',
  'Set up prebuild': '设置预构建',
  'Learn more about setting up prebuilds': '进一步了解如何设置预构建',
  'There are no prebuilds configured for this repository': '此仓库尚未配置预构建',
  'Retention period must be 30 days or less.': '保留期限必须为 30 天或更短。',
  'Retention period must be between 0 and 30 days.': '保留期限必须在 0 到 30 天之间。',
  'Save artifact and log retention setting': '保存构建产物和日志保留期限设置',
  'Learn about retention setting': '了解保留设置',
  'Check, workflow run, status, artifact and log retention':
    '检查、工作流运行、状态、构建产物和日志保留期',
  'All Codespaces can access other repositories I own': '所有代码空间都可以访问我拥有的其他仓库',
  'Codespaces can automatically install your dotfiles into every codespace you create.':
    '代码空间可以将您的点文件自动安装到您创建的每个代码空间中。',
  'Learn how to set up your dotfiles for Codespaces.': '了解如何为代码空间设置点文件。',
  'There are no Codespace secrets.': '没有代码空间密钥。',
  'VS Code Settings Sync will be available in Codespaces': 'VS Code 设置同步将在代码空间中可用',
  'Copilot Autofix': 'Copilot 自动修复',
  'Copilot CLI': 'Copilot CLI',
  'Copilot Free': 'Copilot Free',
  'Copilot agent settings': 'Copilot 代理设置',
  'Copilot Editor Context': 'Copilot 编辑器上下文',
  'Copilot Chat in GitHub.com': 'GitHub.com 中的 Copilot 聊天',
  'Copilot in VS Code': 'VS Code 中的 Copilot',
  'Copilot in JetBrains': 'JetBrains 中的 Copilot',
  'Copilot in GitHub Desktop': 'GitHub Desktop 中的 Copilot',
  'Copilot usage records': 'Copilot 使用记录',
  'Custom allowlist for Copilot code review': 'Copilot 代码审查的自定义允许列表',
  'Custom allowlist for Copilot in the cloud': '云端 Copilot 的自定义允许列表',
  'Automate Copilot code reviews': '自动化 Copilot 代码审查',
  'Automatically request Copilot code review': '自动请求 Copilot 代码审查',
  'Automatic code review': '自动代码审查',
  'Learn more about automatic code review.': '进一步了解自动代码审查。',
  'Learn more about Copilot code review.': '进一步了解 Copilot 代码审查。',
  'MCP servers in Copilot': 'Copilot 中的 MCP 服务器',
  'Copilot-generated commit messages': 'Copilot 生成的提交消息',
};

/**
 * GitHub 个人设置词典 — 开发者设置 / 应用
 * @file src/dictionaries/settingsDeveloper.js
 */

const settingsDeveloperDictionary = {
  // 开发者设置与应用（/settings/developers 等）
  'Personal access tokens': '个人访问令牌',
  'Personal access token': '个人访问令牌',
  'Personal access tokens (classic)': '经典个人访问令牌',
  'Fine-grained personal access tokens': '精细化个人访问令牌',
  'Fine-grained personal access tokens generated by your personal account.':
    '由您的个人账户生成的精细化个人访问令牌。',
  'Personal access tokens (classic) generated by your personal account.':
    '由您的个人账户生成的经典个人访问令牌。',
  'Tokens (classic)': '令牌（经典）',
  'Fine-grained tokens': '精细化令牌',
  'Generate new token': '生成新令牌',
  'Generate new token (classic)': '生成新令牌（经典）',
  'New personal access token': '新建个人访问令牌',
  'New fine-grained personal access token': '新建精细化个人访问令牌',
  'OAuth Apps': 'OAuth 应用',
  'New OAuth app': '新建 OAuth 应用',
  'OAuth apps are used to access the GitHub API. Read the docs to find out more.':
    'OAuth 应用用于访问 GitHub API。阅读文档了解更多。',
  'No OAuth apps': '没有 OAuth 应用',
  'GitHub App': 'GitHub 应用',
  'New GitHub App': '新建 GitHub 应用',
  'Create GitHub App': '创建 GitHub 应用',
  'No GitHub Apps': '没有 GitHub 应用',
  'Want to build something that integrates with and extends GitHub? Register a new GitHub App to get started developing on the GitHub API.':
    '想构建与 GitHub 集成并扩展 GitHub 的应用？注册一个新的 GitHub 应用，开始使用 GitHub API 进行开发。',
  'My GitHub Apps': '我的 GitHub 应用',
  'Authorized OAuth Apps': '已授权的 OAuth 应用',
  'Authorized GitHub Apps': '已授权的 GitHub 应用',
  'Installed GitHub Apps': '已安装的 GitHub 应用',
  'No installed GitHub Apps': '没有已安装的 GitHub 应用',
  'Register a new application': '注册新应用',
  'OAuth app': 'OAuth 应用',

  // 令牌创建与权限范围（fine-grained / classic 个人访问令牌）
  'Fine-grained personal access token': '精细化个人访问令牌',
  'Token name': '令牌名称',
  Expiration: '有效期',
  'Select an expiration for the token': '为令牌选择有效期',
  'Repository access': '仓库访问权限',
  'Only select repositories': '仅选定的仓库',
  'Public repositories (read-only)': '公共仓库（只读）',
  'Repository permissions': '仓库权限',
  'Account permissions': '账户权限',
  Permissions: '权限',
  'Read-only': '只读',
  'Read and write': '读写',
  'No access': '无访问权限',
  Metadata: '元数据',
  'Generate token': '生成令牌',
  'Regenerate token': '重新生成令牌',
  'Delete token': '删除令牌',
  'Select scopes': '选择权限范围',

  // 设置表单通用动作
  'Saving...': '正在保存…',
  'Saving…': '正在保存…',
  Reset: '重置',
  Apply: '应用',
  Discard: '放弃',
  'Update settings': '更新设置',
  Ports: '端口',
  'Default port visibility': '默认端口可见性',

  // GitHub Apps 页面（/settings/apps）与应用设置
  'GitHub Apps augment and extend your workflows on GitHub with commercial, open source, and homegrown tools.':
    'GitHub 应用让您能用商业、开源和自研工具增强并扩展 GitHub 上的工作流。',
  Configure: '配置',
  Configured: '已配置',
  Access: '访问',
  'Application settings': '应用设置',
  'You have no GitHub Apps installed on this account.': '您在此账户上未安装 GitHub 应用。',
  'OAuth apps that have been authorized to access your account.':
    '已被授权访问您账户的 OAuth 应用。',
  'GitHub Apps that have been authorized to access your account.':
    '已被授权访问您账户的 GitHub 应用。',
  'View and manage all the credentials generated or authorized by your personal account.':
    '查看并管理由您的个人账户生成或授权的所有凭据。',
  'Install App': '安装应用',
  'Delete GitHub App': '删除 GitHub 应用',
  'Edit GitHub App': '编辑 GitHub 应用',
  Advanced: '高级',
  Visibility: '可见性',
  Install: '安装',
  Installed: '已安装',
  Authorized: '已授权',
  'GitHub App name': 'GitHub 应用名称',
  Description: '描述',
  'Homepage URL': '主页 URL',
  'Callback URL': '回调 URL',
  'Webhook URL': 'Webhook URL',
  'Webhook secret': 'Webhook 密钥',
  'Subscribe to events': '订阅事件',
  'Where can this GitHub App be installed?': '此 GitHub 应用可以安装在哪些地方？',
  'Only on this account': '仅在此账户',
  'Any account': '任何账户',
  'Enable Device Flow': '启用设备流',
  'Request user authorization (OAuth) during installation': '安装期间请求用户授权（OAuth）',
  'Identifying and authorizing users': '识别与授权用户',
  'Post installation': '安装后设置',
  'Setup URL': '设置 URL',
  'Redirect on update': '更新时重定向',
  'Make public': '设为公开',
  'Make private': '设为私有',
  'Optional features': '可选功能',
  'Permissions & events': '权限与事件',
  'Organization permissions': '组织权限',
  'Expire user authorization tokens': '使用户授权令牌过期',

  // 令牌确认 / 访问记录 / GitHub App 安装深层
  'OAuth access token': 'OAuth 访问令牌',
  'OAuth access tokens': 'OAuth 访问令牌',
  'Confirm token deletion': '确认删除令牌',
  'Are you sure you want to delete this token?': '您确定要删除此令牌吗？',
  'I understand, delete this token': '我了解，删除此令牌',
  'Remove token': '移除令牌',
  'No fine-grained tokens created': '尚未创建精细化令牌',
  'Personal access token activity': '个人访问令牌动态',
  'Personal access token request': '个人访问令牌请求',
  'Personal access token requests': '个人访问令牌请求',
  'Regenerate personal access token (classic)': '重新生成个人访问令牌（经典）',
  'The token will expire on the selected date': '令牌将在所选日期过期',
  'This token has no expiration date': '此令牌没有过期日期',
  'This token will be ready for use immediately.': '此令牌将立即可用。',
  'Your new personal access token': '您的新个人访问令牌',
  'Any applications or scripts using this token will no longer be able to access the GitHub API. You cannot undo this action.':
    '任何使用此令牌的应用或脚本将无法再访问 GitHub API。此操作无法撤销。',
  'GitHub App installation repository access': 'GitHub 应用安装的仓库访问权限',
  'Installation target': '安装目标',
  'A GitHub App installation target is renamed.': 'GitHub 应用安装目标已重命名。',
  'Allow this GitHub App to be installed by any user or organization.':
    '允许任何用户或组织安装此 GitHub 应用。',
  "The full URL to your GitHub App's website.": '您的 GitHub 应用网站的完整 URL。',
  'The name of your GitHub App.': '您的 GitHub 应用的名称。',
  'This is displayed to users of your GitHub App': '这会显示给您的 GitHub 应用的用户',
  'device flow': '设备流程',
  Refresh: '刷新',
};

/**
 * GitHub 仓库安全页词典（/security 及子页面：安全政策 / 安全公告 / 警报）
 * @file src/dictionaries/securityPages.js
 */

const securityPagesDictionary = {
  // 仓库安全概览与安全政策
  'Security overview': '安全概览',
  'Vulnerability alerts': '漏洞警报',
  'No security policy detected': '未检测到安全策略',
  'This project has not set up a SECURITY.md file yet.': '此项目尚未创建 SECURITY.md 文件。',
  'Set up a security policy': '设置安全策略',
  'Suggest a security policy': '建议安全策略',
  'Go to security': '转到安全',
  'View known security vulnerabilities and report new vulnerabilities privately to maintainers.':
    '查看已知安全漏洞，并向维护者私下报告新漏洞。',
  'Report a vulnerability': '报告漏洞',
  'Report a security vulnerability': '报告安全漏洞',
  'Looking to manage account security settings? You can find them in the':
    '想管理账户安全设置？您可以在以下位置找到：',

  // 私有漏洞报告
  'Private vulnerability reporting': '私有漏洞报告',
  'Enable private vulnerability reporting': '启用私有漏洞报告',
  'Disable private vulnerability reporting': '禁用私有漏洞报告',
  'Enable vulnerability reporting': '启用漏洞报告',
  'Enable all private vulnerability reporting': '启用所有私有漏洞报告',
  'Disable all private vulnerability reporting': '禁用所有私有漏洞报告',
  'Learn more about private vulnerability reporting': '进一步了解私有漏洞报告',

  // 安全公告列表
  'Repository security advisories': '仓库安全公告',
  'Repository advisory': '仓库公告',
  'Security advisory': '安全公告',
  'View security advisories': '查看安全公告',
  'View and manage repository security advisories.': '查看并管理仓库安全公告。',
  'Clear current search query, filters, and sorts': '清除当前搜索查询、筛选和排序',
  published: '已发布',
  by: '由',
  Low: '低',
  Moderate: '中',
  High: '高',
  Critical: '严重',

  // 安全公告详情
  Package: '软件包',
  'Affected versions': '受影响的版本',
  'Patched versions': '已修复版本',
  Impact: '影响',
  Patches: '补丁',
  Workarounds: '变通方法',
  Details: '详情',
  Severity: '严重性',
  'CVSS overall score': 'CVSS 总评分',
  'This score calculates overall vulnerability severity from 0 to 10 and is based on the Common Vulnerability Scoring System (CVSS).':
    '该评分基于通用漏洞评分系统（CVSS）计算 0 到 10 的漏洞总体严重程度。',
  'CVSS v3 base metrics': 'CVSS v3 基础指标',
  'Attack vector': '攻击途径',
  'Attack complexity': '攻击复杂度',
  'Privileges required': '所需权限',
  'User interaction': '用户交互',
  Scope: '影响范围',
  Confidentiality: '机密性',
  Integrity: '完整性',
  Availability: '可用性',
  None: '无',
  Required: '需要',
  Unchanged: '不变',
  'Learn more about base metrics': '进一步了解基础指标',
  'Attack vector:': '攻击途径：',
  'Attack complexity:': '攻击复杂度：',
  'Privileges required:': '所需权限：',
  'User interaction:': '用户交互：',
  'Scope:': '影响范围：',
  'Confidentiality:': '机密性：',
  'Integrity:': '完整性：',
  'Availability:': '可用性：',
  'More severe the more the remote (logically and physically) an attacker can be in order to exploit the vulnerability.':
    '攻击者在逻辑和物理上距离越远即可利用漏洞，评分越高。',
  'More severe for the least complex attacks.': '攻击复杂度越低，评分越高。',
  'More severe if no privileges are required.': '无需任何权限时，评分越高。',
  'More severe when no user interaction is required.': '无需用户交互时，评分越高。',
  'More severe when a scope change occurs, e.g. one vulnerable component impacts resources in components beyond its security scope.':
    '发生影响范围变更时评分越高，例如一个存在漏洞的组件影响到其安全范围之外的组件资源。',
  'More severe when loss of data confidentiality is highest, measuring the level of data access available to an unauthorized user.':
    '数据机密性损失越大评分越高，衡量未授权用户可获取的数据访问级别。',
  'More severe when loss of data integrity is highest, measuring the consequence of data modification possible by an unauthorized user.':
    '数据完整性损失越大评分越高，衡量未授权用户可能篡改数据造成的后果。',
  'More severe when the loss of impacted component availability is highest.':
    '受影响组件的可用性损失越大，评分越高。',
  'CVE ID': 'CVE 编号',
  Weaknesses: '弱点',
  Weakness: '弱点',
  'Learn more on MITRE.': '在 MITRE 了解更多。',
  Credits: '致谢',
  Reporter: '报告者',
  'Remediation developer': '修复开发者',
  Analyst: '分析者',

  // Dependabot 警报
  'Dependabot alerts': 'Dependabot 警报',
  'Dependabot alert': 'Dependabot 警报',
  'Dependabot security updates': 'Dependabot 安全更新',
  'Dependabot secrets': 'Dependabot 密钥',
  'Enable Dependabot alerts': '启用 Dependabot 警报',
  'Disable Dependabot alerts': '禁用 Dependabot 警报',
  'Enable Dependabot security updates': '启用 Dependabot 安全更新',
  'Disable Dependabot security updates': '禁用 Dependabot 安全更新',
  'Enable all Dependabot alerts': '启用所有 Dependabot 警报',
  'Disable all Dependabot alerts': '禁用所有 Dependabot 警报',
  'Enable all Dependabot security updates': '启用所有 Dependabot 安全更新',
  'Disable all Dependabot security updates': '禁用所有 Dependabot 安全更新',
  'Grouped security updates': '分组安全更新',
  'Enable grouped security updates': '启用分组安全更新',
  'Disable grouped security updates': '禁用分组安全更新',
  'Dismissal request dependabot': '关闭请求（Dependabot）',
  'Dependabot alerts: Email digest': 'Dependabot 警报：邮件摘要',
  'Dependabot alerts: New vulnerabilities': 'Dependabot 警报：新漏洞',
  'Learn more about Dependabot': '进一步了解 Dependabot',
  'Learn more about Dependabot (opens in a new tab)': '进一步了解 Dependabot（在新标签页中打开）',
  'Dependency vulnerability checks': '依赖漏洞检查',
  'Receive alerts when vulnerabilities are detected in your dependencies.':
    '当在依赖项中检测到漏洞时接收警报。',
  'Check new dependencies against the GitHub Advisory Database for known vulnerabilities.':
    '对照 GitHub Advisory Database 检查新依赖项是否存在已知漏洞。',
  "Dependabot alerts needs the dependency graph to be enabled, so we'll turn that on too.":
    'Dependabot 警报需要启用依赖关系图，因此我们会一并启用。',

  // 代码扫描
  'Code scanning': '代码扫描',
  'Code scanning alert': '代码扫描警报',
  'Code scanning alerts': '代码扫描警报',
  'CodeQL code scanning': 'CodeQL 代码扫描',
  'Set up code scanning': '设置代码扫描',
  'Code scanning will be paused': '代码扫描将暂停',
  'Code scanning alert dismissal requests': '代码扫描警报关闭请求',
  'Dismissal request code scanning': '关闭请求（代码扫描）',
  'Review and manage code scanning alert dismissal requests.': '审查并管理代码扫描警报关闭请求。',
  'View and manage code scanning alerts.': '查看并管理代码扫描警报。',
  'Require code scanning results': '要求代码扫描结果',
  'Use CodeQL to scan for security vulnerabilities.': '使用 CodeQL 扫描安全漏洞。',
  'Automatically detect common vulnerabilities and coding errors.': '自动检测常见漏洞和编码错误。',
  'Select the alert severity level for code scanning check runs to fail.':
    '选择会使代码扫描检查运行失败的警报严重级别。',
  'Security alert severity level:': '安全警报严重级别：',
  'Standard alert severity level:': '标准警报严重级别：',
  'Add any third-party code scanning tool.': '添加任意第三方代码扫描工具。',

  // 机密信息扫描
  'Secret scanning alerts': '机密信息扫描警报',
  'Secret scanning alert': '机密信息扫描警报',
  'Secret scanning alert location': '机密信息扫描警报位置',
  'Secret scanning alert dismissal requests': '机密信息扫描警报关闭请求',
  'Secret scanning push protection bypass requests': '机密信息扫描推送保护绕过请求',
  'Dismissal request secret scanning': '关闭请求（机密信息扫描）',
  'Exemption request secret scanning': '豁免请求（机密信息扫描）',
  'Disable secret scanning alerts': '禁用机密信息扫描警报',
  'Secret scanning scan': '机密信息扫描',
  'View and manage secret scanning alerts.': '查看并管理机密信息扫描警报。',
  'View and manage secret scanning alert dismissal requests': '查看并管理机密信息扫描警报关闭请求',
  'Review and manage secret scanning alert dismissal requests':
    '审查并管理机密信息扫描警报关闭请求',
  'Review and manage repository secret scanning push protection bypass requests.':
    '审查并管理仓库机密信息扫描推送保护绕过请求。',
  'Review and manage secret scanning push protection bypass requests.':
    '审查并管理机密信息扫描推送保护绕过请求。',
  'This will disable Secret Protection for your repository.': '这将为您的仓库禁用机密信息保护。',
  'Disable Secret Protection': '禁用机密信息保护',

  // 警报通用状态 / 筛选
  Dismissed: '已忽略',
  Reopen: '重新打开',
  Ecosystem: '生态系统',
  'Search alerts...': '搜索警报…',
  'Automatically open pull requests for alerts with a patch.': '自动为有补丁的警报发起拉取请求。',
  'Dependabot on self-hosted runners': '自托管运行器上的 Dependabot',
  'Dismiss for this repository only': '仅对此仓库关闭',
  'Dismiss for all repositories': '对所有仓库关闭',

  // 其他安全设置文案
  'Enterprise-grade security features': '企业级安全功能',
};

/**
 * GitHub 仓库设置词典 — 导航 / 常规 / 访问与审核
 * @file src/dictionaries/repoSettings.js
 */

const repoSettingsDictionary = {
  // 侧栏导航
  'Code and automation': '代码与自动化',
  'Collaborators and teams': '协作者和团队',
  'Moderation options': '审核选项',
  Rules: '规则',
  Ruleset: '规则集',
  'Custom properties': '自定义属性',

  // 常规（/settings）
  'Require contributors to sign off on web-based commits': '要求贡献者在基于网页的提交上签名',
  "Enabling this setting will require contributors to sign off on commits made through GitHub's web interface. Signing off is a way for contributors to affirm that their commit complies with the repository's terms, commonly the":
    '启用此设置后，贡献者通过 GitHub 网页界面所做的提交都需要签署。签署是贡献者确认其提交符合仓库条款的一种方式，通常指',
  'Developer Certificate of Origin': '开发者原创声明',
  'Developer Certificate of Origin (DCO)': '开发者原创声明（DCO）',
  Wikis: '维基',
  'Restrict editing to users in teams with push access only': '仅限拥有推送权限的团队成员编辑',
  'Wikis host documentation for your repository.': '维基用于承载仓库的文档。',
  Sponsorships: '赞助',
  'Sponsorships help your community know how to financially support this repository.':
    '赞助功能可让社区了解如何为您的仓库提供财务支持。',
  'Preserve this repository': '保留此仓库',
  'Change repository visibility': '更改仓库可见性',
  'Change visibility': '更改可见性',
  'Archive this repository': '归档此仓库',
  'Transfer ownership': '转移所有权',
  'Delete this repository': '删除此仓库',
  'I understand the consequences, archive this repository': '我了解后果，归档此仓库',
  'I want to delete this repository': '我要删除此仓库',
  'Disable branch protection rules': '禁用分支保护规则',
  'Disable branch protection rules enforcement and APIs': '禁用分支保护规则强制执行和 API',
  'For security reasons, you cannot change the visibility of a fork.':
    '出于安全原因，您无法更改复刻的可见性。',
  'Learn more about default branches.': '进一步了解默认分支。',
  'Switch default branch to another branch': '将默认分支切换到其他分支',
  'Update default branch': '更新默认分支',
  'I understand, update the default branch.': '我了解，更新默认分支。',
  'Template repositories let users generate new repositories with the same directory structure, branches, and files.':
    '模板仓库允许用户生成具有相同目录结构、分支和文件的新仓库。',

  // 合并按钮与默认分支说明
  'Allow auto-merge': '允许自动合并',
  'Automatically delete head branches': '自动删除头分支',
  'Allow merge commits': '允许合并提交',
  'Allow squash merging': '允许压缩合并',
  'Allow rebase merging': '允许变基合并',
  Pushes: '推送',
  'Always suggest updating pull request branches': '始终建议更新拉取请求分支',
  'Learn more about auto-merge': '进一步了解自动合并',
  'You can allow setting pull requests to merge automatically once all required reviews and status checks have passed.':
    '您可以在所有必需的审查和状态检查通过后允许自动合并拉取请求。',
  'After pull requests are merged, you can have head branches deleted automatically.':
    '拉取请求合并后，您可以自动删除头分支。',
  'When merging pull requests, you can allow any combination of merge commits, squashing, or rebasing. At least one option must be enabled. If you have linear history requirement enabled on any protected branch, you must enable squashing or rebasing.':
    '合并拉取请求时，您可以允许合并提交、压缩或变基的任意组合。必须至少启用一个选项。如果在任何受保护分支上启用了线性历史要求，则必须启用压缩或变基。',
  'The default branch is considered the "base" branch in your repository, against which all pull requests and code commits are automatically made, unless you specify a different branch.':
    '默认分支被视为仓库的“基础”分支；除非您指定其他分支，否则所有拉取请求和代码提交都会自动基于该分支。',
  'Changing your default branch': '更改默认分支',
  'Repository default branch': '仓库默认分支',

  // 访问与审核（/settings/access、/settings/moderation）
  'Manage access': '管理访问权限',
  'Add people': '添加成员',
  'Add teams': '添加团队',
  'Invite collaborators': '邀请协作者',
  'Invite teams or people': '邀请团队或成员',
  'Base role': '基础角色',
  Triage: '分类',
  Maintain: '维护',
  Admin: '管理员',
  'Direct access': '直接访问权限',
  'No outside collaborators': '没有外部协作者',
  'Organization access': '组织访问权限',
  'Reported content': '举报的内容',
  'Temporary interaction limits': '临时互动限制',
  'Users that have not previously committed to the default branch of one of your repositories will be unable to interact with that repository.':
    '之前未在您的某个仓库的默认分支上提交过的用户将无法与该仓库交互。',
  'Limit to users with prior contributions to the default branch': '限制为曾向默认分支贡献的用户',
  'Limit to repository collaborators': '限制为仓库协作者',
  'Limit to existing users': '限制为现有用户',
  '24 hours': '24 小时',
  '3 days': '3 天',
  '1 week': '1 周',
  '1 month': '1 个月',
  '6 months': '6 个月',
};

/**
 * GitHub 仓库设置词典 — 分支保护 / 规则集 / 标签保护 / 部署密钥
 * @file src/dictionaries/repoSettingsProtection.js
 */

const repoSettingsProtectionDictionary = {
  // 分支保护规则（/settings/branches）
  'Branch protection rules': '分支保护规则',
  'Branch protection rule': '分支保护规则',
  'Add branch protection rule': '添加分支保护规则',
  'Add classic branch protection rule': '添加经典分支保护规则',
  'New branch protection rule': '新建分支保护规则',
  'Classic branch protections have not been configured': '尚未配置经典分支保护',
  'Branch name pattern': '分支名称模式',
  'Protect matching branches': '保护匹配的分支',
  'Require a pull request before merging': '合并前要求发起拉取请求',
  'Require approvals': '要求批准',
  'Dismiss stale pull request approvals when new commits are pushed':
    '推送新提交时关闭过时的拉取请求批准',
  'Require review from Code Owners': '要求代码所有者审查',
  'Restrict who can dismiss pull request reviews': '限制可关闭拉取请求审查的人员',
  'Allow specified actors to bypass required pull requests': '允许指定主体绕过必需的拉取请求',
  'Require status checks to pass': '要求状态检查通过',
  'Require status checks to pass before merging': '合并前要求状态检查通过',
  'Require branches to be up to date before merging': '合并前要求分支为最新状态',
  'Require conversation resolution before merging': '合并前要求解决所有对话',
  'Require signed commits': '要求签名提交',
  'Require linear history': '要求线性历史',
  'Require deployments to succeed': '要求部署成功',
  'Require deployments to succeed before merging': '合并前要求部署成功',
  'Lock branch': '锁定分支',
  'Do not allow bypassing the above settings': '不允许绕过上述设置',
  'Allow force pushes': '允许强制推送',
  'Allow deletions': '允许删除',
  'Rules applied to everyone including administrators': '规则应用于包括管理员在内的所有人',
  'Include administrators': '包括管理员',
  'Required status checks': '必需的状态检查',
  'Status checks found in the last week for this repository': '过去一周此仓库中发现的状态检查',
  'Learn more about protected branches': '进一步了解受保护分支',
  'Learn more about repository rules and protected branches.': '进一步了解仓库规则和受保护分支。',
  'Classic branch protections': '经典分支保护',
  'This will hide the branch protection settings and disable branch protection rules for this repository.':
    '这将隐藏分支保护设置并禁用此仓库的分支保护规则。',
  'Disabling branch protection rules allows you to enforce branch and tag protections exclusively with Repository Rules.':
    '禁用分支保护规则后，您可以仅通过仓库规则来强制执行分支和标签保护。',
  'Protect your branches with repository rulesets': '使用仓库规则集保护您的分支',
  'Create a branch ruleset': '创建分支规则集',
  'Use rulesets to request a review when a pull request is opened, on each new push, or while it is still a draft.':
    '使用规则集在拉取请求打开时、每次新推送时，或仍为草稿时请求审查。',
  'Require all commits be made to a non-target branch and submitted via a pull request before they can be merged.':
    '要求所有提交先推送到非目标分支并经拉取请求提交，才能合并。',
  'Prevent merge commits from being pushed to matching refs.': '阻止向匹配的引用推送合并提交。',
  'Prevent users with push access from force pushing to refs.':
    '阻止有推送权限的用户对引用强制推送。',
  'Only allow users with bypass permission to create matching refs.':
    '仅允许有绕过权限的用户创建匹配的引用。',
  'Only allow users with bypass permission to update matching refs.':
    '仅允许有绕过权限的用户更新匹配的引用。',
  'Only allow users with bypass permissions to delete matching refs.':
    '仅允许有绕过权限的用户删除匹配的引用。',

  // 规则集（/settings/rules）
  'New ruleset': '新建规则集',
  'New branch ruleset': '新建分支规则集',
  'New tag ruleset': '新建标签规则集',
  'Create ruleset for default branch': '为默认分支创建规则集',
  'Add branch ruleset': '添加分支规则集',
  'Add tag ruleset': '添加标签规则集',
  'View all rulesets': '查看所有规则集',
  'No rulesets': '没有规则集',
  "You haven't created any rulesets": '您还没有创建任何规则集',
  'Bypass list': '绕过列表',
  'Bypass list is empty': '绕过列表为空',
  'Add bypass': '添加绕过项',
  'Add users to bypass list': '将用户添加到绕过列表',
  'Define branch rules to disable force pushing, prevent branches from being deleted, or require pull requests before merging. Learn more about repository rules and protected branches.':
    '定义分支规则以禁止强制推送、防止分支被删除，或在合并前要求拉取请求。进一步了解仓库规则和受保护分支。',
  'Define whether collaborators can delete or force push and set requirements for any pushes, such as passing status checks or a linear commit history.':
    '定义协作者是否可以删除或强制推送，并为推送设置要求，例如通过状态检查或保持线性提交历史。',
  'Learn more about rulesets': '进一步了解规则集',
  'Block force pushes': '阻止强制推送',
  'Exempt roles, teams, agents, apps, and users from this ruleset by adding them to the bypass list.':
    '将角色、团队、智能体、应用和用户加入绕过列表，即可豁免此规则集。',
  'Level up your tag protections with Repository Rules': '使用仓库规则增强标签保护',
  'Go to rulesets to create new tag rules': '前往规则集创建新的标签规则',
  'Protected tags': '受保护的标签',
  'Protected tags are being deprecated. To continue protecting tags, please migrate to a tag ruleset by August 30th. You can learn more about the sunset in our':
    '受保护的标签功能正在被弃用。要继续保护标签，请在 8 月 30 日前迁移到标签规则集。您可以在我们的',
  'New tag protection rule': '新建标签保护规则',
  'Add tag protection rule': '添加标签保护规则',
  'Tag protection rules': '标签保护规则',
  'Tag name pattern': '标签名称模式',

  // 部署密钥（/settings/keys）
  'Deploy key': '部署密钥',
  'Add deploy key': '添加部署密钥',
  'Add new deploy key': '添加新部署密钥',
  'Allow write access': '允许写入权限',
  'There are no deploy keys for this repository': '此仓库没有部署密钥',
  'Deploy keys are SSH keys that grant access to a single repository.':
    '部署密钥是授予单个仓库访问权限的 SSH 密钥。',
};

/**
 * GitHub 仓库设置词典 — Actions / Webhook / 环境 / 代码空间
 * @file src/dictionaries/repoSettingsAutomation.js
 */

const repoSettingsAutomationDictionary = {
  // Actions 常规（/settings/actions）
  'Actions permissions': 'Actions 权限',
  'Disable actions': '禁用 Actions',
  'Allow all actions and reusable workflows': '允许所有 Actions 和可复用工作流',
  'Allow enterprise actions and reusable workflows': '允许企业级 Actions 和可复用工作流',
  'Allow select actions and reusable workflows': '允许选定的 Actions 和可复用工作流',
  'Allow or block specified actions and reusable workflows':
    '允许或阻止指定的 Actions 和可复用工作流',
  'Enter a comma-separated list of actions and reusable workflows':
    '输入以逗号分隔的 Actions 和可复用工作流列表',
  'Require actions to be pinned to a full-length commit SHA':
    '要求 Actions 固定到完整长度的提交 SHA',
  'The Actions tab is hidden and no workflows can run.':
    'Actions 选项卡会被隐藏，任何工作流都无法运行。',
  'Learn more about allowing specific actions and reusable workflows to run.':
    '进一步了解如何允许特定的 Actions 和可复用工作流运行。',
  'Workflow permissions': '工作流权限',
  'Read and write permissions': '读写权限',
  'Read repository contents and packages permissions': '读取仓库内容与软件包的权限',
  'Allow GitHub Actions to create and approve pull requests':
    '允许 GitHub Actions 创建并批准拉取请求',
  'Workflows have read and write permissions in the repository for all scopes.':
    '工作流在仓库中对所有范围都具有读写权限。',
  'Workflows have read permissions in the repository for the contents and packages scopes only.':
    '工作流在仓库中仅对内容和软件包范围具有读取权限。',
  'Choose the default permissions granted to the GITHUB_TOKEN when running workflows in this repository. You can specify more granular permissions in the workflow using YAML.':
    '选择在此仓库中运行工作流时授予 GITHUB_TOKEN 的默认权限。您可以在工作流中使用 YAML 指定更细粒度的权限。',
  'Save workflow permissions settings': '保存工作流权限设置',

  // 复刻拉取请求工作流批准（/settings/actions）
  'Fork pull request workflows from outside collaborators': '来自外部协作者的复刻拉取请求工作流',
  'Require approval for all external contributors': '要求所有外部贡献者获得批准',
  'Require approval for first-time contributors': '要求首次贡献者获得批准',
  'Require approval for first-time contributors who are new to GitHub':
    '要求新加入 GitHub 的首次贡献者获得批准',
  'Require approval for workflow runs': '工作流运行需要批准',
  'All users that are not a member or owner of this repository will require approval to run workflows.':
    '所有不是此仓库成员或所有者的用户都需要获得批准才能运行工作流。',
  'Only users who have never had a commit or pull request merged into this repository will require approval to run workflows.':
    '只有从未向此仓库提交过提交或合并过拉取请求的用户，才需要在运行工作流前获得批准。',
  'Only users who are both new on GitHub and who have never had a commit or pull request merged into this repository will require approval to run workflows.':
    '只有同时满足“GitHub 新用户”且“从未向此仓库提交过提交或合并过拉取请求”的用户，才需要在运行工作流前获得批准。',
  'Save fork pull request workflows setting': '保存复刻拉取请求工作流设置',
  'Learn more about approving workflows.': '进一步了解如何批准工作流。',

  // 运行器与构建产物保留（/settings/actions/runners）
  Runners: '运行器',
  'Self-hosted runners': '自托管运行器',
  'New self-hosted runner': '新建自托管运行器',
  'Standard GitHub runner': '标准 GitHub 运行器',
  'There are no runners configured': '尚未配置任何运行器',
  'Runner type': '运行器类型',
  'Host your own runners and customize the environment used to run jobs in your GitHub Actions workflows.':
    '托管您自己的运行器，并自定义 GitHub Actions 工作流中用于运行作业的环境。',
  'Learn more about self-hosted runners': '进一步了解自托管运行器',
  'Learn more about using runners': '进一步了解如何使用运行器',
  'Artifact and log retention': '构建产物和日志保留期',
  'Choose the repository settings for checks, workflow runs, statuses, artifacts, and logs.':
    '选择检查、工作流运行、状态、构建产物和日志的仓库设置。',
  'Learn more about the check, workflow run, status, artifact and log retention policy.':
    '进一步了解检查、工作流运行、状态、构建产物和日志的保留策略。',

  // Webhook（/settings/hooks）
  Webhook: 'Webhook',
  'Add webhook': '添加 Webhook',
  "Webhooks allow external services to be notified when certain events happen. When the specified events happen, we'll send a POST request to each of the URLs you provide. Learn more in our":
    'Webhook 允许在特定事件发生时通知外部服务。当指定事件发生时，我们会向您提供的每个 URL 发送 POST 请求。进一步了解请参阅我们的',
  'Webhooks Guide': 'Webhook 指南',
  'Payload URL': '负载 URL',
  'Content type': '内容类型',
  Secret: '密钥',
  'SSL verification': 'SSL 验证',
  'Enable SSL verification': '启用 SSL 验证',
  'Which events would you like to trigger this webhook?': '您希望哪些事件触发此 Webhook？',
  'Just the push event.': '仅推送事件。',
  'Let me select individual events.': '让我选择单独的事件。',
  'Send me everything.': '向我发送所有事件。',
  Inactive: '未激活',
  'Recent Deliveries': '最近的交付',
  'Edit webhook': '编辑 Webhook',
  'Delete webhook': '删除 Webhook',
  Redeliver: '重新交付',
  'Disable, I understand my webhooks may not be secure': '禁用，我了解我的 Webhook 可能不安全',
  'secure your webhooks': '保护您的 Webhook',

  // 环境（/settings/environments）
  Environment: '环境',
  'New environment': '新建环境',
  'No environments': '没有环境',
  'No environments have been configured': '尚未配置任何环境',
  'There are no environments': '没有环境',
  'Deployment branches and tags': '部署分支和标签',
  'Environment secrets': '环境密钥',
  'Environment variables': '环境变量',
  'This environment has no secrets.': '此环境没有密钥。',
  'This environment has no variables.': '此环境没有变量。',
  'Manage environment secrets': '管理环境密钥',
  'Manage environment variables': '管理环境变量',
  'Delete environment': '删除环境',
  'Are you sure you want to delete this environment?': '确定要删除此环境吗？',
  'I understand, delete this environment': '我了解，删除此环境',
  'Deleting an environment will delete all associated secrets, variables, and protection rules.':
    '删除环境将同时删除其关联的所有密钥、变量和保护规则。',
  'Learn more about configuring environments.': '进一步了解如何配置环境。',
  'You can configure environments with protection rules, variables, and secrets.':
    '您可以为环境配置保护规则、变量和密钥。',
  'Manage repository environments.': '管理仓库环境。',

  // Codespaces 预构建（/settings/codespaces）
  'Prebuild configurations speed up Codespace creations significantly by pre-executing all the tasks required to build your development environment.':
    '预构建配置会预先执行构建开发环境所需的全部任务，从而显著加快代码空间的创建速度。',
};

/**
 * GitHub 仓库设置词典 — Pages / 密钥与变量 / 安全扩展 / GitHub 应用
 * @file src/dictionaries/repoSettingsPages.js
 */

const repoSettingsPagesDictionary = {
  // 密钥与变量（/settings/secrets）
  'Actions secrets and variables': 'Actions 密钥和变量',
  'Repository secrets': '仓库密钥',
  'Repository variables': '仓库变量',
  'Organization secrets': '组织密钥',
  'Organization variables': '组织变量',
  'New repository secret': '新建仓库密钥',
  'New repository variable': '新建仓库变量',
  'New organization secret': '新建组织密钥',
  'New organization variable': '新建组织变量',
  'New secret': '新建密钥',
  'New variable': '新建变量',
  'Add secret': '添加密钥',
  'Add variable': '添加变量',
  'This repository has no secrets.': '此仓库没有密钥。',
  'This repository has no variables.': '此仓库没有变量。',
  Variables: '变量',
  Secrets: '密钥',
  'Anyone with collaborator access to this repository can use these secrets and variables for actions. They are not passed to workflows that are triggered by a pull request from a fork.':
    '拥有此仓库协作者权限的任何人都可在 Actions 中使用这些密钥和变量。它们不会传递给由复刻仓库发起的拉取请求所触发的工作流。',
  'Secrets are not passed to forks.': '密钥不会传递给复刻。',
  'Secrets are credentials that are encrypted. Anyone with collaborator access to this repository can use these secrets for Dependabot.':
    '密钥是加密的凭据。任何对此仓库具有协作者访问权限的人都可以将这些密钥用于 Dependabot。',
  'Secrets and variables allow you to manage reusable configuration data. Secrets are':
    '「密钥和变量」让您管理可复用的配置数据。密钥是',
  'Manage Actions repository secrets.': '管理 Actions 仓库密钥。',
  'Manage Actions repository variables.': '管理 Actions 仓库变量。',
  'Manage Actions organization secrets.': '管理 Actions 组织密钥。',
  'Manage Actions organization variables.': '管理 Actions 组织变量。',
  'Manage Dependabot repository secrets.': '管理 Dependabot 仓库密钥。',
  'Manage Dependabot organization secrets.': '管理 Dependabot 组织密钥。',
  'Manage Codespaces Secrets for an organization.': '管理组织的代码空间密钥。',
  'Manage Codespaces user secrets.': '管理代码空间用户密钥。',
  'Learn more about encrypted secrets': '进一步了解加密密钥',
  'Learn more about variables': '进一步了解变量',

  // GitHub Pages（/settings/pages）
  'GitHub Pages is currently disabled. Select a source below to enable GitHub Pages for this repository.':
    'GitHub Pages 当前已禁用。请在下方选择一个来源，为此仓库启用 GitHub Pages。',
  Source: '来源',
  'Deploy from a branch': '从分支部署',
  Folder: '文件夹',
  '/ (root)': '/（根目录）',
  'Enforce HTTPS': '强制 HTTPS',
  'Check again': '再次检查',
  'Visit site': '访问站点',
  'Unpublish site': '取消发布站点',
  'Unpublishing will remove this GitHub Pages site and prevent it from being served, but it will not prevent it from being rebuilt. To completely disable the site, remove the GitHub Actions workflow that builds the page.':
    '取消发布会移除此 GitHub Pages 站点并停止其服务，但无法阻止其重新构建。要彻底停用站点，请移除构建页面的 GitHub Actions 工作流。',
  'Learn more about securing your GitHub Pages site with HTTPS':
    '进一步了解如何使用 HTTPS 保护您的 GitHub Pages 站点',
  'Learn more about the visibility of your GitHub Pages site.':
    '进一步了解 GitHub Pages 站点的可见性。',
  'Learn more about deploying to GitHub Pages using custom workflows':
    '进一步了解如何使用自定义工作流部署到 GitHub Pages',
  'Build and deployment': '构建与部署',
  'Classic Pages experience': '经典 Pages 体验',
  'Pages for static website hosting': '用于静态网站托管的 Pages',
  'Workflow details will appear here once your site has been deployed.':
    '站点部署完成后，工作流详情会显示在这里。',
  'Your site is live at': '您的站点已上线：',
  'Your GitHub Pages site is currently being built from the': '您的 GitHub Pages 站点当前正在从',
  'Remove domain': '移除域名',

  // 安全扩展（/settings/security_analysis）
  'CodeQL analysis': 'CodeQL 分析',
  'Require code quality results': '要求代码质量结果',
  'Set up Dependabot alerts': '设置 Dependabot 警报',
  'Learn more about Dependabot alerts': '进一步了解 Dependabot 警报',
  'Learn more about dependency graph': '进一步了解依赖关系图',
  'Learn more about code scanning': '进一步了解代码扫描',
  'Learn more about secret scanning': '进一步了解机密信息扫描',
  'Security and analysis': '安全与分析',

  // GitHub 应用（/settings/installations）
  'Install GitHub App': '安装 GitHub 应用',
  Uninstall: '卸载',
};

/**
 * 词典分册清单（唯一来源）
 * @file src/dictionaries/registry.js
 * @description 所有词典分册在此登记：构建合并、覆盖率看板、门禁脚本共用同一份清单，
 *   避免「新增分册忘记接入」与「门禁按另一份名单校验」两类漂移。
 *   数组顺序即合并顺序，新增分册必须登记在此，并遵守 docs/coding-style.md §词典归属规则。
 */

/**
 * @typedef {{ group: 'common'|'page', name: string, dict: Record<string, string> }} DictionaryPart
 */

/** @type {DictionaryPart[]} 顺序即合并顺序 */
const DICTIONARY_PARTS = [
  { group: 'common', name: 'nav', dict: navDictionary },
  { group: 'common', name: 'repo', dict: repoDictionary },
  { group: 'common', name: 'pr', dict: prDictionary },
  { group: 'common', name: 'issue', dict: issueDictionary },
  { group: 'common', name: 'miscOrganization', dict: miscOrganizationDictionary },
  { group: 'common', name: 'miscMarketing', dict: miscMarketingDictionary },
  { group: 'common', name: 'miscActions', dict: miscActionsDictionary },
  { group: 'common', name: 'repoUi', dict: repoUiDictionary },
  { group: 'common', name: 'profileActivity', dict: profileActivityDictionary },
  { group: 'common', name: 'marketingFooter', dict: marketingFooterDictionary },
  { group: 'page', name: 'explore', dict: exploreDictionary },
  { group: 'page', name: 'marketplace', dict: marketplaceDictionary },
  { group: 'page', name: 'docsSite', dict: docsSiteDictionary },
  { group: 'page', name: 'marketingPages', dict: marketingPagesDictionary },
  { group: 'page', name: 'pricingCopilot', dict: pricingCopilotDictionary },
  { group: 'page', name: 'pricingFeatures', dict: pricingFeaturesDictionary },
  { group: 'page', name: 'copilotPage', dict: copilotPageDictionary },
  { group: 'page', name: 'settingsProfile', dict: settingsProfileDictionary },
  { group: 'page', name: 'settingsPreferences', dict: settingsPreferencesDictionary },
  { group: 'page', name: 'settingsSecurity', dict: settingsSecurityDictionary },
  { group: 'page', name: 'settingsBilling', dict: settingsBillingDictionary },
  { group: 'page', name: 'settingsWorkspace', dict: settingsWorkspaceDictionary },
  { group: 'page', name: 'settingsDeveloper', dict: settingsDeveloperDictionary },
  { group: 'page', name: 'securityPages', dict: securityPagesDictionary },
  { group: 'page', name: 'repoSettings', dict: repoSettingsDictionary },
  { group: 'page', name: 'repoSettingsProtection', dict: repoSettingsProtectionDictionary },
  { group: 'page', name: 'repoSettingsAutomation', dict: repoSettingsAutomationDictionary },
  { group: 'page', name: 'repoSettingsPages', dict: repoSettingsPagesDictionary },
];

/**
 * 按清单顺序合并若干分册
 * @param {DictionaryPart[]} parts - 分册清单
 * @returns {Record<string, string>} 合并后的词典
 */
function mergeParts(parts) {
  return Object.assign({}, ...parts.map((part) => part.dict));
}

/**
 * 翻译词典合并模块
 * @file src/dictionaries/index.js
 * @description 按 registry.js 的清单合并全部分册；扁平查询表供用户脚本与工作台共用。
 */

/**
 * 合并所有词典为一个完整的词典对象（分册顺序取自 registry.js）
 * @returns {Record<string, string>} 合并后的词典
 */
function mergeAllDictionaries() {
  return mergeParts(DICTIONARY_PARTS);
}

/**
 * LRU缓存管理模块
 * @file src\userscript\core\cacheManager.js
 * @version 1.9.21
 * @date 2026-06-10
 * @author Sut
 * @description 实现LRU缓存策略，用于翻译结果缓存
 */

class CacheManager {
  constructor(maxSize = 2000) {
    this.translationCache = new Map();
    this.maxSize = maxSize;
    this.cacheStats = {
      hits: 0,
      misses: 0,
      evictions: 0,
      size: 0,
    };
  }

  getFromCache(key) {
    const cacheItem = this.translationCache.get(key);

    if (cacheItem && cacheItem.value) {
      cacheItem.timestamp = Date.now();
      cacheItem.accessCount = (cacheItem.accessCount || 0) + 1;
      this.cacheStats.hits++;
      return cacheItem.value;
    }

    this.cacheStats.misses++;
    return null;
  }

  setToCache(key, value, isPageUnloading = false) {
    if (isPageUnloading) {
      return;
    }

    this.checkCacheSizeLimit();

    this.translationCache.set(key, {
      value,
      timestamp: Date.now(),
      accessCount: 1,
    });

    this.cacheStats.size = this.translationCache.size;
  }

  checkCacheSizeLimit() {
    if (this.translationCache.size >= this.maxSize) {
      this.performLRUCacheEviction(this.maxSize);
    }
  }

  performLRUCacheEviction(maxSize) {
    try {
      const targetSize = Math.floor(maxSize * 0.8);
      const cacheEntries = Array.from(this.translationCache.entries());

      cacheEntries.sort(([, itemA], [, itemB]) => {
        if (itemB.timestamp !== itemA.timestamp) {
          return itemB.timestamp - itemA.timestamp;
        }
        return (itemB.accessCount || 0) - (itemA.accessCount || 0);
      });

      const entriesToKeep = cacheEntries.slice(0, targetSize);
      const evictedCount = cacheEntries.length - entriesToKeep.length;

      this.translationCache.clear();
      entriesToKeep.forEach(([key, item]) => {
        this.translationCache.set(key, item);
      });

      this.cacheStats.evictions += evictedCount;
      this.cacheStats.size = this.translationCache.size;
    } catch (_error) {
      const evictCount = Math.max(50, Math.floor(this.translationCache.size * 0.2));
      const oldestEntries = Array.from(this.translationCache.entries())
        .sort(([, itemA], [, itemB]) => itemA.timestamp - itemB.timestamp)
        .slice(0, evictCount);

      oldestEntries.forEach(([key]) => {
        this.translationCache.delete(key);
      });

      this.cacheStats.evictions += evictCount;
      this.cacheStats.size = this.translationCache.size;
    }
  }

  cleanCache() {
    this.checkCacheSizeLimit();
  }

  clearCache() {
    this.translationCache.clear();
    this.cacheStats = {
      hits: 0,
      misses: 0,
      evictions: 0,
      size: 0,
    };
  }

  getStats() {
    return { ...this.cacheStats };
  }
}

/**
 * Trie树数据结构模块
 * @file src\userscript\core\trie.js
 * @version 1.13.34
 * @date 2026-06-09
 * @author Sut
 * @description 高效的字符串匹配数据结构，用于部分匹配翻译
 */

class TrieNode {
  constructor() {
    this.children = new Map();
    this.isEndOfWord = false;
    this.value = null;
    this.length = 0;
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
    this.size = 0;
  }

  insert(word, value) {
    if (!word || typeof word !== 'string' || word.length === 0) {
      return;
    }

    let node = this.root;
    // 与 findAllMatches 的 text[j] 保持一致，按 UTF-16 code unit 建节点：
    // for...of 按 Unicode code point 遍历，emoji 等非 BMP 字符会建成单节点，
    // 查询时取到的是代理项，导致含 emoji 的键永远匹配不上
    for (let i = 0; i < word.length; i += 1) {
      const char = word[i];
      if (!node.children.has(char)) {
        node.children.set(char, new TrieNode());
      }
      node = node.children.get(char);
    }
    node.isEndOfWord = true;
    node.value = value;
    node.length = word.length;
    this.size++;
  }

  findAllMatches(text, minKeyLength = 0) {
    if (!text || typeof text !== 'string' || text.length === 0) {
      return [];
    }

    const matches = [];
    const textLen = text.length;

    for (let i = 0; i < textLen; i++) {
      let node = this.root;

      for (let j = i; j < textLen; j++) {
        const char = text[j];
        if (!node.children.has(char)) {
          break;
        }

        node = node.children.get(char);

        // 只在命中完整词时切片：逐字符拼接会让每次循环都新建字符串，
        // 长文本上退化为 O(长度²) 的分配开销
        if (node.isEndOfWord && j - i + 1 >= minKeyLength) {
          matches.push({
            key: text.slice(i, j + 1),
            value: node.value,
            start: i,
            end: j,
            length: node.length,
          });
        }
      }
    }

    return matches;
  }

  clear() {
    this.root = new TrieNode();
    this.size = 0;
  }

  getSize() {
    return this.size;
  }
}

/**
 * 正则表达式工具
 * @file src/utils/string/regex.js
 */

const MAX_REGEX_LENGTH = 100;
const MAX_REPETITION_COUNT = 5;

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}

function isSafeRegex(pattern) {
  let patternObj = pattern;
  if (typeof patternObj === 'string') {
    patternObj = new RegExp(patternObj);
  }

  const source = patternObj.source;
  let depth = 0;
  let hasNestedRepetition = false;

  for (let i = 0; i < source.length; i++) {
    const char = source[i];

    if (char === '(' && source[i - 1] !== '\\') {
      depth++;
    } else if (char === ')' && source[i - 1] !== '\\') {
      depth--;
    } else if (depth > 0 && /[*+?]/.test(char) && source[i - 1] !== '\\') {
      hasNestedRepetition = true;
      break;
    }
  }

  const longPatternWarning = source.length > MAX_REGEX_LENGTH;
  const hasMultipleRepetitions = (source.match(/[*+?]/g) || []).length > MAX_REPETITION_COUNT;

  return !hasNestedRepetition && !longPatternWarning && !hasMultipleRepetitions;
}

function safeRegExp(pattern, flags = '') {
  try {
    const regex = new RegExp(pattern, flags);
    if (isSafeRegex(regex)) {
      return regex;
    }
    console.warn('[GitHub 中文翻译] 检测到可能存在ReDoS风险的正则表达式:', pattern);
    return null;
  } catch (error) {
    console.warn('[GitHub 中文翻译] 创建正则表达式失败:', error);
    return null;
  }
}

/**
 * 部分匹配翻译模块
 * @file src/userscript/translation-core/partialTranslator.js
 * @version 1.13.34
 * @date 2026-09-22
 * @author Sut
 * @description 使用 Trie 树进行部分匹配翻译；查询上下文由调用方注入，避免与 dictionaryManager 形成循环依赖
 */

const partialTranslator = {
  /**
   * 基于 Trie 树的长词优先部分替换
   * @param {string} text - 待处理文本
   * @param {boolean} [enablePartialMatch] - 是否启用部分匹配
   * @param {{dictionary: Object, dictionaryTrie: Object, regexCache: Map}} [store] - 词典上下文
   * @returns {string|null} 替换结果，无可替换内容时返回 null
   */
  performPartialTranslation(text, enablePartialMatch = false, store = null) {
    if (!enablePartialMatch || !store || !store.dictionaryTrie) {
      return null;
    }

    const textLen = text.length;
    if (textLen < 5) {
      return null;
    }

    const matches = [];
    const minKeyLength = Math.min(4, Math.floor(textLen / 2));
    const potentialMatches = store.dictionaryTrie.findAllMatches(text, minKeyLength);

    for (const match of potentialMatches) {
      const key = match.key;
      const value = store.dictionary[key];
      if (
        !Object.prototype.hasOwnProperty.call(store.dictionary, key) ||
        typeof value !== 'string' ||
        value.startsWith('待翻译: ')
      ) {
        continue;
      }

      if (/^[0-9.,\s()[\]{}/*^$#@!~`|:;"'?>+-]+$/i.test(key)) {
        continue;
      }

      const wordRegexKey = `word_${key}`;
      let wordRegex;

      if (store.regexCache.has(wordRegexKey)) {
        wordRegex = store.regexCache.get(wordRegexKey);
      } else {
        wordRegex = safeRegExp('\\b' + escapeRegExp(key) + '\\b', 'gi');
        if (wordRegex) {
          store.regexCache.set(wordRegexKey, wordRegex);
        } else {
          continue;
        }
      }

      const wordMatches = text.match(wordRegex);

      if (wordMatches && wordMatches.length > 0) {
        matches.push({
          key,
          value,
          length: key.length,
          matches: wordMatches.length,
          regex: wordRegex,
        });
      } else if (/[^\w\s-]/.test(key)) {
        // 只有含符号的键（C++、.NET、Node.js）才允许退化成无边界匹配；
        // 纯字母词退化会把 "TypeScript" 里的 "Type" 拆成「型Script」
        const nonWordRegexKey = `nonword_${key}`;
        let nonWordRegex;

        if (store.regexCache.has(nonWordRegexKey)) {
          nonWordRegex = store.regexCache.get(nonWordRegexKey);
        } else {
          nonWordRegex = safeRegExp(escapeRegExp(key), 'g');
          if (nonWordRegex) {
            store.regexCache.set(nonWordRegexKey, nonWordRegex);
          } else {
            continue;
          }
        }

        matches.push({
          key,
          value,
          length: key.length,
          matches: 1,
          regex: nonWordRegex,
        });
      }
    }

    if (matches.length === 0) {
      return null;
    }

    matches.sort((a, b) => {
      if (b.length !== a.length) {
        return b.length - a.length;
      }
      return b.matches - a.matches;
    });

    let result = text;
    let hasReplaced = false;
    const maxReplacements = Math.min(5, matches.length);

    for (let i = 0; i < maxReplacements; i++) {
      const match = matches[i];
      const newResult = result.replace(match.regex, match.value);

      if (newResult !== result) {
        result = newResult;
        hasReplaced = true;
      }
    }

    return hasReplaced ? result : null;
  },
};

/**
 * 模板规则用的日期格式化工具
 * @file src/userscript/translation-core/patternDates.js
 * @description 月份缩写/全称与「Dec 3」「Nov 30, 2026」这类日期片段的解析，
 *   供 patternRules.js 的规则回填时复用。
 */

/** 月份全称与缩写 → 中文月份数字 */
const MONTH_NUMBERS = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

/** 正则里用的月份名分支：Jan|January|Feb|… */
const MONTH_NAMES = Object.keys(MONTH_NUMBERS).join('|');

/** 月份名（缩写或全称）→ 数字；无法识别返回 null */
function monthNumber(name) {
  return MONTH_NUMBERS[String(name).toLowerCase()] || null;
}

/** 日期里常见的序数后缀去掉后只留数字 */
function dayNumber(raw) {
  return String(raw).replace(/(st|nd|rd|th)$/i, '');
}

/** 「Dec 3」「December 3rd」→「12 月 3 日」；无法识别返回 null */
function formatMonthDay(text) {
  const m = new RegExp(`^(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?$`, 'i').exec(
    String(text).trim(),
  );
  if (!m) return null;
  const month = monthNumber(m[1]);
  if (!month) return null;
  return `${month} 月 ${dayNumber(m[2])} 日`;
}

/** 「Nov 30, 2026」→「2026 年 11 月 30 日」；无法识别返回 null */
function formatFullDate(monthName, day, year) {
  const month = monthNumber(monthName);
  if (!month) return null;
  return `${year} 年 ${month} 月 ${dayNumber(day)} 日`;
}

/**
 * 统计与列表动态文案规则表
 * @file src/userscript/translation-core/patternRulesStats.js
 * @description Insights（Pulse）、Actions、Wiki 等页面的计数与周期类动态文案；
 *   由 patternRules.js 合并进主规则表，匹配逻辑与回填约定保持一致。
 */

/** 英文类数字串：可含千分位逗号 */
const STATS_NUM = '[\\d,]+';

/**
 * Pulse 汇总句：Excluding merges, 1 author has pushed 37 commits to main and ...
 * 数字与单位可能包在相邻的 strong/span 里，DOM 拼接后数字前没有空格
 */
const PULSE_SUMMARY_RE = new RegExp(
  `^Excluding\\s+merges,\\s*(\\d+)\\s+authors?\\s+(?:has|have)\\s+pushed\\s*(${STATS_NUM})\\s+commits?\\s+to\\s+(\\S+)\\s+and\\s*(${STATS_NUM})\\s+commits?\\s+to all branches\\.$`,
  'i',
);

/** 周期时长单位 → 中文 */
const PERIOD_UNITS = {
  day: '天',
  days: '天',
  week: '周',
  weeks: '周',
  month: '个月',
  months: '个月',
  year: '年',
  years: '年',
};

/** 图表类型 / 轴标题的中文映射（Highcharts 无障碍描述） */
const CHART_TYPES = {
  bar: '柱状图',
  line: '折线图',
  area: '面积图',
  pie: '饼图',
  scatter: '散点图',
  column: '柱状图',
};

const CHART_AXIS_LABELS = {
  Commits: '提交',
  Contributions: '贡献',
  Issues: '问题',
  'Pull requests': '拉取请求',
  categories: '分类',
};

/** 图表类型名 → 中文，未收录回退原文 */
function chartTypeName(raw) {
  return CHART_TYPES[String(raw).toLowerCase()] || raw;
}

/** 轴标题 → 中文，未收录回退原文 */
function chartAxisLabel(raw) {
  return CHART_AXIS_LABELS[raw] || raw;
}

const STATS_PATTERN_RULES = [
  {
    name: 'pulse-summary',
    re: PULSE_SUMMARY_RE,
    build: (m) =>
      `排除合并后，${m[1]} 位作者向 ${m[3]} 推送了 ${m[2]} 次提交，并向所有分支推送了 ${m[4]} 次提交。`,
  },
  {
    name: 'author-count',
    re: new RegExp(`^(${STATS_NUM})\\s+authors?$`, 'i'),
    build: (m) => `${m[1]} 位作者`,
  },
  {
    name: 'chart-point-label',
    re: /^(.+?),\s*([\d,]+)\.\s*(Commits|Contributions|Issues|Pull requests)\.$/i,
    build: (m) => {
      const units = {
        commits: '次提交',
        contributions: '次贡献',
        issues: '个问题',
        'pull requests': '个拉取请求',
      };
      const unit = units[String(m[3]).toLowerCase()];
      return unit ? `${m[1]}，${m[2]} ${unit}。` : null;
    },
  },
  {
    name: 'releases-published-by',
    re: new RegExp(
      `^(${STATS_NUM})\\s+releases?\\s+published\\s+by\\s+(${STATS_NUM})\\s+(?:person|people)$`,
      'i',
    ),
    build: (m) => `由 ${m[2]} 人发布了 ${m[1]} 个发行版本`,
  },
  {
    name: 'file-count',
    re: new RegExp(`^(${STATS_NUM})\\s+files?$`, 'i'),
    build: (m) => `${m[1]} 个文件`,
  },
  {
    name: 'commit-count',
    re: new RegExp(`^(${STATS_NUM})\\s+commits?$`, 'i'),
    build: (m) => `${m[1]} 次提交`,
  },
  {
    name: 'on-branch',
    re: /^On\s+([^,]+),$/i,
    build: (m) => `在 ${m[1]} 上，`,
  },
  {
    name: 'to-branch-and',
    re: /^to\s+(\S+)\s+and$/i,
    build: (m) => `至 ${m[1]}，并`,
  },
  {
    name: 'workflow-run-count',
    re: new RegExp(`^(${STATS_NUM})\\s+workflow run(?:s)?$`, 'i'),
    build: (m) => `${m[1]} 个工作流运行`,
  },
  {
    name: 'auto-refresh',
    re: /^Auto-refresh:\s*(\d+)s$/i,
    build: (m) => `自动刷新：${m[1]} 秒`,
  },
  {
    name: 'revision-count',
    re: new RegExp(`^(${STATS_NUM})\\s+revisions?$`, 'i'),
    build: (m) => `${m[1]} 个修订版本`,
  },
  {
    name: 'period-duration',
    re: /^(\d+)\s+(days?|weeks?|months?|years?)$/i,
    build: (m) => {
      const unit = PERIOD_UNITS[String(m[2]).toLowerCase()];
      return unit ? `${m[1]} ${unit}` : null;
    },
  },
  {
    name: 'chart-summary',
    re: /^(Bar|Line|Area|Pie|Scatter|Column)\s+chart with\s+([\d,]+)\s+(?:bars?|points?|series|slices?)\.$/i,
    build: (m) => `${chartTypeName(m[1])}，包含 ${m[2]} 项。`,
  },
  {
    name: 'chart-x-axis',
    re: /^The chart has (\d+) X axis displaying (.+)\.$/i,
    build: (m) => `图表有 ${m[1]} 个 X 轴，显示 ${chartAxisLabel(m[2])}。`,
  },
  {
    name: 'chart-y-axis',
    re: /^The chart has (\d+) Y axis displaying (.+?)\.(?: Data ranges from (.+) to (.+)\.)?$/i,
    build: (m) => {
      const base = `图表有 ${m[1]} 个 Y 轴，显示 ${chartAxisLabel(m[2])}。`;
      return m[3] && m[4] ? `${base}数据范围为 ${m[3]} 至 ${m[4]}。` : base;
    },
  },
  {
    name: 'view-as-data-table',
    re: /^View as data table,\s*(.+)$/i,
    build: (m) => `以数据表查看，${m[1] === 'Chart' ? '图表' : m[1]}`,
  },
  {
    name: 'wiki-edited-page',
    re: /^(.+?)\s+edited this page$/i,
    build: (m) => `${m[1]} 编辑了此页面`,
  },
  {
    name: 'page-number',
    re: /^Page\s+(\d+)$/i,
    build: (m) => `第 ${m[1]} 页`,
  },
  {
    name: 'standalone-and',
    re: /^and$/i,
    build: () => '和',
  },
];

/**
 * 计数 / 统计类动态文案规则表
 * @file src/userscript/translation-core/patternRulesCounts.js
 * @description 「12 stars today」「3 comments」「4 of 7 tasks」这类带数字的统计文案；
 *   数字原样回填，只翻译单位与句式。由 patternRules.js 合并进主规则表。
 */

/** 英文类数字串：可含千分位逗号 */
const COUNT_NUM = '[\\d,]+';

/** 带 k/m 后缀的缩写数字（如 12.3k） */
const COUNT_ABBR_NUM = '[\\d,.]+[km]?';

const COUNT_PATTERN_RULES = [
  {
    name: 'stars-today',
    re: new RegExp(`^(${COUNT_NUM})\\s+stars?\\s+today$`, 'i'),
    build: (m) => `今日新增 ${m[1]} 个星标`,
  },
  {
    name: 'stars-count',
    re: new RegExp(`^(${COUNT_ABBR_NUM})\\s+stars?$`, 'i'),
    build: (m) => `${m[1]} 个星标`,
  },
  {
    name: 'forks-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+forks?$`, 'i'),
    build: (m) => `${m[1]} 个复刻`,
  },
  {
    name: 'watchers-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+watch(?:er|ers)$`, 'i'),
    build: (m) => `${m[1]} 位关注者`,
  },
  {
    name: 'comments-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+comments?$`, 'i'),
    build: (m) => `${m[1]} 条评论`,
  },
  {
    name: 'releases-count',
    re: new RegExp(`^\\+?\\s*(${COUNT_NUM})\\s+releases?$`, 'i'),
    build: (m) => `${m[1]} 个发布版本`,
  },
  {
    name: 'contributors-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+contributors?$`, 'i'),
    build: (m) => `${m[1]} 位贡献者`,
  },
  {
    name: 'followers-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+followers?$`, 'i'),
    build: (m) => `${m[1]} 位关注者`,
  },
  {
    name: 'following-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+following$`, 'i'),
    build: (m) => `关注 ${m[1]} 人`,
  },
  {
    name: 'issues-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+issues?$`, 'i'),
    build: (m) => `${m[1]} 个问题`,
  },
  {
    name: 'pull-requests-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+pull requests?$`, 'i'),
    build: (m) => `${m[1]} 个拉取请求`,
  },
  {
    name: 'linked-pull-requests-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+linked pull requests?$`, 'i'),
    build: (m) => `${m[1]} 个关联的拉取请求`,
  },
  {
    name: 'tasks-progress',
    re: new RegExp(`^(${COUNT_NUM})\\s+of\\s+(${COUNT_NUM})\\s+tasks?$`, 'i'),
    build: (m) => `${m[1]} / ${m[2]} 项任务`,
  },
  {
    name: 'tasks-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+tasks?$`, 'i'),
    build: (m) => `${m[1]} 项任务`,
  },
  {
    name: 'results-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+results?$`, 'i'),
    build: (m) => `${m[1]} 条结果`,
  },
  {
    name: 'starred-this-repository',
    re: new RegExp(`^(${COUNT_NUM})\\s+users?\\s+starred\\s+this\\s+repository$`, 'i'),
    build: (m) => `${m[1]} 位用户星标了此仓库`,
  },
  {
    name: 'tags-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+tags?$`, 'i'),
    build: (m) => `${m[1]} 个标签`,
  },
  {
    name: 'branches-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+branches$`, 'i'),
    build: (m) => `${m[1]} 个分支`,
  },
  {
    name: 'checks-passing',
    re: /^(\d+)\/(\d+) checks? passing$/i,
    build: (m) => `${m[1]}/${m[2]} 项检查通过`,
  },
  {
    name: 'linked-issues-for-pull-request',
    re: new RegExp(`^(${COUNT_NUM})\\s+linked issues? for pull requests? (.+)$`, 'i'),
    build: (m) => `${m[1]} 个关联问题，对应拉取请求 ${m[2]}`,
  },
];

/**
 * 页面语句类动态文案规则表
 * @file src/userscript/translation-core/patternRulesPages.js
 * @description 日期前缀、实体关系句、贡献活动与营销页动态句；由 patternRules.js 合并。
 */

/** 英文数字串 */
const PAGE_NUM = '[\\d,]+';

/** 时间单位 → 中文 */
const PAGE_TIME_UNITS = {
  second: '秒',
  minute: '分钟',
  hour: '小时',
  day: '天',
  week: '周',
  month: '个月',
  year: '年',
};

/** 状态词 → 中文 */
const STATUS_LABELS = {
  open: '打开',
  closed: '已关闭',
  merged: '已合并',
  draft: '草稿',
};

/** `on Dec 15, 2026` → `于 2026 年 12 月 15 日` */
function onFullDate(m) {
  const date = formatFullDate(m[1], m[2], m[3]);
  return date ? `于 ${date}` : null;
}

/** `on Dec 15` → `于 12 月 15 日` */
function onMonthDay(m) {
  const date = formatMonthDay(`${m[1]} ${m[2]}`);
  return date ? `于 ${date}` : null;
}

/** `Published 2 minutes ago` → `发布于 2 分钟前` */
function publishedAgo(m) {
  const unit = PAGE_TIME_UNITS[String(m[2]).toLowerCase()];
  return unit ? `发布于 ${m[1]} ${unit}前` : null;
}

const PAGE_PATTERN_RULES = [
  {
    name: 'on-full-date',
    re: new RegExp(`^on\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?,\\s*(\\d{4})$`, 'i'),
    build: onFullDate,
  },
  {
    name: 'on-month-day',
    re: new RegExp(`^on\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?$`, 'i'),
    build: onMonthDay,
  },
  {
    name: 'published-ago',
    re: /^Published\s+(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/i,
    build: publishedAgo,
  },
  {
    name: 'published-date',
    re: new RegExp(
      `^Published\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?,\\s*(\\d{4})$`,
      'i',
    ),
    build: (m) => {
      const date = formatFullDate(m[1], m[2], m[3]);
      return date ? `发布于 ${date}` : null;
    },
  },
  {
    name: 'topic-prefix',
    re: /^Topic:\s*(.+)$/i,
    build: (m) => `话题：${m[1]}`,
  },
  {
    name: 'repository-menu-prefix',
    re: /^Repository menu:\s*(.+)$/i,
    build: (m) => `仓库菜单：${m[1]}`,
  },
  {
    name: 'status-prefix',
    re: /^Status:\s*(Open|Closed|Merged|Draft)\.?$/i,
    build: (m) => {
      const label = STATUS_LABELS[String(m[1]).toLowerCase()];
      return label ? `状态：${label}` : null;
    },
  },
  {
    name: 'branch-suffix',
    re: /^([A-Za-z0-9._/-]+)\s+branch$/i,
    build: (m) => `${m[1]} 分支`,
  },
  {
    name: 'commits-by',
    re: /^commits by (.+)$/i,
    build: (m) => `由 ${m[1]} 提交`,
  },
  {
    name: 'commit-sha',
    re: /^Commit ([0-9a-f]{7,40})$/i,
    build: (m) => `提交 ${m[1]}`,
  },
  {
    name: 'member-of-organization',
    re: /^This user is a member of the (.+) organization\.?$/i,
    build: (m) => `此用户是 ${m[1]} 组织的成员`,
  },
  {
    name: 'previously-committed-repository',
    re: /^This user has previously committed to the (.+) repository\.?$/i,
    build: (m) => `此用户曾向 ${m[1]} 仓库提交过`,
  },
  {
    name: 'filter-by-field',
    re: /^Filter by (label|author|assignee|reviewer|project|milestone) (.+)$/i,
    build: (m) => {
      const fields = {
        label: '标签',
        author: '作者',
        assignee: '负责人',
        reviewer: '审核者',
        project: '项目',
        milestone: '里程碑',
      };
      const field = fields[String(m[1]).toLowerCase()];
      return field ? `按${field}筛选：${m[2]}` : null;
    },
  },
  {
    name: 'that-received-comments',
    re: new RegExp(`^that received (${PAGE_NUM})\\s+comments?$`, 'i'),
    build: (m) => `并获得 ${m[1]} 条评论`,
  },
  {
    name: 'home-location',
    re: /^Home location:\s*(.+)$/i,
    build: (m) => `居住地：${m[1]}`,
  },
  {
    name: 'percent-commits-month',
    re: /^(\d+)%\s+of\s+commits?\s+in\s+(.+?)\s+were\s+made\s+to\s+(.+)$/i,
    build: (m) => {
      const month = monthNumber(m[2]);
      const monthLabel = month ? `${month} 月` : m[2];
      return `${monthLabel}的提交中有 ${m[1]}% 提交至 ${m[3]}`;
    },
  },
  {
    name: 'contribution-activity-year',
    re: /^Contribution activity in (\d{4})$/i,
    build: (m) => `${m[1]} 年贡献活动`,
  },
  {
    name: 'contribution-activity-range',
    re: /^Contribution activity in (\d{4}), (\d+) of (\d+)$/i,
    build: (m) => `${m[1]} 年贡献活动（${m[2]} / ${m[3]}）`,
  },
  {
    name: 'see-collection-items',
    re: new RegExp(`^See the (${PAGE_NUM})\\s+items? in this collection$`, 'i'),
    build: (m) => `查看此合集中的 ${m[1]} 项`,
  },
  {
    name: 'testimonial-page',
    re: /^Testimonial (\d+) of (\d+)$/i,
    build: (m) => `客户评价 ${m[1]}，共 ${m[2]}`,
  },
  {
    name: 'go-to-testimonial',
    re: /^Go to testimonial (\d+)$/i,
    build: (m) => `转到客户评价 ${m[1]}`,
  },
  {
    name: 'select-language-current',
    re: /^Select language:\s*current language is (.+)$/i,
    build: (m) => `选择语言：当前语言为 ${m[1]}`,
  },
];

/**
 * 属性 / 标签类动态文案规则表
 * @file src/userscript/translation-core/patternRulesExtra.js
 * @description 文件列表属性、视图链接、筛选与赞助等带变量的短标签；
 *   由 patternRules.js 合并进主规则表。
 */

/** 审查筛选值 → 中文 */
const REVIEW_LABELS = {
  approved: '已批准',
  'changes requested': '已请求更改',
  'review required': '需要审查',
  'requested changes': '已请求更改',
  dismissed: '已忽略',
};

const EXTRA_PATTERN_RULES = [
  {
    name: 'no-security-policy-file',
    re: /^This project has not set up a SECURITY\.md file yet\.$/i,
    build: () => '此项目尚未创建 SECURITY.md 文件。',
  },
  {
    name: 'advisories-filter',
    re: /^Filter advisories:?\s*(.*)$/i,
    build: (m) => (m[1] ? `筛选安全公告：${m[1]}` : '筛选安全公告'),
  },
  {
    name: 'more-info-below-label',
    re: /^(.+)\. More information available below\.$/i,
    build: (m) => `${m[1]}。更多信息见下方。`,
  },
  {
    name: 'filter-by-review',
    re: /^Filter by review:\s*(.+)$/i,
    build: (m) => {
      const label = REVIEW_LABELS[String(m[1]).trim().toLowerCase()];
      return label ? `按审查筛选：${label}` : null;
    },
  },
  {
    name: 'inline-with-prefix',
    re: /^With$/,
    build: () => '使用',
  },
  {
    name: 'by-prefix',
    re: /^by$/i,
    build: () => '由',
  },
  {
    name: 'insights-heading',
    re: /^Insights:\s*(.+)$/i,
    build: (m) => `洞察：${m[1]}`,
  },
  {
    name: 'was-state',
    re: /^was\s+(merged|closed|opened|reopened)$/i,
    build: (m) => {
      const states = {
        merged: '已合并',
        closed: '已关闭',
        opened: '已打开',
        reopened: '已重新打开',
      };
      return states[String(m[1]).toLowerCase()] || null;
    },
  },
  {
    name: 'view-prefix',
    re: /^View (.+)$/i,
    build: (m) => `查看 ${m[1]}`,
  },
  {
    name: 'sponsor-prefix',
    re: /^Sponsor @(.+)$/i,
    build: (m) => `赞助 @${m[1]}`,
  },
  {
    name: 'go-to-page',
    re: /^Go to (.+) page$/i,
    build: (m) => `前往 ${m[1]} 页面`,
  },
  {
    name: 'file-entry-label',
    re: /^(.+), \((Directory|File)\)$/i,
    build: (m) => {
      const kind = String(m[2]).toLowerCase() === 'directory' ? '目录' : '文件';
      return `${m[1]}（${kind}）`;
    },
  },
  {
    name: 'footnote-number',
    re: /^Footnote (\d+)$/i,
    build: (m) => `脚注 ${m[1]}`,
  },
];

/**
 * 动态文案规则表
 * @file src/userscript/translation-core/patternRules.js
 * @description 与 patternTranslations.js 分工：这里只放「怎么识别、怎么回填」，
 *   那边负责在页面上收集文本节点、按整串匹配。
 *   规则顺序即优先级，靠前的先试——「Updated 7 minutes ago」必须排在裸的
 *   「7 minutes ago」之前，否则前半截会被吞掉。
 */

/** 英文类数字串：可含千分位逗号 */
const NUM = '[\\d,]+';

/** 英文时间单位的单复数 → 中文 */
const TIME_UNITS = {
  second: '秒',
  minute: '分钟',
  hour: '小时',
  day: '天',
  week: '周',
  month: '个月',
  year: '年',
};

const TIME_UNIT_NAMES = Object.keys(TIME_UNITS).join('|');

/** 词级相对时间（GitHub 更早的记录不再给数字，只给这些词） */
const RELATIVE_WORDS = {
  yesterday: '昨天',
  today: '今天',
  'last week': '上周',
  'last month': '上个月',
  'last year': '去年',
  'just now': '刚刚',
};

const RELATIVE_WORD_NAMES = Object.keys(RELATIVE_WORDS)
  .map((w) => w.replace(/ /g, '\\s+'))
  .join('|');

/** 取出词级相对时间的中文写法（键里的空格允许任意空白） */
function relativeWord(raw) {
  const key = String(raw).toLowerCase().replace(/\s+/g, ' ').trim();
  return RELATIVE_WORDS[key] || null;
}

/** 相对时间短语：7 minutes ago → 7 分钟前；Updated 1 hour ago → 更新于 1 小时前 */
function relativeTime(match, amountIndex, unitIndex) {
  const unit = TIME_UNITS[String(match[unitIndex]).toLowerCase()];
  if (!unit) return null;
  return `${match[amountIndex]} ${unit}前`;
}

/** 规则表：re 负责识别，build 负责回填 */
const PATTERN_RULES = [
  ...STATS_PATTERN_RULES,
  {
    name: 'contributions-in-last-year',
    re: new RegExp(`^(${NUM})\\s*contributions?\\s*in\\s*the\\s*last\\s*year$`, 'i'),
    build: (m) => `过去一年 ${m[1]} 次贡献`,
  },
  {
    name: 'created-commits-in-repositories',
    re: new RegExp(
      `^Created\\s+(${NUM})\\s+commit(?:s)?\\s+in\\s+(${NUM})\\s+repositor(?:y|ies)$`,
      'i',
    ),
    build: (m) => `创建了 ${m[1]} 次提交，涉及 ${m[2]} 个仓库`,
  },
  {
    name: 'created-repositories',
    re: new RegExp(`^Created\\s+(${NUM})\\s+repositor(?:y|ies)$`, 'i'),
    build: (m) => `创建了 ${m[1]} 个仓库`,
  },
  {
    name: 'contribution-date',
    re: new RegExp(
      `^This\\s+contribution\\s+was\\s+made\\s+on\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\.?$`,
      'i',
    ),
    build: (m) => {
      const date = formatMonthDay(`${m[1]} ${m[2]}`);
      return date ? `此贡献产生于 ${date}` : null;
    },
  },
  {
    name: 'month-and-year',
    re: new RegExp(`^(${MONTH_NAMES})\\s+(\\d{4})$`, 'i'),
    build: (m) => {
      const month = monthNumber(m[1]);
      return month ? `${m[2]} 年 ${month} 月` : null;
    },
  },
  {
    name: 'contributions-on-date',
    re: new RegExp(
      `^(${NUM})\\s*contributions?\\s*on\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\.?$`,
      'i',
    ),
    build: (m) => {
      const date = formatMonthDay(`${m[2]} ${m[3]}`);
      return date ? `${m[1]} 次贡献，${date}` : null;
    },
  },
  {
    name: 'no-contributions-on-date',
    re: new RegExp(
      `^No\\s*contributions?\\s*on\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\.?$`,
      'i',
    ),
    build: (m) => {
      const date = formatMonthDay(`${m[1]} ${m[2]}`);
      return date ? `${date}无贡献` : null;
    },
  },
  {
    name: 'updated-ago',
    re: new RegExp(`^Updated\\s+(\\d+)\\s*(${TIME_UNIT_NAMES})s?\\s*ago$`, 'i'),
    build: (m) => {
      const rel = relativeTime(m, 1, 2);
      return rel ? `更新于 ${rel}` : null;
    },
  },
  {
    name: 'updated-date',
    re: new RegExp(`^Updated\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?,\\s*(\\d{4})$`, 'i'),
    build: (m) => {
      const date = formatFullDate(m[1], m[2], m[3]);
      return date ? `更新于 ${date}` : null;
    },
  },
  {
    name: 'date-range',
    re: new RegExp(
      `^(${MONTH_NAMES})\\s+(\\d{1,2}),\\s*(\\d{4})\\s*[–—-]\\s*(${MONTH_NAMES})\\s+(\\d{1,2}),\\s*(\\d{4})$`,
      'i',
    ),
    build: (m) => {
      const from = formatFullDate(m[1], m[2], m[3]);
      const to = formatFullDate(m[4], m[5], m[6]);
      return from && to ? `${from} – ${to}` : null;
    },
  },
  {
    name: 'full-date',
    re: new RegExp(`^(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?,\\s*(\\d{4})$`, 'i'),
    build: (m) => formatFullDate(m[1], m[2], m[3]),
  },
  {
    name: 'updated-just-now',
    re: /^Updated\s+just\s+now$/i,
    build: () => '刚刚更新',
  },
  {
    name: 'updated-relative-word',
    re: new RegExp(`^Updated\\s+(${RELATIVE_WORD_NAMES})$`, 'i'),
    build: (m) => {
      const word = relativeWord(m[1]);
      return word ? `更新于${word}` : null;
    },
  },
  {
    name: 'relative-time',
    re: new RegExp(`^(\\d+)\\s*(${TIME_UNIT_NAMES})s?\\s*ago$`, 'i'),
    build: (m) => relativeTime(m, 1, 2),
  },
  {
    name: 'relative-word',
    re: new RegExp(`^(${RELATIVE_WORD_NAMES})$`, 'i'),
    build: (m) => relativeWord(m[1]),
  },
  ...COUNT_PATTERN_RULES,
  ...PAGE_PATTERN_RULES,
  ...EXTRA_PATTERN_RULES,
];

/**
 * 动态文案翻译模块
 * @file src/userscript/translation-core/patternTranslations.js
 * @description 词典只能整串精确命中，而 GitHub 的统计类文案带变量：
 *   「12,894 contributions in the last year」「Created 338 commits in 21 repositories」。
 *   这里用「数字占位 + 模板回填」处理这类句子，保持离线、不改布局——
 *   只把匹配到的整串文本替换成中文模板，变量原样回填。
 *   识别与回填用的规则表在 patternRules.js。
 */

/** 辅助技术专用文本（sr-only 等）不参与整串匹配 */
const VISUALLY_HIDDEN_PATTERN = /sr-only|srOnly|VisuallyHidden|visually-hidden/;

/** NodeFilter.SHOW_TEXT 的数值常量（个别运行环境没有 NodeFilter 全局） */
const SHOW_TEXT_NODES = 4;

/** 统计类文案默认的文本节点上限，超过即判为“太碎、可能是列表容器” */
const DEFAULT_MAX_TEXT_NODES = 8;

/**
 * 收集元素内参与模板匹配的文本节点
 * @param {HTMLElement} element - 目标元素
 * @param {number} [maxNodes] - 节点数上限
 * @returns {Node[]|null} 文本节点列表；无节点或超过上限返回 null
 * @description 跳过 sr-only 这类只给读屏用的文本：GitHub 把「Expand」等
 *   辅助说明塞在同一按钮里，带上它们整句就对不上模板了。
 */
function collectPatternTextNodes(element, maxNodes = DEFAULT_MAX_TEXT_NODES) {
  if (!element || !element.ownerDocument) return null;
  const walker = element.ownerDocument.createTreeWalker(element, SHOW_TEXT_NODES);
  const nodes = [];

  while (walker.nextNode()) {
    const node = walker.currentNode;
    let parent = node.parentElement;
    let hidden = false;
    while (parent && parent !== element) {
      const cls = parent.getAttribute ? parent.getAttribute('class') : null;
      if (cls && VISUALLY_HIDDEN_PATTERN.test(cls)) {
        hidden = true;
        break;
      }
      parent = parent.parentElement;
    }
    if (hidden) continue;
    if (!(node.nodeValue || '').trim()) continue;
    nodes.push(node);
    if (nodes.length > maxNodes) return null;
  }

  return nodes.length ? nodes : null;
}

/**
 * 按规则表翻译动态文案
 * @param {string} text - 已 trim 的文本
 * @returns {string|null} 命中返回译文，未命中返回 null
 */
function translateByPattern(text) {
  if (!text || typeof text !== 'string') return null;
  const source = text.trim();
  if (!source) return null;

  for (const rule of PATTERN_RULES) {
    let match;
    try {
      match = rule.re.exec(source);
    } catch (_error) {
      continue;
    }
    if (!match) continue;
    const translated = rule.build(match);
    if (translated) return translated;
  }
  return null;
}

/**
 * 标识符识别模块
 * @file src/userscript/translation-core/identifierGuard.js
 * @description 判断文本是否属于仓库名 / 分支名 / topic 这类标识符。
 * 这类文本只认整串精确匹配，不做 Trie 部分匹配，避免被词条拆成中英混排。
 */

/** 形如 owner/repo 的标识符（"Tanox/OpenPNR" 会被 "Open" 命中去翻成 "Tanox/打开PNR"） */
const SLASH_IDENTIFIER_PATTERN = /^[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.-]+)+$/;

/** 连字符/下划线连接的多段标识符（"JD-Auction-Search" → "JD-Auction-搜索"，"DNS_Shield" 同理） */
const DASHED_IDENTIFIER_PATTERN = /^[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)+$/;

/** 驼峰标识符（"SmartHomeQuote" 会被 "Home" 命中去翻成 "Smart首页Quote"）；界面文案极少是这种形态 */
const CAMEL_IDENTIFIER_PATTERN = /^[A-Z][a-z0-9]*(?:[A-Z][a-z0-9]*)+$/;

/**
 * 是否为标识符类文本（应跳过部分匹配）
 * @param {string} text 待判定文本
 * @returns {boolean}
 */
function isIdentifierLikeText(text) {
  return (
    SLASH_IDENTIFIER_PATTERN.test(text) ||
    DASHED_IDENTIFIER_PATTERN.test(text) ||
    CAMEL_IDENTIFIER_PATTERN.test(text)
  );
}

/**
 * 翻译词典管理模块
 * @file src/userscript/translation-core/dictionaryManager.js
 * @version 2.0.1
 * @date 2026-09-30
 * @author Sut
 * @description 管理翻译词典的加载和查询
 */

/** 默认最大词典大小 */
const DEFAULT_MAX_DICT_SIZE = 2000;

/** 哈希表查词：原文 → 大小写变体 → 折叠空白后的单行文本 */
function lookupDictionaryHash(dictionaryHash, normalizedText) {
  let result = dictionaryHash.get(normalizedText);
  if (result == null && normalizedText.length <= MAX_KEY_LENGTH_FOR_CASE_VARIANTS) {
    const lower = normalizedText.toLowerCase();
    result = dictionaryHash.get(lower) || dictionaryHash.get(normalizedText.toUpperCase());
  }
  // 带换行/多空白的标题与段落：折叠空白后按单行词条再查一次
  if (result == null && /\n|\s{2,}/.test(normalizedText)) {
    const collapsed = normalizedText.replace(/\s+/g, ' ');
    result = dictionaryHash.get(collapsed) || dictionaryHash.get(collapsed.toLowerCase());
  }
  return result;
}

const dictionaryManager = {
  dictionary: {},
  dictionaryHash: new Map(),
  dictionaryTrie: null,
  regexCache: new Map(),
  cacheManager: null,

  init() {
    try {
      let startTime;
      if (CONFIG.debugMode) {
        startTime = Date.now();
      }

      this.cacheManager = new CacheManager(
        CONFIG.performance?.maxDictSize || DEFAULT_MAX_DICT_SIZE,
      );
      this.dictionary = mergeAllDictionaries();
      this.dictionaryHash.clear();
      this.dictionaryTrie = new Trie();
      this.regexCache.clear();

      // 构建哈希表与 Trie 树：哈希用于精确查询，Trie 用于部分匹配
      Object.keys(this.dictionary).forEach((key) => {
        const value = this.dictionary[key];
        // 有效词条口径与工作台看板、导入校验共用 entry-rules：数字/对象值、
        // 空值与「待翻译: 」占位一律跳过，避免 startsWith 抛错清空整份词典
        if (isTranslatableEntry(key, value)) {
          // 原始键
          this.dictionaryHash.set(key, value);
          // 小写键（用于大小写不敏感匹配）
          if (key.length <= MAX_KEY_LENGTH_FOR_CASE_VARIANTS) {
            this.dictionaryHash.set(key.toLowerCase(), value);
            this.dictionaryHash.set(key.toUpperCase(), value);
          }
          this.dictionaryTrie.insert(key, value);
        }
      });

      if (CONFIG.debugMode) {
        console.log(`[GitHub 中文翻译] 词典初始化耗时: ${Date.now() - startTime}ms`);
        console.log(`[GitHub 中文翻译] 词典条目数量: ${Object.keys(this.dictionary).length}`);
        console.log(`[GitHub 中文翻译] 哈希表条目数量: ${this.dictionaryHash.size}`);
      }
    } catch (error) {
      console.error('[GitHub 中文翻译] 词典初始化失败:', error);
      this.dictionary = {};
      this.dictionaryHash.clear();
    }
  },

  getTranslatedText(text, exactOnly = false) {
    if (!text || typeof text !== 'string' || text.trim() === '') {
      return text;
    }

    const normalizedText = text.trim();
    const useCache = !exactOnly && CONFIG.performance?.enableTranslationCache;
    const allowPartial = !exactOnly && CONFIG.performance?.enablePartialMatch;

    // 检查最小文本长度
    if (normalizedText.length < (CONFIG.performance?.minTextLengthToTranslate || 3)) {
      return null;
    }

    // 检查缓存（属性精确查询不读写共享缓存，避免与部分匹配结果互相污染）
    if (useCache) {
      const cachedResult = this.cacheManager.getFromCache(normalizedText);
      if (cachedResult !== null) {
        return cachedResult;
      }
    }

    // 查询哈希表（原文 → 大小写变体 → 折叠空白后的单行文本；未命中统一按「无结果」处理）
    let result = lookupDictionaryHash(this.dictionaryHash, normalizedText);

    // 带变量的统计文案（「12,894 contributions in the last year」等）先走模板规则：
    // 这类句子词典无法整串收录，交给部分匹配又容易把单词拆错，必须在 Trie 之前拦下
    if (result == null) {
      result = translateByPattern(normalizedText);
    }

    // 精确匹配与模板均无结果时，按配置启用 Trie 部分匹配（上下文由本模块注入，避免循环依赖）
    // 但 owner/repo、连字符标识符与驼峰标识符只认整串精确匹配，避免把仓库名里的单词拆开翻
    if (
      result == null &&
      allowPartial &&
      !isIdentifierLikeText(normalizedText) &&
      normalizedText.length <= MAX_PARTIAL_MATCH_TEXT_LENGTH
    ) {
      result = partialTranslator.performPartialTranslation(normalizedText, true, {
        dictionary: this.dictionary,
        dictionaryTrie: this.dictionaryTrie,
        regexCache: this.regexCache,
      });
    }

    // 清理文本中的潜在危险内容
    if (result != null) {
      result = this.sanitizeText(result);
    }

    // 缓存结果（仅缓存有效字符串，避免写入 undefined/null）
    if (useCache && normalizedText.length <= (CONFIG.performance?.maxCachedTextLength || 100)) {
      if (result != null) {
        this.cacheManager.setToCache(normalizedText, result, false);
      }
    }

    return result == null ? null : result;
  },

  sanitizeText(text) {
    // 移除 HTML 标签
    let sanitizedText = text.replace(/<[^>]*>/g, '');
    // 移除事件处理器
    sanitizedText = sanitizedText.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
    // 移除危险协议
    sanitizedText = sanitizedText.replace(/javascript:/gi, '');
    sanitizedText = sanitizedText.replace(/data:/gi, '');
    sanitizedText = sanitizedText.replace(/vbscript:/gi, '');
    // 移除危险元素
    sanitizedText = sanitizedText.replace(/expression\([^)]*\)/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*script/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*iframe/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*object/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*embed/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*link/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*style/gi, '');
    return sanitizedText;
  },

  updateDictionary(newDictionary) {
    try {
      Object.assign(this.dictionary, newDictionary);

      Object.keys(newDictionary).forEach((key) => {
        const value = newDictionary[key];
        // 与 init() 共用同一口径：非法值不得中断本批剩余词条的写入
        if (isTranslatableEntry(key, value)) {
          this.dictionaryHash.set(key, value);
          if (key.length <= MAX_KEY_LENGTH_FOR_CASE_VARIANTS) {
            this.dictionaryHash.set(key.toLowerCase(), value);
            this.dictionaryHash.set(key.toUpperCase(), value);
          }
          this.dictionaryTrie?.insert(key, value);
        }
      });

      if (CONFIG.debugMode) {
        console.log(
          `[GitHub 中文翻译] 词典已更新，新增/修改${Object.keys(newDictionary).length}个条目`,
        );
      }
    } catch (error) {
      console.error('[GitHub 中文翻译] 更新词典失败:', error);
    }
  },
};

/**
 * 翻译引擎性能统计
 * @file src/userscript/translation-core/stats.js
 * @description 引擎与性能面板共用的唯一统计对象；旧版把统计挂在 elementTranslator 实例上，
 *   正文翻译、占位符翻译各自维护一份计数，面板永远只能看到其中一部分。
 */

const initialPerformanceData = {
  translateStartTime: 0,
  translateEndTime: 0,
  elementsProcessed: 0,
  textsTranslated: 0,
  cacheHits: 0,
  cacheMisses: 0,
  cacheEvictions: 0,
  cacheCleanups: 0,
  domOperations: 0,
  domOperationTime: 0,
  networkRequests: 0,
  networkRequestTime: 0,
  dictionaryLookups: 0,
  partialMatches: 0,
  batchProcessings: 0,
  errorCount: 0,
  totalMemory: 0,
  revertsRecovered: 0,
};

/** 运行期统计（跨轮次累计，面板可随时读取） */
const performanceData = { ...initialPerformanceData };

/** 开始一轮全量对账 */
function markTranslationStart() {
  performanceData.translateStartTime = Date.now();
  performanceData.translateEndTime = 0;
}

/** 结束一轮全量对账 */
function markTranslationEnd() {
  performanceData.translateEndTime = Date.now();
}

/** 重置统计（清缓存 / 重新初始化时调用） */
function resetPerformanceData() {
  Object.assign(performanceData, initialPerformanceData);
}

/**
 * 性能监控模块
 * @file src/userscript/translation-core/performanceMonitor.js
 * @description 统计对象收敛到 stats.js，引擎、界面翻译、正文翻译写同一份计数。
 */

const performanceMonitor = {
  get performanceData() {
    return performanceData;
  },

  resetPerformanceData() {
    resetPerformanceData();
  },

  logPerformanceData() {
    if (CONFIG.debugMode && CONFIG.performance?.logTiming) {
      const duration = Date.now() - performanceData.translateStartTime;
      console.log(`[GitHub 中文翻译] 性能数据 - 总耗时: ${duration}ms`);
      console.log(`  元素处理: ${performanceData.elementsProcessed}`);
      console.log(`  文本翻译: ${performanceData.textsTranslated}`);
      console.log(`  回写恢复: ${performanceData.revertsRecovered}`);
      console.log(`  缓存命中: ${performanceData.cacheHits}`);
      console.log(`  缓存未命中: ${performanceData.cacheMisses}`);
    }
  },

  recordPerformanceEvent(eventType, data = {}) {
    switch (eventType) {
      case 'dom-operation':
        performanceData.domOperations++;
        performanceData.domOperationTime += data.duration || 0;
        break;
      case 'network-request':
        performanceData.networkRequests++;
        performanceData.networkRequestTime += data.duration || 0;
        break;
      case 'dictionary-lookup':
        performanceData.dictionaryLookups++;
        break;
      case 'partial-match':
        performanceData.partialMatches++;
        break;
      case 'batch-processing':
        performanceData.batchProcessings++;
        break;
      case 'error':
        performanceData.errorCount++;
        break;
      default:
        break;
    }
  },

  getPerformanceStats() {
    const stats = { ...performanceData };
    if (stats.translateStartTime > 0) {
      stats.totalDuration =
        stats.translateEndTime > 0
          ? stats.translateEndTime - stats.translateStartTime
          : Date.now() - stats.translateStartTime;
    } else {
      stats.totalDuration = 0;
    }

    const totalCacheRequests = stats.cacheHits + stats.cacheMisses;
    stats.cacheHitRate =
      totalCacheRequests > 0
        ? ((stats.cacheHits / totalCacheRequests) * 100).toFixed(2) + '%'
        : '0%';

    stats.avgDomOperationTime =
      stats.domOperations > 0
        ? (stats.domOperationTime / stats.domOperations).toFixed(2) + 'ms'
        : '0ms';

    return stats;
  },

  exportPerformanceData() {
    const data = {
      timestamp: new Date().toISOString(),
      stats: this.getPerformanceStats(),
      userAgent: navigator.userAgent,
      browserLanguage: navigator.language,
    };
    return JSON.stringify(data, null, 2);
  },
};

/**
 * 译文状态注册表（唯一状态源）
 * @file src/userscript/translation-core/engine/registry.js
 * @description 旧版把「这段已经翻过」拆成四份状态：元素快照、VirtualNode 指纹、
 *   `data-github-zh-translated` 属性、正文 WeakMap。React 回写英文时只要有一份
 *   状态没同步，节点就被判成「已翻过」而永远停在英文。v2 只保留文本节点注册表：
 *   每个节点记录「原文 / 译文 / 上次写入值」，是否要重翻完全由当前值与这三者比对得出，
 *   不再存在需要同步的旁路标记。
 */

/** 文本节点记录：{ source, target, applied, groupOwner? } */
let textRecords = new WeakMap();
/** 元素属性记录：Map<attrName, { source, target, applied }> */
let attrRecords = new WeakMap();
/** 多节点整句记录：{ kind: 'merged'|'pattern', nodes, sources, applied, target } */
let groupRecords = new WeakMap();
/** <relative-time> 原始 lang 记录：{ had: boolean, value: string|null } */
let originalLangRecords = new WeakMap();

/**
 * 读取文本节点记录
 * @param {Text} node - 文本节点
 * @returns {{source: string, target: string, applied: string, groupOwner?: Element}|null} 记录
 */
function getTextRecord(node) {
  return textRecords.get(node) || null;
}

/**
 * 写入文本节点记录
 * @param {Text} node - 文本节点
 * @param {{source: string, target: string, applied: string, groupOwner?: Element}} record - 记录
 * @returns {object} 写入的记录
 */
function setTextRecord(node, record) {
  textRecords.set(node, record);
  return record;
}

/**
 * 删除文本节点记录
 * @param {Text} node - 文本节点
 */
function clearTextRecord(node) {
  textRecords.delete(node);
}

/**
 * 是否为整句组的成员节点（由元素级对账统一处理，禁止单节点改写）
 * @param {Text} node - 文本节点
 * @returns {boolean} 是否属于整句组
 */
function isGroupNode(node) {
  const record = textRecords.get(node);
  return Boolean(record?.groupOwner);
}

/**
 * 读取元素上的整句记录
 * @param {Element} element - 宿主元素
 * @returns {{kind: string, nodes: Text[], sources: string[], applied: string[], target: string}|null} 记录
 */
function getGroupRecord(element) {
  return groupRecords.get(element) || null;
}

/**
 * 写入整句记录
 * @param {Element} element - 宿主元素
 * @param {object} record - 整句记录
 * @returns {object} 写入的记录
 */
function setGroupRecord(element, record) {
  groupRecords.set(element, record);
  return record;
}

/**
 * 删除整句记录
 * @param {Element} element - 宿主元素
 */
function clearGroupRecord(element) {
  groupRecords.delete(element);
}

/**
 * 读取元素属性记录
 * @param {Element} element - 目标元素
 * @param {string} name - 属性名
 * @returns {{source: string, target: string, applied: string}|null} 记录
 */
function getAttrRecord(element, name) {
  return attrRecords.get(element)?.get(name) || null;
}

/**
 * 写入元素属性记录
 * @param {Element} element - 目标元素
 * @param {string} name - 属性名
 * @param {{source: string, target: string, applied: string}} record - 记录
 */
function setAttrRecord(element, name, record) {
  let map = attrRecords.get(element);
  if (!map) {
    map = new Map();
    attrRecords.set(element, map);
  }
  map.set(name, record);
}

/**
 * 读取 <relative-time> 元素的原始 lang 记录
 * @param {Element} element - 目标元素
 * @returns {{had: boolean, value: string|null}|null} 记录
 */
function getOriginalLangRecord(element) {
  return originalLangRecords.get(element) || null;
}

/**
 * 写入 <relative-time> 元素的原始 lang 记录
 * @param {Element} element - 目标元素
 * @param {{had: boolean, value: string|null}} record - 记录
 */
function setOriginalLangRecord(element, record) {
  originalLangRecords.set(element, record);
}

/**
 * 清除 <relative-time> 元素的原始 lang 记录
 * @param {Element} element - 目标元素
 */
function clearOriginalLangRecord(element) {
  originalLangRecords.delete(element);
}

/**
 * 清空注册表（仅清理内存索引，不回滚已写入的译文）
 * @description 译文是幂等的：即使记录被清空，节点当前值仍是中文，
 *   后续对账不会把中文再翻一次；React 回写英文时会重新走词典查询。
 */
function clearRegistry() {
  textRecords = new WeakMap();
  attrRecords = new WeakMap();
  groupRecords = new WeakMap();
  originalLangRecords = new WeakMap();
}

/**
 * 跳过翻译的标签与 class 模式
 * @file src/userscript/translation-core/selectorUtils/skipTags.js
 */

/** 这些标签的内容不参与翻译 */
const SKIP_TAGS = [
  'script',
  'style',
  'code',
  'pre',
  'textarea',
  'input',
  'select',
  'img',
  'svg',
  'canvas',
  'video',
  'audio',
];

/**
 * class 命中任一模式即跳过（代码块、图标、标识符等）。
 * @description 旧版用 /code/、/count/、/time/、/date/、/key/ 等泛子串匹配，
 *   误伤 code-and-automation、settings-* 等语义类名，导致设置页整片不翻译；
 *   现改为词边界锚定并枚举真实技术类名。
 */
const SKIP_CLASS_PATTERNS = [
  // 技术类前缀（如 language-js、highlight-source、syntax-、progress-）
  /(?:^|[\s_-])(?:language|highlight|syntax|progress|markdown-code)-/i,
  // 独立技术类名：代码块、图标、实体/哈希、计数器与显式禁用标记
  /(?:^|[\s_-])(?:blob-code|code-line|diff-line|code-block|monaco-editor|no-translate|octicon|emoji|avatar|timestamp|numeral|filename|shortsha|hex-color|clipboard|sortable|topic-tag|user-name|repo-name|counter)(?:[\s_-]|$)/i,
  /(?:^|[\s_-])(?:highlight|token|sha|hash)(?:[\s_-]|$)/i,
  // 仅跳过独立的 size 语义类（如 file-info-size）；避免误伤 Primer 的 --size-small 等按钮变体类
  /(?:^|[\s_-])size(?:\s|$)/,
];

/**
 * 跳过翻译的实体标识类 id 模式
 * @file src/userscript/translation-core/selectorUtils/skipIdsEntity.js
 * @description 数字编号、提交哈希、Issue/PR 编号、用户与仓库名等实体标识
 */

/** 实体标识类 id 模式（仅锚定实体编号与哈希，避免误伤语义化 kebab id） */
const SKIP_ID_ENTITY_PATTERNS = [
  // 只跳过「以实体编号结尾」的复合 id（如 comments-42、issue-body-7）。
  // 旧规则 /\d+/、/-\d+/、/_\d+/ 以及后来的 /-\d+$/ 都按「结尾数字」一刀切，
  // 把 React useId（`_R_il_-0`、`_R_il_-4`）与 Primer 标签页 id
  // （`faq-tab-0`、`code-tab-1162410458`、`issues-tab-…`）判成技术 id，
  // 导致对应标题/标签页永不翻译。这里要求数字前是实体名词前缀才视为实体编号。
  /-(?:comments?|issues?|pulls?|commits?|releases?|branches|tags?|files?|lines?|diffs?|discussions?|reviews?|runs?|jobs?|steps?|projects?|cards?|notes?|events?|checks?|deployments?|environments?|attachments?|milestones?|messages?)-\d+$/i,
  // 详情页实体 id（issue-123、pull-456、comment-789、deploy-key-12 等）：
  // 整串 ^...$ 锚定且必须带数字编号结尾，放行 repo-settings-general / branch-protection 等语义 id
  /^(?:[a-z]+-)?(?:issue|pull|pr|discussion|comment|review|release|tag|branch|commit|job|step|run|check|milestone|project|gist|deploy-key|secret|credential|certificate|license|subscription|repo|repository|user|organization|team|package|registry|workflow|action|runner|file|blob|tree|artifact|environment|deployment)-\d+(?:-\d+)?$/i,
  // 提交/对象哈希 id：sha-abcdef1、commit-abc1234567、blob-<sha> 等
  /^(?:sha|hash|commit|blob|tree)-[0-9a-f]{7,40}(?:-[0-9a-f]{7,40})?$/i,
  // 市场页的界面 id（如 marketplace-search-filter-label）是语义 kebab 命名，
  // 只有以编号结尾的才视为实体标识，避免误伤筛选标签
  /^marketplace-[a-z0-9-]*\d+$/i,
  // 方案标签页 id 如 individual-plan-tab / business-plan-tab 属界面文案，
  // 只有以编号结尾的方案实体才跳过
  /^plan-[a-z0-9-]*\d+$/i,
];

/**
 * 跳过翻译的技术设施类 id 模式
 * @file src/userscript/translation-core/selectorUtils/skipIdsTechnical.js
 * @description Git 版本控制、API/集成、安全、Actions、市场与账户等相关前缀
 */

/**
 * 技术设施类 id 模式：只跳过真正的哈希 / 编号型技术标识。
 * @description 旧版用 /^settings-/、/^actions-/、/^profile-/ 等泛前缀一刀切，
 *   把设置页语义化 id（settings-general、actions-permissions、code-and-automation）
 *   全判成技术设施，导致整片界面文案永不翻译。现全部整串锚定并要求实体编号或哈希结尾。
 */

/** 已知技术设施词根（仅与编号/哈希后缀组合时才构成技术 id） */
const TECHNICAL_ROOTS =
  'git|clone|push|fetch|merge|rebase|cherry-pick|reset|revert|tag|branch|commit|diff|patch|stash|' +
  'ref|head|remote|upstream|origin|tracking|merge-base|conflict|resolve|status|log|blame|bisect|' +
  'grep|find|filter|archive|submodule|worktree|lfs|graphql|rest|api|webhook|event|payload|callback|' +
  'redirect|oauth|sso|ldap|saml|2fa|mfa|security|vulnerability|cve|ghsa|dependency|alert|' +
  'secret-scanning|code-scanning|codeql|actions|workflow|job|step|runner|artifact|cache|environment|' +
  'deployment|app|oauth-app|github-app|integration|listing|subscription|billing|usage|limits|quota|' +
  'traffic|analytics|insights|search|explore|trending|stars|forks|watchers|contributors|activity|' +
  'events|notifications|feeds|dashboard|profile|settings|preferences|organization|team|project|' +
  'milestone|label';

const SKIP_ID_TECHNICAL_PATTERNS = [
  // 构建/哈希类 id（含 0x7f... 形式）；Primer 语义前缀标题 id 如
  // `heading-3b67ae0f-cf38-4206-8209-85634a3a5525` 不跳过，必须翻译
  /^(?:0x[0-9a-f]{6,}|[0-9a-f]{12,})$/i,
  // 技术词根 + 编号/哈希后缀（如 git-42、api-2026-1、settings-123、commit-abc1234567）
  new RegExp(
    `^(?:${TECHNICAL_ROOTS})(?:[-_][a-z0-9_-]*)?[-_](?:[0-9a-f]{7,40}|\\d+(?:-\\d+)?)$`,
    'i',
  ),
  // 漏洞/公告标识（CVE-2026-1234、GHSA-xxxx-xxxx-xxxx）
  /^(?:cve-\d{4}-\d{4,}|ghsa-[0-9a-z]{4}(?:-[0-9a-z]{4}){2})$/i,
  // 市场与方案实体编号（界面筛选/标签 id 无数字，放行）
  /^marketplace-[a-z0-9-]*\d+$/i,
  /^plan-[a-z0-9-]*\d+$/i,
];

/**
 * 翻译元素选择跳过模式
 * @file src/userscript/translation-core/selectorUtils/patterns.js
 * @version 1.9.24
 * @description 汇总跳过翻译的标签、class 与 id 模式（模式定义按类别拆分到同目录子模块）
 */

/** id 命中任一模式即跳过（实体标识在前、技术设施在后，保持匹配优先级） */
const SKIP_ID_PATTERNS = [...SKIP_ID_ENTITY_PATTERNS, ...SKIP_ID_TECHNICAL_PATTERNS];

/**
 * 翻译元素选择匹配模块
 * @file src/userscript/translation-core/selectorUtils/matchers.js
 */

function isSkipTag(tagName) {
  return SKIP_TAGS.includes(tagName.toLowerCase());
}

function hasSkipClass(className) {
  if (!className) return false;
  if (typeof className !== 'string') return false;
  return SKIP_CLASS_PATTERNS.some((pattern) => pattern.test(className));
}

function hasSkipId(id) {
  if (!id || typeof id !== 'string') return false;
  // Highcharts 无障碍节点 id 带序号后缀（hc-linkto-...-0、highcharts-...-0），属于界面文案而非实体编号
  if (/^(?:hc-linkto-|highcharts-)/i.test(id)) return false;
  // Primer 表单控件语义 id（如 repo-pulls-dashboard-filter-label）不是实体标识
  if (/-label$/i.test(id)) return false;
  // 用户脚本自身 UI 宿主 id 不属于页面实体标识
  if (/^github-i18n-/i.test(id)) return false;
  // 纯小写语义 kebab id（无数字/哈希段）一律放行：实体与技术 id 必带编号或哈希
  if (/^[a-z]+(?:-[a-z]+)*$/i.test(id)) return false;
  return SKIP_ID_PATTERNS.some((pattern) => pattern.test(id));
}

/**
 * 判定是否为「用户自定义标签」（Issue / PR 上的 label）
 * @param {HTMLElement} element - 目标元素
 * @returns {boolean} 是否应跳过
 * @description Label 组件既承载用户标签（`bug`、`help wanted`，不可翻译），
 *   也承载仓库可见性徽章（`Public` / `Private`，属于界面文案）。
 *   区分依据是自定义色：用户标签会带 `--label-r/--label-g/--label-b` 内联变量，
 *   徽章只有 `Label--secondary` 这类预设样式。旧版用 `/label/` 一刀切，
 *   连 `Button-label`、`p-label`、`UnderlineNav-item-label` 这些文案容器一起挡掉了。
 */
function isUserLabelElement(element) {
  if (!element) return false;
  const className = element.className;
  if (!className || typeof className !== 'string') return false;
  if (!/(^|\s)Label(\s|--|$)/.test(className)) return false;
  const style = element.getAttribute('style') || '';
  return style.includes('--label-');
}

/** 仅视觉隐藏、对读屏仍可见的类名（sr-only / visually-hidden 等） */
const VISUALLY_HIDDEN_CLASS = /(?:^|\s)(?:sr-only|srOnly|VisuallyHidden|visually-hidden)(?:\s|$)/;

/**
 * 元素是否为视觉隐藏但语义可见的辅助文案（sr-only 等）
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否为读屏辅助文案
 * @description 这类元素 checkVisibility 返回 false，但文本是给读屏的界面标签
 *   （Search issues / Contribution Graph 等），不应按「隐藏元素」跳过翻译。
 */
function isVisuallyHiddenText(element) {
  let current = element;
  while (current && current.nodeType === 1) {
    const className = current.className;
    if (typeof className === 'string' && VISUALLY_HIDDEN_CLASS.test(className)) return true;
    current = current.parentElement;
  }
  return false;
}

function isHiddenElement(element) {
  if (!element) return true;
  if (element.hidden) return true;

  // 折叠状态的下拉选项不在渲染树中（checkVisibility 返回 false），
  // 但其文本属于界面文案（外观主题、公开邮箱、密钥类型等下拉项），必须翻译
  const tagName = element.tagName;
  if (tagName === 'OPTION' || tagName === 'OPTGROUP') return false;

  // checkVisibility 是浏览器内建判定，走渲染树的可见性缓存；
  // 旧实现对每个候选元素调用 getComputedStyle，数千元素会强制反复样式计算，
  // 主线程被占满后 GitHub 的懒加载与骨架屏替换无法完成（页面看起来没加载完）
  // 注意不要传 checkOpacity：GitHub 的下拉弹层用 opacity 淡入，
  // 动画期间元素被判「隐藏」后就不再翻（SelectMenu 一直停在英文）
  if (typeof element.checkVisibility === 'function') {
    try {
      return !element.checkVisibility({ checkVisibilityCSS: true });
    } catch (_error) {
      // 参数不被支持时回退到样式判定
    }
  }

  const computedStyle = window.getComputedStyle(element);
  return (
    computedStyle.display === 'none' ||
    computedStyle.visibility === 'hidden' ||
    computedStyle.opacity === '0'
  );
}

/** 只统计元素自身的直接文本子节点，避免为判定内容而遍历整棵子树 */
function getDirectText(element) {
  let text = '';
  for (const node of element.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && node.nodeValue) {
      text += node.nodeValue;
    }
  }
  return text.trim();
}

function isNumericOrSpecialOnly(text) {
  return /^[0-9.,\s()[\]{}/*^$#@!~`|:;"'?>+-]+$/i.test(text);
}

/**
 * 翻译元素选择工具函数与模式
 * @file src/userscript/translation-core/selectorUtils.js
 */

/**
 * 翻译作用域判定
 * @file src/userscript/translation-core/engine/policy.js
 * @description 只回答一个问题：这个文本节点/属性该不该翻。判定完全无状态，
 *   不再缓存「候选元素」快照——快照过期正是增量阶段整片漏翻的来源。
 */

/** UI 文案宿主选择器 */
const UI_SELECTOR = selectorsConfig.primary.join(', ');
/** 弹层宿主选择器 */
const POPUP_SELECTOR = selectorsConfig.popupMenus.join(', ');
/** 全局导航容器选择器 */
const NAV_SELECTOR = GLOBAL_NAVIGATION_SELECTORS.join(', ');
/** 正文容器 */
const CONTENT_SELECTOR = '.markdown-body';
/** 正文里的代码/高亮容器类名 */
const CONTENT_SKIP_CLASS = /highlight|token|language-|blob-code|code-line|diff-line/;
/** 属性翻译白名单 */
const TRANSLATABLE_ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'data-content'];
/** 属性值长度上限，超过视为正文/描述，不碰 */
const MAX_ATTRIBUTE_LENGTH = 120;

/** 安全的 closest：选择器在旧浏览器上不合法时不抛错 */
function closest(node, selector) {
  try {
    return typeof node.closest === 'function' ? node.closest(selector) : null;
  } catch (_error) {
    return null;
  }
}

/**
 * 是否位于全局导航容器内（隐藏副本也要翻，窄屏切换后才能显示中文）
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否在导航内
 */
function isInsideNavigation(element) {
  return Boolean(closest(element, NAV_SELECTOR));
}

/**
 * 是否位于 README / Issue 正文容器内
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否在正文内
 */
function isInsideContent(element) {
  return Boolean(closest(element, CONTENT_SELECTOR));
}

/**
 * 元素自身是否带跳过标记（标签、class、id、自定义 label、显式 no-translate）
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否跳过
 */
function isSkippedElement(element) {
  if (!element || element.nodeType !== 1) return true;
  if (isSkipTag(element.tagName)) return true;
  if (element.hasAttribute('data-no-translate') || element.getAttribute('translate') === 'no') {
    return true;
  }
  if (element.hasAttribute('hidden')) return true;
  if (hasSkipClass(element.className)) return true;
  if (hasSkipId(element.id)) return true;
  if (isUserLabelElement(element)) return true;
  // 仓库名 / 用户名等实体标识由 itemprop 标出，翻译会破坏链接语义
  const itemprop = element.getAttribute('itemprop');
  if (itemprop && /name|codeRepository|programmingLanguage/i.test(itemprop)) return true;
  return false;
}

/**
 * 元素是否是 UI 文案宿主
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否命中 UI 选择器
 */
function isUiHost(element) {
  if (!element || element.nodeType !== 1) return false;
  try {
    return element.matches(UI_SELECTOR) || element.matches(POPUP_SELECTOR);
  } catch (_error) {
    return false;
  }
}

/**
 * 文本节点是否可做 UI 文案翻译
 * @param {Text} node - 文本节点
 * @returns {boolean} 是否翻译
 */
function canTranslateUiText(node) {
  const host = node?.parentElement;
  if (!host || !isUiHost(host)) return false;
  if (isSkippedElement(host)) return false;
  if (host.closest('code, pre, script, style, textarea')) return false;
  // SVG 子树不翻，唯独 Highcharts 可见坐标轴标题属于界面文案
  const svg = host.closest('svg');
  if (svg && !host.matches('svg text.highcharts-axis-title')) return false;
  // 正文翻译开关关闭时，README / Issue 正文里的元素不再走界面文案通道
  if (isInsideContent(host) && !CONFIG.performance?.enableContentTranslation) return false;
  // 链接文字若是地址本身，翻译会让可读文字与 href 不一致
  if (host.tagName === 'A') {
    const text = (node.nodeValue || '').trim();
    const href = host.getAttribute('href') || '';
    if (text === href || /^https?:\/\//.test(text)) return false;
  }
  if (!isInsideNavigation(host) && isHiddenElement(host) && !isVisuallyHiddenText(host)) {
    return false;
  }
  const text = (node.nodeValue || '').trim();
  if (text.length < (CONFIG.performance?.minTextLengthToTranslate || 3)) return false;
  if (!/[A-Za-z]/.test(text) || isNumericOrSpecialOnly(text)) return false;
  return true;
}

/** 祖先链是否存在显式跳过标记（含正文容器自身的 data-no-translate 等） */
function hasSkippedAncestor(element) {
  let current = element.parentElement;
  while (current && current.nodeType === 1) {
    if (isSkippedElement(current)) return true;
    current = current.parentElement;
  }
  return false;
}

/** 文本节点是否可做正文词条翻译 */
function canTranslateContentText(node) {
  const parent = node?.parentElement;
  if (!parent || !isInsideContent(parent)) return false;
  if (!CONFIG.performance?.enableContentTranslation) return false;
  // 正文通道同样受元素自身与祖先的跳过标记约束，避免 data-no-translate / 技术 id 漏网
  if (isSkippedElement(parent) || hasSkippedAncestor(parent)) return false;
  if (parent.closest('pre, code, script, style, textarea, svg')) return false;
  const className = typeof parent.className === 'string' ? parent.className : '';
  if (CONTENT_SKIP_CLASS.test(className)) return false;
  const text = (node.nodeValue || '').trim();
  if (text.length < 3 || !/[A-Za-z]/.test(text)) return false;
  // 纯链接地址（<a>github.com/foo</a>）不翻
  const link = parent.closest('a');
  if (link && link.getAttribute('href') === text) return false;
  return true;
}

/**
 * 属性是否可翻译
 * @param {Element} element - 目标元素
 * @param {string} name - 属性名
 * @param {string} value - 属性值
 * @returns {boolean} 是否翻译
 */
function canTranslateAttribute(element, name, value) {
  if (typeof value !== 'string' || value.length < 2 || value.length > MAX_ATTRIBUTE_LENGTH) {
    return false;
  }
  if (!/[A-Za-z]/.test(value) || isNumericOrSpecialOnly(value)) return false;
  if (element.hasAttribute('data-no-translate')) return false;
  if (name === 'placeholder') {
    return element.tagName === 'INPUT' || element.tagName === 'TEXTAREA';
  }
  if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') return true;
  // Top nav / sub nav 用 [data-content]::before 渲染隐藏的粗体原文占位宽度；
  // 只同步 Primer 文本容器（任意标签的 [data-component="text"]），避免误改其他 data 负载
  if (name === 'data-content') {
    return element.getAttribute('data-component') === 'text';
  }
  if (isUiHost(element)) return !isSkippedAttributeElement(element);
  // aria-label / title 常挂在 nav、svg 图标等非 UI 宿主上；调用方只做精确查询，不会部分误伤
  return !isSkippedAttributeElement(element) && !element.closest('code, pre, script, style');
}

/**
 * 属性译文是否应跳过该元素
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否跳过
 * @description 属性只做整串精确/模板匹配，类名与 id 的跳过规则是为文本节点设计的：
 *   图标链接（footer-octicon）的 aria-label="GitHub Homepage" 属于界面文案，
 *   不应因 octicon 类名被连带跳过。这里只保留标签、显式禁用与 itemprop 约束。
 */
function isSkippedAttributeElement(element) {
  // svg 内部文本不翻，但图标链接的 aria-label 属于可访问名称，仍需翻译
  if (element.tagName.toUpperCase() !== 'SVG' && isSkipTag(element.tagName)) return true;
  if (element.hasAttribute('data-no-translate') || element.getAttribute('translate') === 'no') {
    return true;
  }
  const itemprop = element.getAttribute('itemprop');
  if (itemprop && /name|codeRepository|programmingLanguage/i.test(itemprop)) return true;
  return false;
}

/**
 * 单文本节点对账
 * @file src/userscript/translation-core/engine/textPlan.js
 * @description 唯一的「要不要重翻」判据：节点当前值 vs 注册表里的原文/译文/上次写入值。
 *   React 把中文回写成英文时，当前值等于记录的原文，直接复用已算好的译文，
 *   不再查词、不再依赖任何「已翻译」标记。
 */

/** 过滤控制字符，避免写入非法文本导致渲染异常 */
function toSafeText(text) {
  return [...text].filter((c) => c.charCodeAt(0) > 31 && c.charCodeAt(0) !== 127).join('');
}

/**
 * 把当前原文规划成目标值（保留前后空白）
 * @param {string} raw - 节点当前完整文本
 * @returns {{target: string}|null} 规划结果，无译文返回 null
 */
function planTextValue(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const translated = dictionaryManager.getTranslatedText(trimmed);
  if (!translated || typeof translated !== 'string' || translated === trimmed) return null;
  const safeText = toSafeText(translated);
  if (!safeText || safeText === trimmed) return null;
  const offset = raw.indexOf(trimmed);
  if (offset < 0) return null;
  return { target: raw.slice(0, offset) + safeText + raw.slice(offset + trimmed.length) };
}

/**
 * 写入译文并登记记录
 * @param {Text} node - 文本节点
 * @param {string} source - 写入前的完整原文
 * @param {string} target - 目标文本
 * @returns {boolean} 是否发生写入
 */
function applyText(node, source, target) {
  const changed = node.nodeValue !== target;
  if (changed) {
    node.nodeValue = target;
    performanceData.domOperations++;
    performanceData.textsTranslated++;
  }
  setTextRecord(node, { source, target, applied: target });
  return changed;
}

/**
 * 对单个文本节点做一次幂等对账
 * @param {Text} node - 文本节点
 * @returns {boolean} 是否改写了节点
 */
function reconcileTextNode(node) {
  if (!isTranslationEnabled()) return false;
  if (!node || node.nodeType !== 3 || !node.isConnected) return false;
  // 整句组的成员由宿主元素统一处理，单点改写会把句子拆碎
  if (isGroupNode(node)) return false;

  const current = node.nodeValue || '';
  const record = getTextRecord(node);

  if (record) {
    // 已是我们写入的译文：无事可做
    if (current === record.applied) return false;
    // React 回写英文：复用已算好的译文，零词典查询恢复
    if (current === record.source) {
      const recovered = node.nodeValue !== record.target;
      if (recovered) {
        node.nodeValue = record.target;
        performanceData.domOperations++;
        performanceData.textsTranslated++;
        performanceData.revertsRecovered++;
      }
      return recovered;
    }
  }

  if (!canTranslateUiText(node) && !canTranslateContentText(node)) return false;

  const plan = planTextValue(current);
  if (!plan) return false;
  return applyText(node, current, plan.target);
}

/**
 * 整句（多文本节点 / 跨子元素）对账
 * @file src/userscript/translation-core/engine/groupPlan.js
 * @description 处理 `Contribution<!-- --> settings` 与
 *   `Updated <relative-time>Dec 8, 2026</relative-time>` 这类被 React 拆碎的句子。
 *   旧版命中后把子节点置空，却只记住元素快照；React 只回写其中一个节点时，
 *   另一半永远丢失。这里把「节点清单 + 各自原文 + 上次写入值」一起登记，
 *   任一节点被改都能重建整句、重新翻译。
 */

/** 合并匹配的长度上限，与词典「120 字符以上只做精确匹配」一致 */
const MAX_MERGED_TEXT_LENGTH = 120;
/** 跨子元素模板的长度与节点数上限（Pulse 汇总句会被拆成 17 个文本节点） */
const MAX_PATTERN_TEXT_LENGTH = 160;
const MAX_PATTERN_TEXT_NODES = 24;
const COMMENT_NODE = 8;

/** 元素是否可作为整句翻译宿主 */
function canGroupElement(element) {
  if (!element || element.nodeType !== 1) return false;
  if (!isUiHost(element)) return false;
  if (isSkippedElement(element)) return false;
  if (!isInsideNavigation(element) && isHiddenElement(element) && !isVisuallyHiddenText(element)) {
    return false;
  }
  return !element.closest('code, pre, textarea');
}

/** 取元素自身的直接文本子节点 */
function directTextNodes(element) {
  return Array.from(element.childNodes).filter((node) => node.nodeType === 3);
}

/**
 * 按整串原文规划合并译文
 * @param {string} merged - 合并后的原文
 * @returns {{target: string}|null} 规划结果
 */
function planMerged(merged) {
  const trimmed = merged.trim();
  const minLength = CONFIG.performance?.minTextLengthToTranslate || 3;
  if (trimmed.length < minLength || trimmed.length > MAX_MERGED_TEXT_LENGTH) return null;
  const translated = dictionaryManager.getTranslatedText(trimmed);
  if (!translated || typeof translated !== 'string' || translated === trimmed) return null;
  const safeText = toSafeText(translated);
  if (!safeText || safeText === trimmed) return null;
  const offset = merged.indexOf(trimmed);
  if (offset < 0) return null;
  return { target: merged.slice(0, offset) + safeText };
}

/**
 * 写入整句译文：首节点承载整句，其余节点置空但不删除
 * @param {Element} element - 宿主元素
 * @param {'merged'|'pattern'} kind - 组类型
 * @param {Text[]} nodes - 参与节点
 * @param {string[]} sources - 各节点原文
 * @param {string} target - 整句译文
 * @returns {boolean} 是否发生改写
 */
function applyGroup(element, kind, nodes, sources, target) {
  let changed = false;
  const applied = nodes.map((_node, index) => (index === 0 ? target : ''));
  nodes.forEach((node, index) => {
    if (node.nodeValue !== applied[index]) {
      node.nodeValue = applied[index];
      changed = true;
    }
    setTextRecord(node, {
      source: sources[index],
      target: applied[index],
      applied: applied[index],
      groupOwner: element,
    });
  });
  setGroupRecord(element, { kind, nodes, sources, applied, target });
  if (changed) {
    performanceData.domOperations++;
    performanceData.textsTranslated++;
  }
  return changed;
}

/** 解散整句组：把被置空的节点还原成原文，交给逐点对账处理 */
function dissolveGroup(element, group) {
  group.nodes.forEach((node, index) => {
    if (node.isConnected && (node.nodeValue || '') === group.applied[index]) {
      node.nodeValue = group.sources[index];
    }
    clearTextRecord(node);
  });
  clearGroupRecord(element);
}

/**
 * 已有整句组时，按当前节点值重建原文再翻一次
 * @param {Element} element - 宿主元素
 * @param {object} group - 整句记录
 * @returns {boolean} 是否发生改写
 */
function reconcileGroup(element, group) {
  if (group.nodes.some((node) => !node.isConnected)) {
    dissolveGroup(element, group);
    return false;
  }
  const dirty = group.nodes.some((node, index) => (node.nodeValue || '') !== group.applied[index]);
  if (!dirty) return false;

  // 未被 React 改动的节点用登记原文，被改动的用当前值：拼回「这一句现在是什么」
  const sources = group.nodes.map((node, index) => {
    const current = node.nodeValue || '';
    return current === group.applied[index] ? group.sources[index] : current;
  });
  const logical = sources.join('');
  const plan =
    group.kind === 'merged' ? planMerged(logical) : { target: translateByPattern(logical.trim()) };
  if (plan?.target) {
    return applyGroup(element, group.kind, group.nodes, sources, toSafeText(plan.target));
  }

  // 句子已被改写成没有对应词条的内容：还原原文，逐点翻译能翻多少算多少
  dissolveGroup(element, group);
  return false;
}

/**
 * 对元素做整句/逐点对账
 * @param {HTMLElement} element - 候选元素
 * @returns {boolean} 是否发生改写
 */
function reconcileElementText(element) {
  if (!element || element.nodeType !== 1) return false;

  const group = getGroupRecord(element);
  if (group) {
    if (reconcileGroup(element, group)) return true;
    // 组已解散：继续按当前 DOM 走逐点/整句流程；未变动的组直接结束
    if (getGroupRecord(element)) return false;
  }

  if (!canGroupElement(element)) {
    let changed = false;
    for (const node of directTextNodes(element)) {
      if (reconcileTextNode(node)) changed = true;
    }
    return changed;
  }

  const nodes = directTextNodes(element);
  const onlyText = Array.from(element.childNodes).every(
    (node) => node.nodeType === 3 || node.nodeType === COMMENT_NODE,
  );

  // 纯文本被 React 拆成多节点：必须整串匹配，避免 "Contribution 设置" 半翻
  if (onlyText && nodes.length > 1) {
    const plan = planMerged(nodes.map((node) => node.nodeValue || '').join(''));
    if (plan) {
      const sources = nodes.map((node) => node.nodeValue || '');
      return applyGroup(element, 'merged', nodes, sources, plan.target);
    }
  }

  // 含子元素：先整串模板，避免 "Updated" 被 "Update" 词条拆坏
  if (element.childElementCount > 0 && !element.querySelector('a, button')) {
    const full = collectPatternTextNodes(element, MAX_PATTERN_TEXT_NODES);
    const text = full
      ? full
          .map((node) => node.nodeValue || '')
          .join('')
          .trim()
      : '';
    if (text && text.length <= MAX_PATTERN_TEXT_LENGTH) {
      const translated = translateByPattern(text);
      if (translated) {
        const sources = full.map((node) => node.nodeValue || '');
        return applyGroup(element, 'pattern', full, sources, toSafeText(translated));
      }
    }
  }

  let changed = false;
  for (const node of nodes) {
    if (reconcileTextNode(node)) changed = true;
  }
  return changed;
}

/**
 * 属性对账（placeholder / title / aria-label）
 * @file src/userscript/translation-core/engine/attributePlan.js
 * @description 旧版靠 `data-github-zh-placeholder` 标记「已翻过」，React 重渲染把
 *   placeholder 写回英文后标记还在，输入框就永远停在英文。这里同样只认注册表记录：
 *   当前值等于原文就重放译文，等于译文就跳过。
 */

/**
 * 对元素上的可翻译属性做一次幂等对账
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否发生改写
 */
function reconcileAttributes(element) {
  if (!isTranslationEnabled()) return false;
  if (!element || element.nodeType !== 1 || !element.isConnected) return false;
  let changed = false;

  for (const name of TRANSLATABLE_ATTRIBUTES) {
    if (!element.hasAttribute(name)) continue;
    const current = element.getAttribute(name) || '';
    const record = getAttrRecord(element, name);

    if (record) {
      if (current === record.applied) continue;
      if (current === record.source) {
        if (current !== record.target) {
          element.setAttribute(name, record.target);
          performanceData.domOperations++;
          performanceData.textsTranslated++;
          performanceData.revertsRecovered++;
          changed = true;
        }
        continue;
      }
    }

    if (!canTranslateAttribute(element, name, current)) continue;
    const trimmed = current.trim();
    // 属性只接受整串精确命中/模板命中，禁止 Trie 部分替换（避免「上一页 page」这类半翻）
    const translated = dictionaryManager.getTranslatedText(trimmed, true);
    if (!translated || translated === trimmed) continue;
    const safeText = toSafeText(translated);
    if (!safeText) continue;
    const target = current.replace(trimmed, safeText);
    if (element.getAttribute(name) !== target) {
      element.setAttribute(name, target);
      performanceData.domOperations++;
      performanceData.textsTranslated++;
      changed = true;
    }
    setAttrRecord(element, name, { source: current, target, applied: target });
  }

  return changed;
}

/**
 * <relative-time> 语言属性对账
 * @file src/userscript/translation-core/engine/relativeTime.js
 * @description 让 GitHub 的 <relative-time> 组件按中文渲染相对时间（如「4 minutes ago」→「4分钟前」）。
 *   改写前登记原始 lang（是否存在与取值），切换到英文原文模式时按登记还原，
 *   避免英文模式下相对时间仍被强制显示为中文。
 */

const RELATIVE_TIME_TAG = 'RELATIVE-TIME';
const CHINESE_LANG = 'zh-CN';

/**
 * 对 <relative-time> 设置中文 lang，并记录改写前的原始值（只记录第一次）
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否改写了 lang 属性
 */
function reconcileRelativeTimeLocale(element) {
  if (element.tagName !== RELATIVE_TIME_TAG) return false;
  if (element.getAttribute('lang') === CHINESE_LANG) return false;
  if (!getOriginalLangRecord(element)) {
    setOriginalLangRecord(element, {
      had: element.hasAttribute('lang'),
      value: element.getAttribute('lang'),
    });
  }
  element.setAttribute('lang', CHINESE_LANG);
  return true;
}

/**
 * 还原 <relative-time> 的原始 lang 属性并清除记录
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否发生还原
 */
function restoreRelativeTimeLocale(element) {
  const record = getOriginalLangRecord(element);
  if (!record) return false;
  if (record.had) {
    element.setAttribute('lang', record.value ?? '');
  } else {
    element.removeAttribute('lang');
  }
  clearOriginalLangRecord(element);
  return true;
}

/**
 * 元素 / 子树对账
 * @file src/userscript/translation-core/engine/elementReconcile.js
 * @description 所有翻译入口最终都落到这里：元素自身文本、整句组、属性各对账一次。
 *   每次对账都从当前 DOM 重新判定，不读取「上次翻到哪」的快照。
 */

/** TreeWalker 的 whatToShow 掩码：同时遍历元素与文本节点（SHOW_ELEMENT | SHOW_TEXT） */
// eslint-disable-next-line no-bitwise -- DOM TreeWalker 位掩码
const SHOW_ELEMENT_AND_TEXT = 1 | 4;

/** 元素是否是本引擎关心的候选（UI 文案宿主、正文容器、带可翻译属性、相对时间组件） */
function isCandidateElement(element) {
  if (!element || element.nodeType !== 1) return false;
  if (element.tagName === 'RELATIVE-TIME') return true;
  if (isUiHost(element)) return true;
  if (isInsideContent(element)) return true;
  return (
    element.hasAttribute('placeholder') ||
    element.hasAttribute('aria-label') ||
    element.hasAttribute('title')
  );
}

/**
 * 对单个元素做幂等对账
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否发生改写
 */
function reconcileElement(element) {
  if (!isTranslationEnabled()) return false;
  if (!element || element.nodeType !== 1 || !element.isConnected) return false;
  performanceData.elementsProcessed++;
  let changed = reconcileRelativeTimeLocale(element);
  if (reconcileElementText(element)) changed = true;
  if (reconcileAttributes(element)) changed = true;
  return changed;
}

/**
 * 处理 TreeWalker 命中的单个节点
 * @param {Node} node - 元素或文本节点
 * @returns {boolean} 是否发生改写
 */
function reconcileNode(node) {
  if (!isTranslationEnabled()) return false;
  if (!node || !node.isConnected) return false;
  if (node.nodeType === 3) {
    // UI 文案由宿主元素统一处理（整句组也挂在宿主上），正文文本单独走
    if (isUiHost(node.parentElement)) return false;
    return isInsideContent(node.parentElement) ? reconcileTextNode(node) : false;
  }
  return isCandidateElement(node) ? reconcileElement(node) : false;
}

/**
 * 同步对账一棵子树（用于新增节点、显式传入的元素）
 * @param {Node} root - 子树根
 * @returns {number} 改写次数
 */
function reconcileSubtree(root) {
  if (!isTranslationEnabled()) return 0;
  if (!root || !root.isConnected) return 0;
  let changed = 0;

  if (root.nodeType === 3) {
    return reconcileTextNode(root) ? 1 : 0;
  }
  if (root.nodeType !== 1) return 0;

  if (isCandidateElement(root) && reconcileElement(root)) changed++;

  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, SHOW_ELEMENT_AND_TEXT);
  while (walker.nextNode()) {
    if (reconcileNode(walker.currentNode)) changed++;
  }
  return changed;
}

/**
 * 对一组目标做对账（页面监控批量入口）
 * @param {{texts?: Iterable<Text>, elements?: Iterable<Element>, subtrees?: Iterable<Element>}} batch - 变更集
 * @returns {number} 改写次数
 */
function reconcileBatch(batch) {
  if (!isTranslationEnabled()) return 0;
  if (!batch) return 0;
  let changed = 0;
  // 宿主元素与子树先于裸文本节点对账：合并句/模板句必须先由宿主建立整句组，
  // 否则 texts 逐点翻译会先把拆碎的文本节点写成半翻并登记记录，整句再也无法匹配。
  for (const element of batch.elements || []) {
    if (reconcileElement(element)) changed++;
  }
  for (const element of batch.subtrees || []) {
    changed += reconcileSubtree(element);
  }
  for (const node of batch.texts || []) {
    if (reconcileTextNode(node)) changed++;
  }
  if (changed) performanceData.batchProcessings++;
  return changed;
}

/**
 * 翻译引擎门面
 * @file src/userscript/translation-core/engine/index.js
 * @description 对外只暴露「翻译这些范围」与「对账这批变更」两类动作。
 *   全量翻译按时间片推进，路由切换时旧的翻译轮次会被自动作废，避免两轮互相覆盖。
 */

/** 每轮全量翻译的编号，新一轮开始时旧轮次停止 */
let runToken = 0;
/** 单个时间片的执行预算（毫秒） */
const SLICE_BUDGET_MS = 12;
/** Document 节点类型（Node.DOCUMENT_NODE） */
const DOCUMENT_NODE = 9;

/** 取高精度时钟，缺失时退回 Date.now */
function now() {
  return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
}

/**
 * 对指定范围做同步对账
 * @param {Array<Element|Document|DocumentFragment>} targets - 范围根
 * @returns {number} 改写次数
 */
function translateTargets(targets) {
  if (!isTranslationEnabled()) return 0;
  let changed = 0;
  for (const target of targets || []) {
    if (!target) continue;
    changed += reconcileSubtree(target.nodeType === DOCUMENT_NODE ? target.body : target);
  }
  return changed;
}

/**
 * 全量对账整个文档（时间片推进）
 * @returns {Promise<number>} 改写次数
 */
function translateDocument() {
  if (!isTranslationEnabled()) return Promise.resolve(0);
  const token = ++runToken;
  markTranslationStart();
  return new Promise((resolve) => {
    const root = typeof document === 'undefined' ? null : document.body;
    if (!root) {
      markTranslationEnd();
      resolve(0);
      return;
    }

    let walker = null;
    let changed = 0;

    const step = () => {
      if (token !== runToken) {
        resolve(changed);
        return;
      }
      if (!isTranslationEnabled()) {
        // 切换到英文原文模式：中止本轮时间片，已写入的译文由还原模块负责回滚
        markTranslationEnd();
        resolve(changed);
        return;
      }
      if (!walker) {
        walker = root.ownerDocument.createTreeWalker(root, SHOW_ELEMENT_AND_TEXT);
        if (reconcileNode(root)) changed++;
      }
      const deadline = now() + SLICE_BUDGET_MS;
      while (now() < deadline) {
        const node = walker.nextNode();
        if (!node) {
          markTranslationEnd();
          resolve(changed);
          return;
        }
        if (reconcileNode(node)) changed++;
      }
      setTimeout(step, 0);
    };

    step();
  });
}

/**
 * 对页面监控送来的变更集做对账
 * @param {object} batch - 变更集
 * @returns {number} 改写次数
 */
function reconcileChanged(batch) {
  if (!isTranslationEnabled()) return 0;
  return reconcileBatch(batch);
}

/** 清空注册表索引（不回滚页面上的译文） */
function resetRegistry() {
  clearRegistry();
}

/** 读取统计快照 */
function getStats() {
  return { ...performanceData };
}

/**
 * 翻译缓存管理控制器
 * @file src/userscript/translation-core/cacheController.js
 * @description v2 只清「词典查询缓存 + 引擎注册表索引」，不再遍历 DOM 摘除
 *   `data-github-zh-translated` 之类的标记（标记机制已删除），也不会回滚已译文案。
 */

const cacheController = {
  cleanCache() {
    try {
      dictionaryManager.cacheManager?.cleanCache?.();
      if (CONFIG.debugMode) {
        const size = dictionaryManager.cacheManager?.translationCache?.size || 0;
        console.log(`[GitHub 中文翻译] 缓存清理完成，当前大小: ${size}`);
      }
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 缓存清理失败:', error);
      }
    }
  },

  clearCache() {
    try {
      dictionaryManager.cacheManager?.clearCache?.();
      resetRegistry();
      resetPerformanceData();
      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 词典缓存与翻译状态索引已清空');
      }
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 清除缓存时出错:', error);
      }
    }
  },

  warmUpCache(isPageUnloading) {
    if (!CONFIG.performance?.enableTranslationCache) return;
    try {
      Object.keys(dictionaryManager.dictionary)
        .filter((key) => {
          const value = dictionaryManager.dictionary[key];
          return typeof value === 'string' && !value.startsWith('待翻译: ') && key.length <= 50;
        })
        .slice(0, 100)
        .forEach((key) => {
          dictionaryManager.cacheManager.setToCache(
            key,
            dictionaryManager.dictionary[key],
            isPageUnloading,
          );
        });
    } catch (error) {
      console.error('[GitHub 中文翻译] 缓存预热失败:', error);
    }
  },
};

/**
 * 关键元素翻译模块
 * @file src/userscript/translation-core/elementTranslator/critical.js
 */

/**
 * 翻译页面关键区域元素（失败降级策略的兜底实现）
 * @param {Function} translateElementFn - 单元素翻译函数
 */
function translateCriticalElements(translateElementFn) {
  const criticalSelectors = [
    '.Header',
    '.repository-content',
    '.js-repo-pjax-container',
    'main',
    ...GLOBAL_NAVIGATION_SELECTORS,
  ];
  // 翻译器只处理元素自身的直接文本节点，兜底时需要显式展开到关键区域内的文本承载元素
  const criticalTextSelector = 'h1,h2,h3,h4,h5,h6,p,span,a,button,label,strong,em,li,td,th';

  const criticalElements = [];
  let processedElements = 0;
  let failedElements = 0;

  criticalSelectors.forEach((selector) => {
    try {
      const elements = document.querySelectorAll(selector);
      if (elements && elements.length > 0) {
        Array.from(elements).forEach((el) => {
          if (el && el instanceof HTMLElement) {
            criticalElements.push(el);
          }
        });

        if (CONFIG.debugMode) {
          console.log(`[GitHub 中文翻译] 找到关键元素: ${selector}, 数量: ${elements.length}`);
        }
      }
    } catch (err) {
      ErrorHandler.handleError('查询选择器', err, ErrorHandler.ERROR_TYPES.DOM_OPERATION);
    }
  });

  if (criticalElements.length === 0) {
    if (CONFIG.debugMode) {
      console.log('[GitHub 中文翻译] 没有找到关键元素需要翻译');
    }
    return;
  }

  criticalElements.forEach((element) => {
    try {
      translateElementFn(element);
      processedElements++;

      element.querySelectorAll(criticalTextSelector).forEach((child) => {
        try {
          translateElementFn(child);
          processedElements++;
        } catch (err) {
          failedElements++;
          ErrorHandler.handleError('关键元素翻译', err, ErrorHandler.ERROR_TYPES.DOM_OPERATION);
        }
      });
    } catch (err) {
      failedElements++;
      ErrorHandler.handleError('关键元素翻译', err, ErrorHandler.ERROR_TYPES.DOM_OPERATION);
    }
  });

  if (CONFIG.debugMode) {
    console.log(
      `[GitHub 中文翻译] 关键元素翻译完成 - 总数量: ${criticalElements.length}, 成功: ${processedElements}, 失败: ${failedElements}`,
    );
  }
}

/**
 * 元素翻译适配层
 * @file src/userscript/translation-core/elementTranslator/index.js
 * @description v2 起元素翻译不再维护独立状态与统计，全部委托给翻译引擎的
 *   幂等对账。保留本模块只为兼容既有调用点（关键区域兜底、菜单回归测试）。
 */

const elementTranslator = {
  /** 当前统计数据（只读快照） */
  get performanceData() {
    return getStats();
  },

  /**
   * 翻译单个元素（幂等；React 回写后可重复调用）
   * @param {HTMLElement} element - 目标元素
   * @returns {boolean} 是否发生改写
   */
  translateElement(element) {
    return reconcileElement(element);
  },

  /**
   * 只翻译关键区域（失败降级兜底）
   * @returns {Promise<void>} 完成后 resolve
   */
  async translateCriticalElementsOnly() {
    return translateCriticalElements((element) => this.translateElement(element));
  },
};

/**
 * 翻译执行入口
 * @file src/userscript/translation-core/translator.js
 * @description v2：整页/指定区域都交给引擎做幂等对账。全量翻译按时间片推进，
 *   路由切换会作废旧轮次；批处理失败时退到关键区域兜底，但不再重建任何状态。
 */

/**
 * 翻译页面或指定区域
 * @param {Array<Element>|null} [targetElements=null] - 指定范围；为空时翻全页
 * @returns {Promise<void>} 完成后 resolve
 */
async function translate(targetElements = null) {
  if (!isTranslationEnabled()) return;
  if (!dictionaryManager.dictionary || Object.keys(dictionaryManager.dictionary).length === 0) {
    dictionaryManager.init();
  }

  const pageMode = pageModeDetector.detectPageMode();
  if (CONFIG.debugMode) {
    console.log(`[GitHub 中文翻译] 当前页面模式: ${pageMode}`);
  }

  resetPerformanceData();
  markTranslationStart();

  try {
    if (Array.isArray(targetElements)) {
      translateTargets(targetElements);
    } else {
      await translateDocument();
    }
  } catch (error) {
    const recovery = ErrorHandler.handleError(
      '翻译执行',
      error,
      ErrorHandler.ERROR_TYPES.TRANSLATION,
      {
        retryable: true,
        recoveryFn: () => elementTranslator.translateCriticalElementsOnly(),
        maxRetries: 1,
      },
    );
    await Promise.resolve(recovery).catch(() => {});
  } finally {
    markTranslationEnd();
    performanceMonitor.logPerformanceData();
  }
}

/** 只翻关键区域（装配根与降级链使用） */
function translateCriticalElementsOnly() {
  return elementTranslator.translateCriticalElementsOnly();
}

/**
 * 英文原文还原模块
 * @file src/userscript/translation-core/restoreOriginals.js
 * @description 切换到英文原文模式时，按翻译注册表把本引擎写入的译文还原：
 *   文本节点写回 record.source；可译属性写回 record.source；<relative-time> 恢复原始 lang。
 *   只还原「当前值仍是本引擎写入值」的节点，React 后来改写过的内容保持不变；
 *   注册表记录继续保留，切回中文时可复用原文/译文直接重译。
 */

/** NodeFilter.SHOW_TEXT 的值（固定为 4，避免依赖全局 NodeFilter） */
const SHOW_TEXT = 4;
const ELEMENT_NODE = 1;

/**
 * 还原单个文本节点（含整句组成员）
 * @param {Text} node - 文本节点
 * @returns {boolean} 是否发生还原
 */
function restoreTextNode(node) {
  const record = getTextRecord(node);
  if (!record) return false;
  const current = node.nodeValue || '';
  if (current !== record.applied || current === record.source) return false;
  node.nodeValue = record.source;
  return true;
}

/**
 * 还原元素上的可译属性与相对时间 lang
 * @param {Element} element - 目标元素
 * @returns {number} 还原的属性条数
 */
function restoreElementAttributes(element) {
  let restored = 0;
  for (const name of TRANSLATABLE_ATTRIBUTES) {
    const record = getAttrRecord(element, name);
    if (!record) continue;
    const current = element.getAttribute(name) || '';
    if (current !== record.applied || current === record.source) continue;
    element.setAttribute(name, record.source);
    restored++;
  }
  if (restoreRelativeTimeLocale(element)) restored++;
  return restored;
}

/**
 * 解析还原范围（缺省为整页 body）
 * @param {Element} [root] - 范围根
 * @returns {Element|null} 实际根元素
 */
function resolveRoot(root) {
  if (root && root.nodeType === ELEMENT_NODE) return root;
  if (typeof document === 'undefined') return null;
  return document.body || document.documentElement;
}

/**
 * 还原整页（或指定根子树）的英文原文
 * @param {Element} [root] - 范围根，缺省整页
 * @returns {number} 还原的文本与属性条数
 */
function restoreOriginals(root) {
  const scope = resolveRoot(root);
  if (!scope) return 0;
  let restored = 0;

  const doc = scope.ownerDocument || document;
  const walker = doc.createTreeWalker(scope, SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    if (restoreTextNode(node)) restored++;
    node = walker.nextNode();
  }

  restored += restoreElementAttributes(scope);
  for (const element of scope.querySelectorAll('*')) {
    restored += restoreElementAttributes(element);
  }
  return restored;
}

/**
 * 翻译核心生命周期管理模块
 * @file src/userscript/translation-core/lifecycle.js
 */

function setupPageUnloadHandler(translationCore) {
  const unloadHandler = () => {
    markPageUnloading();
    translationCore.cleanup();
  };

  registerPageUnloadHandler(unloadHandler);

  return unloadHandler;
}

function startCacheCleanupTimer(translationCore) {
  const CLEANUP_INTERVAL_MS = 120000;
  return setInterval(() => {
    if (translationCore.isPageUnloading) {
      if (translationCore.cacheCleanupTimer) {
        clearInterval(translationCore.cacheCleanupTimer);
        translationCore.cacheCleanupTimer = null;
      }
      return;
    }
    translationCore.cleanCache();
  }, CLEANUP_INTERVAL_MS);
}

/**
 * 翻译核心主模块
 * @file src\userscript\translation-core\index.js
 */

/** 节点自身或祖先是否处于跳过范围（含动态 data-no-translate / translate=no / 技术标记） */
function isInSkippedScope(node) {
  let current = node?.nodeType === 3 ? node.parentElement : node;
  while (current && current.nodeType === 1) {
    if (isSkippedElement(current)) return true;
    current = current.parentElement;
  }
  return false;
}

const translationCore = {
  /** 页面是否正在卸载（只读，单一来源为 core/pageLifecycle） */
  get isPageUnloading() {
    return isPageUnloading();
  },
  cacheCleanupTimer: null,
  unloadHandler: null,

  init() {
    try {
      // 向 core 层注入词典恢复能力：core 只持有钩子，不感知词典实现
      ErrorHandler.registerDictionaryRecovery(() => dictionaryManager.init());
      dictionaryManager.init();
      this.unloadHandler = setupPageUnloadHandler(this);
      this.cacheCleanupTimer = startCacheCleanupTimer(this);
      this.warmUpCache();

      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 翻译核心初始化完成');
      }
    } catch (error) {
      ErrorHandler.handleError('翻译核心初始化', error, ErrorHandler.ERROR_TYPES.INITIALIZATION);
    }
  },

  cleanup() {
    try {
      if (this.cacheCleanupTimer) {
        clearInterval(this.cacheCleanupTimer);
        this.cacheCleanupTimer = null;
      }

      if (this.unloadHandler) {
        window.removeEventListener('beforeunload', this.unloadHandler);
        window.removeEventListener('unload', this.unloadHandler);
        window.removeEventListener('pagehide', this.unloadHandler);
        this.unloadHandler = null;
      }

      this.clearCache();

      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 翻译核心资源清理完成');
      }
    } catch (error) {
      ErrorHandler.handleError('翻译核心资源清理', error, ErrorHandler.ERROR_TYPES.OTHER);
    }
  },

  detectPageMode() {
    return pageModeDetector.detectPageMode();
  },

  getCurrentPageModeConfig() {
    return pageModeDetector.getCurrentPageModeConfig();
  },

  async translate(targetElements = null) {
    return translate(targetElements);
  },

  translateCriticalElementsOnly() {
    return translateCriticalElementsOnly();
  },

  /**
   * 应用页面显示语言模式（中文译文 / 英文原文）
   * @param {'zh'|'en'} mode - 目标模式
   * @returns {Promise<'zh'|'en'>} 实际应用的模式
   */
  async applyLanguageMode(mode) {
    const next = setLanguageMode(normalizeLanguageMode(mode));
    if (next === 'en') {
      // 先置 en 阻断引擎后续对账，再把已写入的译文还原为英文原文
      restoreOriginals();
      return next;
    }
    await this.translate();
    return next;
  },

  /**
   * 对页面监控送来的 DOM 变更批次做幂等对账
   * @param {{texts?: Iterable<Text>, elements?: Iterable<Element>, subtrees?: Iterable<Element>, restore?: Iterable<Element>}} batch - 变更集
   * @returns {number} 改写次数
   */
  reconcileBatch(batch) {
    if (!batch) return 0;
    let changed = 0;
    // 动态跳过标记出现时，先按注册表还原该子树已写入的译文
    for (const root of batch.restore || []) {
      if (isSkippedElement(root)) changed += restoreOriginals(root);
    }
    // 跳过范围内的节点不得进入对账：否则「当前值 === source 复用旧译文」会立刻把还原结果翻回去
    const filterNodes = (nodes) =>
      Array.from(nodes || []).filter((node) => !isInSkippedScope(node));
    return (
      reconcileChanged({
        elements: filterNodes(batch.elements),
        subtrees: filterNodes(batch.subtrees),
        texts: filterNodes(batch.texts),
      }) + changed
    );
  },

  cleanCache() {
    cacheController.cleanCache();
  },

  clearCache() {
    cacheController.clearCache();
  },

  warmUpCache() {
    cacheController.warmUpCache(this.isPageUnloading);
  },

  /**
   * 性能快照：作为装配根注入给 UI 性能面板的数据源
   * @returns {Object} 性能统计
   */
  getPerformanceStats: () => performanceMonitor.getPerformanceStats(),
};

/**
 * 配置界面基础布局样式（遮罩、面板外壳、头部、底部与全局响应式）
 * @file src/userscript/ui/styles/configUI/base.js
 */

const baseStyles = `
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

/**
 * 配置界面内容区与设置项样式
 * @file src/userscript/ui/styles/configUI/components.js
 */

const componentStyles = `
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

/**
 * 性能监控面板样式（2×2 指标网格、两列明细与操作按钮）
 * @file src/userscript/ui/styles/configUI/metrics.js
 */

const metricStyles = `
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

/**
 * 配置界面底部操作按钮样式
 * @file src/userscript/ui/styles/configUI/buttons.js
 */

const buttonStyles = `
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

/**
 * GitHub 中文翻译配置界面样式模块
 * @file src\userscript\ui\styles\configUI\index.js
 */

/**
 * 获取配置界面的完整样式
 * @returns {string} CSS样式字符串
 */
function getConfigUIStyles() {
  return baseStyles + componentStyles + metricStyles + buttonStyles;
}

/**
 * 将样式添加到页面
 */
function addConfigUIStyles() {
  const style = document.createElement('style');
  style.textContent = getConfigUIStyles();
  document.head.appendChild(style);
}

/**
 * 配置界面通用 DOM 构建原语
 * @file src/userscript/ui/components/dom.js
 * @description configUI/renderer 与 perfPanel 共用 section / item / label 结构，
 *   这里收敛为三个原语，保证两个面板的层级与类名一致。
 */

const SECTION_CLASS = 'github-i18n-config-section';
const ITEM_CLASS = 'github-i18n-config-item';
const LABEL_CLASS = 'github-i18n-config-label';
const DEFAULT_EMOJI_COLOR = '#d29922';

/**
 * 创建配置分区（可选前置 emoji 与语义化 id）
 * @param {string} title - 分区标题
 * @param {{id?: string, emoji?: string, emojiColor?: string}} [options] - 分区选项
 * @returns {HTMLElement} 分区元素
 */
function createSection(title, options = {}) {
  const section = document.createElement('div');
  section.className = SECTION_CLASS;
  if (options.id) {
    section.id = options.id;
  }

  const heading = document.createElement('h4');
  if (options.emoji) {
    const badge = document.createElement('span');
    badge.style.color = options.emojiColor || DEFAULT_EMOJI_COLOR;
    badge.textContent = options.emoji;
    heading.appendChild(badge);
    heading.appendChild(document.createTextNode(` ${title}`));
  } else {
    heading.textContent = title;
  }

  section.appendChild(heading);
  return section;
}

/**
 * 创建一行配置项容器
 * @returns {HTMLElement} 行容器
 */
function createItemRow() {
  const row = document.createElement('div');
  row.className = ITEM_CLASS;
  return row;
}

/**
 * 创建勾选项（label 包裹 checkbox 与文案）
 * @param {{id: string, label: string, checked?: boolean, className?: string}} item - 勾选项配置
 * @returns {HTMLElement} 行容器
 */
function createCheckboxItem(item) {
  const row = createItemRow();
  if (item.className) {
    row.classList.add(item.className);
  }

  const label = document.createElement('label');
  label.className = LABEL_CLASS;

  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = item.id;
  input.checked = Boolean(item.checked);

  label.appendChild(input);
  label.appendChild(document.createTextNode(item.label));
  row.appendChild(label);

  return row;
}

/**
 * 创建「标签 + 数值」行（数值元素由调用方后续填充）
 * @param {string} labelText - 标签文案
 * @param {string} valueId - 数值元素 id
 * @returns {{row: HTMLElement, value: HTMLElement}} 行容器与数值元素
 */
function createTextItem(labelText, valueId) {
  const row = createItemRow();

  const label = document.createElement('span');
  label.className = LABEL_CLASS;
  label.textContent = labelText;

  const value = document.createElement('span');
  value.id = valueId;

  row.appendChild(label);
  row.appendChild(value);

  return { row, value };
}

/**
 * GitHub 中文翻译性能监控组件
 * @file src/userscript/ui/components/perfPanel.js
 * @version 1.13.35
 * @date 2026-09-23
 * @author Sut
 * @description 性能监控区域组件
 */

/** 无数据时按钮反馈文案的自动复位时长（毫秒） */
const NO_DATA_FEEDBACK_MS = 1500;

/**
 * @type {null | { getPerformanceStats: () => Object }}
 * 性能数据源：由装配根注入，UI 组件不直接依赖翻译核心门面
 */
let performanceSource = null;

/**
 * 注入性能数据源（由 main/lifecycle 装配时调用）
 * @param {null | { getPerformanceStats: () => Object }} source - 数据源
 * @returns {void}
 */
function setPerformanceSource(source) {
  performanceSource = source && typeof source.getPerformanceStats === 'function' ? source : null;
}

/**
 * 创建性能监控区域
 * @returns {HTMLElement} 性能监控区域元素
 */
function createPerformanceMonitoringSection() {
  const section = createSection('性能监控', { id: 'github-i18n-performance-section' });

  const perfGrid = document.createElement('div');
  perfGrid.className = 'github-i18n-perf-grid';
  perfGrid.id = 'github-i18n-performance-stats';

  const stats = [
    { key: 'duration', label: '总耗时', unit: 'ms', id: 'github-i18n-stat-duration' },
    { key: 'elements', label: '翻译项', unit: '', id: 'github-i18n-stat-elements' },
    { key: 'texts', label: '译文条', unit: '', id: 'github-i18n-stat-texts' },
    { key: 'cacheRate', label: '命中率', unit: '%', id: 'github-i18n-stat-cache-rate' },
  ];

  stats.forEach((stat) => {
    const statDiv = document.createElement('div');
    statDiv.className = 'github-i18n-perf-stat';

    const k = document.createElement('div');
    k.className = 'k';
    k.textContent = stat.label;

    const v = document.createElement('div');
    v.className = 'v';
    v.id = stat.id;
    v.textContent = '-';

    statDiv.appendChild(k);
    statDiv.appendChild(v);
    perfGrid.appendChild(statDiv);
  });

  section.appendChild(perfGrid);

  const advancedStatsDiv = document.createElement('div');
  advancedStatsDiv.id = 'github-i18n-advanced-stats';
  advancedStatsDiv.className = 'github-i18n-advanced-stats';

  const advancedStats = [
    { label: '缓存命中', id: 'github-i18n-stat-cache-hits' },
    { label: '缓存未命中', id: 'github-i18n-stat-cache-misses' },
    { label: 'DOM 操作', id: 'github-i18n-stat-dom' },
    { label: '网络请求', id: 'github-i18n-stat-network' },
    { label: '批处理次数', id: 'github-i18n-stat-batches' },
  ];

  advancedStats.forEach((stat) => {
    const { row, value } = createTextItem(stat.label, stat.id);
    value.className = 'github-i18n-stat-value';
    value.textContent = '-';
    advancedStatsDiv.appendChild(row);
  });

  section.appendChild(advancedStatsDiv);

  const actionsDiv = document.createElement('div');
  actionsDiv.id = 'github-i18n-perf-actions';
  actionsDiv.className = 'github-i18n-config-actions';

  const refreshBtn = document.createElement('button');
  refreshBtn.type = 'button';
  refreshBtn.id = 'github-i18n-refresh-stats';
  refreshBtn.textContent = '刷新性能数据';
  refreshBtn.addEventListener('click', updatePerformanceStats);

  const exportBtn = document.createElement('button');
  exportBtn.type = 'button';
  exportBtn.id = 'github-i18n-export-stats';
  exportBtn.textContent = '导出性能数据';
  exportBtn.addEventListener('click', () => {
    const data = exportPerformanceStats();
    if (!data) {
      const original = exportBtn.textContent;
      exportBtn.textContent = '暂无数据';
      exportBtn.disabled = true;
      setTimeout(() => {
        exportBtn.textContent = original;
        exportBtn.disabled = false;
      }, NO_DATA_FEEDBACK_MS);
    }
  });

  actionsDiv.appendChild(refreshBtn);
  actionsDiv.appendChild(exportBtn);

  section.appendChild(actionsDiv);

  return section;
}

/**
 * 更新性能统计数据显示
 */
function updatePerformanceStats() {
  if (isPageUnloading()) return;

  if (performanceSource) {
    const stats = performanceSource.getPerformanceStats();

    const durationEl = document.getElementById('github-i18n-stat-duration');
    if (durationEl) durationEl.textContent = `${stats.totalDuration} ms`;

    const elementsEl = document.getElementById('github-i18n-stat-elements');
    if (elementsEl) elementsEl.textContent = stats.elementsProcessed;

    const textsEl = document.getElementById('github-i18n-stat-texts');
    if (textsEl) textsEl.textContent = stats.textsTranslated;

    const cacheRateEl = document.getElementById('github-i18n-stat-cache-rate');
    if (cacheRateEl) cacheRateEl.textContent = `${stats.cacheHitRate}%`;

    const cacheHitsEl = document.getElementById('github-i18n-stat-cache-hits');
    if (cacheHitsEl) cacheHitsEl.textContent = stats.cacheHits;

    const cacheMissesEl = document.getElementById('github-i18n-stat-cache-misses');
    if (cacheMissesEl) cacheMissesEl.textContent = stats.cacheMisses;

    const domOpsEl = document.getElementById('github-i18n-stat-dom');
    if (domOpsEl) domOpsEl.textContent = stats.domOperations;

    const networkEl = document.getElementById('github-i18n-stat-network');
    if (networkEl) networkEl.textContent = stats.networkRequests;

    const batchesEl = document.getElementById('github-i18n-stat-batches');
    if (batchesEl) batchesEl.textContent = stats.batchProcessings;
  }
}

/**
 * 导出性能数据
 * @returns {Object} 性能数据对象
 */
function exportPerformanceStats() {
  if (performanceSource) {
    const stats = performanceSource.getPerformanceStats();
    const exportData = {
      timestamp: new Date().toISOString(),
      version: VERSION,
      ...stats,
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `github-i18n-performance-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // 延迟回收：blob URL 需在浏览器完成下载请求期间保持有效，立即回收在部分浏览器会导致下载失败
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    return exportData;
  }
  return null;
}

/**
 * 编码安全工具模块
 * @file securityUtils.js
 * @version 1.9.21
 * @date 2026-06-10
 * @author Sut
 * @description 包含编码、加密、数据混淆等安全相关工具
 */

const RADIX_16 = 16;
const PAD_LENGTH_2 = 2;
const PAD_CHAR = '0';
const BYTE_RANGE = 256;

/**
 * 将字符串转为 UTF-8 字节串（替代已废弃的 unescape + encodeURIComponent 组合）
 * @param {string} data - 原始字符串
 * @returns {string} 每字符对应一个字节的字符串
 */
function toBinaryString(data) {
  return Array.from(new TextEncoder().encode(data), (byte) => String.fromCharCode(byte)).join('');
}

/**
 * 将 UTF-8 字节串还原为字符串（替代已废弃的 escape + decodeURIComponent 组合）
 * @param {string} binary - 每字符对应一个字节的字符串
 * @returns {string} 原始字符串
 */
function fromBinaryString(binary) {
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0) % BYTE_RANGE);
  return new TextDecoder().decode(bytes);
}

/**
 * 对数据进行Base64编码（用于轻量级数据混淆，非加密）
 * @param {string} data - 要编码的数据
 * @returns {string} Base64编码后的字符串
 */
function base64Encode(data) {
  try {
    return btoa(toBinaryString(data));
  } catch (_error) {
    return data;
  }
}

/**
 * 对Base64编码的数据进行解码
 * @param {string} encodedData - Base64编码的字符串
 * @returns {string|null} 解码后的字符串或null
 */
function base64Decode(encodedData) {
  try {
    return fromBinaryString(atob(encodedData));
  } catch (_error) {
    return null;
  }
}

/**
 * 混淆敏感配置数据（轻量级保护）
 * 使用XOR加密配合Base64编码
 * @param {string} data - 要混淆的数据
 * @param {string} key - 混淆密钥
 * @returns {string} 混淆后的数据
 */
function obfuscateData(data, key = 'github-i18n-secure') {
  try {
    const encoded = base64Encode(data);
    let result = '';
    for (let i = 0; i < encoded.length; i++) {
      // eslint-disable-next-line no-bitwise
      const charCode = encoded.charCodeAt(i) ^ key.charCodeAt(i % key.length);
      result += String.fromCharCode(charCode);
    }
    return base64Encode(result);
  } catch (_error) {
    return data;
  }
}

/**
 * 还原被混淆的配置数据
 * @param {string} obfuscatedData - 被混淆的数据
 * @param {string} key - 混淆密钥
 * @returns {string|null} 还原后的数据或null
 */
function deobfuscateData(obfuscatedData, key = 'github-i18n-secure') {
  try {
    const decoded = base64Decode(obfuscatedData);
    if (!decoded) return null;
    let result = '';
    for (let i = 0; i < decoded.length; i++) {
      // eslint-disable-next-line no-bitwise
      const charCode = decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length);
      result += String.fromCharCode(charCode);
    }
    return base64Decode(result);
  } catch (_error) {
    return null;
  }
}

/**
 * 计算字符串的SHA-256哈希值
 * @param {string} data - 要计算哈希的数据
 * @returns {Promise<string>} SHA-256哈希值（十六进制格式）
 */
async function sha256Hash(data) {
  try {
    const msgUint8 = new TextEncoder().encode(data);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(RADIX_16).padStart(PAD_LENGTH_2, PAD_CHAR)).join('');
  } catch (_error) {
    return '';
  }
}

/**
 * 配置界面数据持久化模块
 * @file src/userscript/ui/configUI/store.js
 */

const CONFIG_STORAGE_KEY = 'github-i18n-config';

const configStore = {
  loadUserSettings() {
    try {
      const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (!saved) return {};

      // 尝试解码混淆的数据
      const decoded = deobfuscateData(saved);
      if (decoded) {
        return JSON.parse(decoded);
      }

      // 如果解码失败，尝试直接解析（兼容旧格式）
      try {
        return JSON.parse(saved);
      } catch (_e) {
        return {};
      }
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 加载用户配置失败:', sanitizeErrorMessage(error));
      }
      return {};
    }
  },

  /**
   * 保存用户设置
   * @param {object} settings - 面板上的扁平开关值
   * @returns {object} 实际落盘的嵌套结构，供调用方直接 merge 回 CONFIG
   * @description 落盘结构必须与 CONFIG 的真实读取路径一致（performance.* / updateCheck.*）。
   *   历史版本存的是扁平键，重启后 merge 到 CONFIG 顶层，开关看似保存、实则从未生效。
   */
  saveUserSettings(settings) {
    const payload = {
      debugMode: settings.debugMode,
      updateCheck: { enabled: settings.autoUpdate },
      performance: {
        enablePartialMatch: settings.enablePartialMatch,
        enableContentTranslation: settings.enableContentTranslation,
        enableTranslationCache: settings.enableTranslationCache,
      },
    };
    try {
      const jsonData = JSON.stringify(payload);
      // 混淆存储配置数据
      const obfuscatedData = obfuscateData(jsonData);
      localStorage.setItem(CONFIG_STORAGE_KEY, obfuscatedData);
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 保存用户配置失败:', sanitizeErrorMessage(error));
      }
    }
    return payload;
  },

  resetUserSettings() {
    try {
      localStorage.removeItem(CONFIG_STORAGE_KEY);
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 重置用户配置失败:', sanitizeErrorMessage(error));
      }
    }
  },

  mergeUserConfig(target, source) {
    const merge = (t, s) => {
      for (const key in s) {
        if (Object.prototype.hasOwnProperty.call(s, key)) {
          if (s[key] && typeof s[key] === 'object' && !Array.isArray(s[key])) {
            if (!t[key]) t[key] = {};
            merge(t[key], s[key]);
          } else {
            t[key] = s[key];
          }
        }
      }
      return t;
    };

    return merge(target, source);
  },
};

/**
 * 配置界面渲染模块
 * @file src/userscript/ui/configUI/renderer.js
 */

const configRenderer = {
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

/**
 * 浮动入口按钮拖动模块
 * @file src/userscript/ui/configUI/dragController.js
 * @description 让右下角入口按钮可自由拖动：指针事件拖拽、视口边界约束、
 *   位置写入 localStorage 并在刷新后恢复；拖动结束时在 pointerup 后短窗口内抑制一次指针合成 click。
 */

/** 位置持久化键（左/上相对视口的像素坐标） */
const POSITION_STORAGE_KEY = 'github-i18n-floating-button-position';

/** 位移小于该值仍按点击处理，避免手抖把点击判成拖动 */
const DRAG_THRESHOLD_PX = 4;

/** 按钮与视口边缘的最小间距 */
const VIEWPORT_MARGIN_PX = 8;

/** 尺寸测量失败时的兜底值 */
const DEFAULT_BUTTON_SIZE_PX = 52;

/** 拖动释放后抑制合成 click 的时间窗口（毫秒），以 pointerup 时间戳为基准 */
const SUPPRESS_CLICK_WINDOW_MS = 250;

/** 读取已保存的位置，非法数据一律丢弃 */
function readStoredPosition() {
  try {
    const raw = localStorage.getItem(POSITION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.left !== 'number' || typeof parsed?.top !== 'number') return null;
    return parsed;
  } catch (_error) {
    return null;
  }
}

/** 写入位置，存储不可用时静默跳过 */
function storePosition(left, top) {
  try {
    localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify({ left, top }));
  } catch (_error) {
    // 隐私模式或配额不足：位置仅在本次会话生效
  }
}

/**
 * 把坐标夹到视口内，保证按钮左右上下都不会被拖出屏幕
 * @param {number} left - 期望的左边距
 * @param {number} top - 期望的上边距
 * @param {{width:number,height:number}} size - 按钮尺寸
 * @returns {{left:number,top:number}} 合法的坐标
 */
function clampToViewport(left, top, size) {
  const maxLeft = Math.max(VIEWPORT_MARGIN_PX, window.innerWidth - size.width - VIEWPORT_MARGIN_PX);
  const maxTop = Math.max(
    VIEWPORT_MARGIN_PX,
    window.innerHeight - size.height - VIEWPORT_MARGIN_PX,
  );
  return {
    left: Math.min(Math.max(left, VIEWPORT_MARGIN_PX), maxLeft),
    top: Math.min(Math.max(top, VIEWPORT_MARGIN_PX), maxTop),
  };
}

/** 用 left/top 定位；此时必须清掉 right/bottom，否则两者会同时生效 */
function placeButton(button, left, top) {
  button.style.left = `${Math.round(left)}px`;
  button.style.top = `${Math.round(top)}px`;
  button.style.right = 'auto';
  button.style.bottom = 'auto';
}

/** 拖动结束后恢复上一次保存的位置（无记录或记录已越界时回落到默认右下角） */
function restoreDragPosition(element) {
  const saved = readStoredPosition();
  if (!saved) return;
  const rect = element.getBoundingClientRect();
  const pos = clampToViewport(saved.left, saved.top, {
    width: rect.width || DEFAULT_BUTTON_SIZE_PX,
    height: rect.height || DEFAULT_BUTTON_SIZE_PX,
  });
  placeButton(element, pos.left, pos.top);
}

/**
 * 绑定拖动行为
 * @param {HTMLElement} element - 被移动并记录位置的元素
 * @param {HTMLElement} [handle=element] - 接收指针事件的拖动手柄（默认同 element）
 */
function makeDraggable(element, handle = element) {
  let pressed = false;
  let dragging = false;
  /** 抑制合成 click 的截止时间戳（0 表示不抑制） */
  let suppressClickUntil = 0;
  /** 最近一次 pointerdown 的时间戳，用于区分键盘激活与指针合成 click */
  let lastPointerDownAt = 0;
  let activePointerId = null;
  let startX = 0;
  let startY = 0;
  let offsetX = 0;
  let offsetY = 0;

  function clearSuppressClick() {
    suppressClickUntil = 0;
  }

  function finishPress(event) {
    if (event && activePointerId !== null && event.pointerId !== activePointerId) return;
    window.removeEventListener('pointermove', handleMove);
    window.removeEventListener('pointerup', finishPress);
    window.removeEventListener('pointercancel', finishPress);
    if (dragging) {
      // 取样式值而非再量布局：拖动中样式已是最终位置，且无布局环境 rect 会返回 0
      const left = parseFloat(element.style.left);
      const top = parseFloat(element.style.top);
      if (Number.isFinite(left) && Number.isFinite(top)) {
        storePosition(left, top);
      }
      // 以 pointerup 时刻开启抑制窗口，覆盖延迟到达的合成 click（触屏/辅助技术可达 80ms+）
      suppressClickUntil = Date.now() + SUPPRESS_CLICK_WINDOW_MS;
    }
    pressed = false;
    dragging = false;
    activePointerId = null;
    element.classList.remove('github-i18n-dragging');
  }

  function handleMove(event) {
    if (!pressed || (activePointerId !== null && event.pointerId !== activePointerId)) return;
    if (!dragging) {
      const moved = Math.abs(event.clientX - startX) + Math.abs(event.clientY - startY);
      if (moved < DRAG_THRESHOLD_PX) return;
      dragging = true;
      element.classList.add('github-i18n-dragging');
    }
    const rect = element.getBoundingClientRect();
    const pos = clampToViewport(event.clientX - offsetX, event.clientY - offsetY, {
      width: rect.width,
      height: rect.height,
    });
    placeButton(element, pos.left, pos.top);
    // 触边后元素会落后于指针，重算抓取偏移，往回拖时才不会「黏住不动」
    offsetX = event.clientX - pos.left;
    offsetY = event.clientY - pos.top;
  }

  handle.addEventListener(
    'click',
    (event) => {
      if (suppressClickUntil === 0) return;
      // 窗口过期即放行，避免残留吞掉后续真实点击
      if (Date.now() > suppressClickUntil) {
        clearSuppressClick();
        return;
      }
      // 键盘 Enter/Space：detail=0 且屏幕坐标为 (0,0)，且本次激活前无最近 pointerdown
      const isKeyboardActivation =
        event.detail === 0 &&
        event.screenX === 0 &&
        event.screenY === 0 &&
        (lastPointerDownAt === 0 || Date.now() - lastPointerDownAt > SUPPRESS_CLICK_WINDOW_MS);
      if (isKeyboardActivation) return;
      // 首次指针 click 消费抑制即止，后续点击不再被吞
      clearSuppressClick();
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );

  handle.addEventListener('pointerdown', (event) => {
    if (pressed || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const rect = element.getBoundingClientRect();
    startX = event.clientX;
    startY = event.clientY;
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;
    activePointerId = event.pointerId ?? null;
    lastPointerDownAt = Date.now();
    pressed = true;
    dragging = false;
    clearSuppressClick();
    // 不调用 setPointerCapture：捕获会把 pointerup/click 重定向到容器，内部按钮收不到点击；
    // 改为拖动期间在 window 上监听，按钮点击与拖动手柄共存
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', finishPress);
    window.addEventListener('pointercancel', finishPress);
  });

  // 视口变化后可能把工具条留在屏幕外，重新夹一次
  window.addEventListener('resize', () => {
    const rect = element.getBoundingClientRect();
    if (!element.style.left) return;
    const pos = clampToViewport(rect.left, rect.top, { width: rect.width, height: rect.height });
    placeButton(element, pos.left, pos.top);
  });
}

/**
 * 合并悬浮胶囊（语言切换 + 设置入口）样式
 * @file src/userscript/ui/styles/configUI/floating.js
 */

/**
 * 获取悬浮胶囊样式
 * @returns {string} CSS 文本
 */
function getFloatingToolStyles() {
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

/**
 * 配置界面启动引导模块
 * @file src/userscript/ui/configUI/bootstrap.js
 * @description 负责合并悬浮胶囊（中英文切换 + 设置入口）注入、用户脚本菜单注册与清理
 */

/** 悬浮工具条容器 ID（语义化，便于脚本选取与测试定位） */
const FLOATING_TOOLBAR_ID = 'github-i18n-floating-toolbar';
/** 悬浮胶囊内设置入口按钮 ID */
const FLOATING_BUTTON_ID = 'github-i18n-floating-button';
/** 中英文切换分段按钮 ID */
const LANGUAGE_TOGGLE_ID = 'github-i18n-language-toggle';

const FLOATING_TOOL_STYLE_ID = 'github-i18n-floating-tool-style';

/** 语言切换胶囊的无障碍/提示文案 */
const LANGUAGE_LABELS = {
  zh: '当前显示中文译文，点击切换为英文原文',
  en: '当前显示英文原文，点击切换为中文译文',
};

const configBootstrap = {
  /**
   * 注入悬浮工具所需样式（幂等）
   */
  injectStyles() {
    if (document.getElementById(FLOATING_TOOL_STYLE_ID)) {
      return;
    }
    const style = document.createElement('style');
    style.id = FLOATING_TOOL_STYLE_ID;
    style.textContent = getFloatingToolStyles();
    document.head.appendChild(style);
  },

  /**
   * 创建页面右下角合并悬浮胶囊（左侧语言切换 + 右侧设置入口）
   * @param {Function} onOpenPanel - 点击设置入口回调
   * @returns {{toolbar: HTMLElement, button: HTMLButtonElement, languageToggle: HTMLButtonElement}} 元素集合
   */
  createFloatingTool(onOpenPanel) {
    this.injectStyles();

    let toolbar = document.getElementById(FLOATING_TOOLBAR_ID);
    if (!toolbar) {
      toolbar = this.buildFloatingTool();
      document.body.appendChild(toolbar);

      // 先恢复上次拖动后的位置，再绑定拖动；拖动后的指针合成 click 由 dragController
      // 在捕获阶段按 pointerup 时间窗统一抑制，键盘激活照常放行
      restoreDragPosition(toolbar);
      makeDraggable(toolbar, toolbar);
      const button = toolbar.querySelector(`#${FLOATING_BUTTON_ID}`);
      button?.addEventListener('click', (event) => onOpenPanel?.(event));
    }

    return {
      toolbar,
      button: toolbar.querySelector(`#${FLOATING_BUTTON_ID}`),
      languageToggle: toolbar.querySelector(`#${LANGUAGE_TOGGLE_ID}`),
    };
  },

  /**
   * 构建合并悬浮胶囊 DOM（未挂载）
   * @returns {HTMLElement} 胶囊元素
   */
  buildFloatingTool() {
    const toolbar = document.createElement('div');
    toolbar.id = FLOATING_TOOLBAR_ID;

    const languageToggle = document.createElement('button');
    languageToggle.id = LANGUAGE_TOGGLE_ID;
    languageToggle.type = 'button';
    const options = [
      ['zh', '中'],
      ['en', 'EN'],
    ];
    options.forEach(([lang, text]) => {
      const option = document.createElement('span');
      option.className = 'github-i18n-language-option';
      option.dataset.lang = lang;
      option.setAttribute('aria-hidden', 'true');
      option.textContent = text;
      languageToggle.appendChild(option);
    });
    this.updateLanguageToggle(languageToggle, 'zh');

    // 细分隔线：区分「切换语言」与「打开设置」两组操作
    const divider = document.createElement('span');
    divider.className = 'github-i18n-floating-divider';
    divider.setAttribute('aria-hidden', 'true');

    const button = document.createElement('button');
    button.id = FLOATING_BUTTON_ID;
    button.type = 'button';
    button.title = '打开 GitHub 中文翻译设置';
    button.setAttribute('aria-label', '打开 GitHub 中文翻译设置');
    button.appendChild(this.createGearIcon());

    toolbar.appendChild(languageToggle);
    toolbar.appendChild(divider);
    toolbar.appendChild(button);

    return toolbar;
  },

  /**
   * 创建设置入口的齿轮图标（内联 SVG，避免依赖字体）
   * @returns {SVGElement} 图标元素
   */
  createGearIcon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', '12');
    circle.setAttribute('cy', '12');
    circle.setAttribute('r', '3');
    svg.appendChild(circle);

    const path = document.createElementNS(ns, 'path');
    path.setAttribute(
      'd',
      'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z',
    );
    svg.appendChild(path);

    return svg;
  },

  /**
   * 更新语言切换分段的当前模式显示与无障碍文案
   * @param {HTMLButtonElement|null} toggle - 分段按钮
   * @param {'zh'|'en'} mode - 当前语言模式
   */
  updateLanguageToggle(toggle, mode) {
    if (!toggle) return;
    const normalized = mode === 'en' ? 'en' : 'zh';
    const label = LANGUAGE_LABELS[normalized];
    toggle.dataset.mode = normalized;
    toggle.title = label;
    toggle.setAttribute('aria-label', label);
  },

  /**
   * 移除悬浮工具条
   */
  removeFloatingButton() {
    const toolbar = document.getElementById(FLOATING_TOOLBAR_ID);
    if (toolbar && toolbar.parentNode) {
      toolbar.parentNode.removeChild(toolbar);
    }
  },

  /**
   * 注册用户脚本管理器菜单命令（管理器不支持时静默跳过）
   * @param {{open: Function, translate: Function, toggleLanguage: Function}} handlers - 菜单回调
   */
  registerMenuCommands(handlers) {
    if (typeof GM_registerMenuCommand !== 'function') {
      return;
    }

    try {
      GM_registerMenuCommand('打开配置面板', handlers.open);
      GM_registerMenuCommand('立即翻译页面', handlers.translate);
      GM_registerMenuCommand('切换中文 / English', handlers.toggleLanguage);
    } catch (_error) {
      // 菜单注册失败不影响主流程
    }
  },
};

/**
 * 页面语言切换控制器
 * @file src/userscript/ui/configUI/languageSwitch.js
 * @description 串联悬浮工具胶囊与配置面板「页面语言」分段按钮的显示与点击：
 *   读取持久化模式、刷新按钮状态，并把切换请求交给装配根注入的动作（不直连翻译核心）。
 */

const languageSwitch = {
  /** 当前语言模式（与核心 languageMode 同步） */
  mode: getLanguageMode(),
  toggle: null,
  panel: null,
  action: null,

  /**
   * 注入语言切换动作（由装配根调用）
   * @param {(mode: 'zh'|'en') => Promise<string>} fn - 切换动作
   */
  setAction(fn) {
    this.action = typeof fn === 'function' ? fn : null;
  },

  /**
   * 绑定悬浮工具胶囊按钮
   * @param {HTMLButtonElement|null} toggle - 胶囊按钮
   */
  attachToolbarToggle(toggle) {
    if (this.toggle) {
      this.toggle.removeEventListener('click', this.handleToggleClick);
    }
    this.toggle = toggle || null;
    this.toggle?.addEventListener('click', this.handleToggleClick);
    this.refresh();
  },

  /**
   * 绑定配置面板语言分段按钮（事件委托）
   * @param {HTMLElement|null} container - 配置面板容器
   */
  attachPanel(container) {
    if (this.panel) {
      this.panel.removeEventListener('click', this.handlePanelClick);
    }
    this.panel = container || null;
    this.panel?.addEventListener('click', this.handlePanelClick);
    this.refresh();
  },

  /** 解除面板绑定 */
  detachPanel() {
    if (this.panel) {
      this.panel.removeEventListener('click', this.handlePanelClick);
    }
    this.panel = null;
  },

  /** 胶囊点击：在中文译文与英文原文间切换 */
  handleToggleClick() {
    const next = languageSwitch.mode === 'en' ? 'zh' : 'en';
    languageSwitch.switchTo(next);
  },

  /**
   * 面板分段点击（事件委托）
   * @param {MouseEvent} event - 点击事件
   */
  handlePanelClick(event) {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    const option = target.closest('.github-i18n-language-option-btn');
    const lang = option?.dataset?.lang;
    if (!lang) return;
    languageSwitch.switchTo(lang);
  },

  /**
   * 切换并应用语言模式：先等核心动作成功再提交 UI 状态，失败回滚并可见记录
   * @param {'zh'|'en'} mode - 目标模式
   * @returns {Promise<'zh'|'en'>} 应用后的模式（失败时返回回滚后的原模式）
   */
  async switchTo(mode) {
    const next = normalizeLanguageMode(mode);
    const previous = this.mode;
    if (this.action) {
      try {
        await this.action(next);
      } catch (error) {
        this.mode = previous;
        this.refresh();
        ErrorHandler.handleError('切换页面语言', error, ErrorHandler.ERROR_TYPES.OTHER);
        return previous;
      }
    }
    this.mode = next;
    this.refresh();
    return next;
  },

  /** 刷新胶囊与面板按钮的视觉/无障碍状态 */
  refresh() {
    configBootstrap.updateLanguageToggle(this.toggle, this.mode);
    if (!this.panel) return;
    for (const btn of this.panel.querySelectorAll('.github-i18n-language-option-btn')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === this.mode));
    }
  },
};

/**
 * 配置面板焦点管理（Esc 关闭、Tab 焦点循环、关闭后焦点还原）
 * @file src/userscript/ui/configUI/panelFocus.js
 * @description 为 aria-modal 弹层提供键盘无障碍：激活时记录并转移焦点，
 *   在 document 上拦截 Esc 与 Tab；停用时解绑监听并把焦点还给触发元素。
 *   模块级共享激活令牌保证同一时刻只有一个管理器绑定 document 级监听。
 */

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/** 模块级共享激活令牌：{ token, panel, deactivate } */
let activeActivation = null;

/**
 * 判断控件是否可见且可交互
 * @param {HTMLElement} el - 候选元素
 * @returns {boolean} 是否应纳入 Tab 循环
 */
function isVisibleAndEnabled(el) {
  if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') return false;
  if (el.getAttribute('aria-disabled') === 'true') return false;
  if (typeof el.closest === 'function' && el.closest('fieldset[disabled]')) return false;
  if (typeof getComputedStyle !== 'function') return true;
  const style = getComputedStyle(el);
  return (
    style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse'
  );
}

/**
 * 获取弹层内可聚焦控件（按 DOM 顺序）
 * @param {HTMLElement} panel - 面板根节点
 * @returns {HTMLElement[]} 可聚焦元素列表
 */
function getFocusable(panel) {
  return Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR)).filter(isVisibleAndEnabled);
}

/**
 * 创建焦点管理器
 * @param {() => HTMLElement|null} getPanel - 获取面板根节点
 * @param {() => void} onEscape - Esc 关闭回调
 * @returns {{activate: () => boolean, deactivate: () => void}} 焦点管理接口
 */
function createPanelFocusManager(getPanel, onEscape) {
  const token = Symbol('panelFocus');
  let previousFocus = null;
  let active = false;

  function handleKeyDown(event) {
    if (event.defaultPrevented) return;
    const panel = getPanel();
    if (!panel) return;
    const current = document.activeElement;
    // 仅当焦点位于本面板内时接管键盘事件，避免抢占背景弹层或外部控件
    if (!panel.contains(current)) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      onEscape();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = getFocusable(panel);
    if (focusable.length === 0) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    // Tab 在首尾控件间循环
    if (event.shiftKey && current === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && current === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function deactivate() {
    if (!active) return;
    active = false;
    if (activeActivation?.token === token) activeActivation = null;
    document.removeEventListener('keydown', handleKeyDown);
    const target = previousFocus;
    previousFocus = null;
    if (target && typeof target.focus === 'function' && document.contains(target)) {
      target.focus();
    }
  }

  return {
    activate() {
      const panel = getPanel();
      if (!panel || active) return active;
      // 共享激活令牌：已有其他面板激活且仍挂载时不抢占焦点；已脱离文档则回收
      if (activeActivation && activeActivation.token !== token) {
        if (activeActivation.panel?.isConnected !== false) return false;
        activeActivation.deactivate();
      }
      active = true;
      activeActivation = { token, panel, deactivate };
      previousFocus = document.activeElement;
      document.addEventListener('keydown', handleKeyDown);
      // 优先聚焦可见的关闭按钮，保证键盘用户有明确起点
      const focusable = getFocusable(panel);
      const closeBtn = focusable.find((el) => el.classList?.contains('github-i18n-config-close'));
      (closeBtn || focusable[0] || panel).focus();
      return true;
    },
    deactivate,
  };
}

/**
 * 配置面板表单读写
 * @file src/userscript/ui/configUI/settingsForm.js
 * @description 从配置面板 DOM 读取开关值，并写入 CONFIG 实际消费的配置路径。
 */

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
const DEFAULT_SETTINGS = Object.freeze(readSettingsFromConfig(CONFIG));

/**
 * 读取配置面板上的开关值
 * @returns {{debugMode: boolean, enablePartialMatch: boolean, enableContentTranslation: boolean, autoUpdate: boolean, enableTranslationCache: boolean}} 扁平设置对象
 */
function readSettingsFromPanel() {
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
function writeSettingsToPanel(settings) {
  for (const [key, id] of Object.entries(CHECKBOX_IDS)) {
    const input = document.getElementById(id);
    if (input) input.checked = Boolean(settings[key]);
  }
}

/**
 * 把面板设置写入 CONFIG 的实际消费路径
 * @param {object} settings - 面板设置对象
 */
function applySettingsToConfig(settings) {
  CONFIG.debugMode = settings.debugMode;
  CONFIG.performance.enablePartialMatch = settings.enablePartialMatch;
  CONFIG.performance.enableContentTranslation = settings.enableContentTranslation;
  CONFIG.performance.enableTranslationCache = settings.enableTranslationCache;
  CONFIG.updateCheck.enabled = settings.autoUpdate;
}

/**
 * GitHub 中文翻译配置界面模块
 * @file src\userscript\ui\configUI\index.js
 */

class ConfigUI {
  constructor() {
    this.config = CONFIG;
    this.userConfig = {};
    this.isOpen = false;
    this.container = null;
    this.settings = configStore.loadUserSettings();
    /** 启动时的已存配置必须进入 merge，否则面板里改过的开关重启即失效 */
    this.userConfig = this.settings;
    this.eventListeners = [];
    /** @type {null | (() => Promise<void>)} 翻译动作，由装配根注入，避免 UI 直连核心门面 */
    this.translateAction = null;
    this.panelFocus = createPanelFocusManager(
      () => this.container?.querySelector('#github-i18n-config-panel'),
      () => this.hide(),
    );
  }

  /** 注入翻译动作（由 main/lifecycle 装配时调用） */
  setTranslateAction(fn) {
    this.translateAction = typeof fn === 'function' ? fn : null;
  }

  /** 注入语言切换动作（由 main/lifecycle 装配时调用） */
  setLanguageAction(fn) {
    this.languageAction = typeof fn === 'function' ? fn : null;
    languageSwitch.setAction(this.languageAction);
  }

  /** 初始化配置界面：合并用户配置、注册脚本菜单、创建悬浮工具条 */
  init() {
    this.mergeUserConfig();

    configBootstrap.registerMenuCommands({
      open: () => this.show(),
      translate: () => this.translateAction?.(),
      toggleLanguage: () => languageSwitch.switchTo(languageSwitch.mode === 'en' ? 'zh' : 'en'),
    });

    const { languageToggle } = configBootstrap.createFloatingTool(() => this.toggle());
    languageSwitch.attachToolbarToggle(languageToggle);
  }

  cleanup() {
    this.hide();
    this.cleanupEventListeners();
    configBootstrap.removeFloatingButton();
    this.container = null;
  }

  saveUserSettings(settings) {
    // store 返回落盘用的嵌套结构，直接作为下次 merge 的来源
    this.userConfig = configStore.saveUserSettings(settings);
    this.mergeUserConfig();
  }

  mergeUserConfig() {
    configStore.mergeUserConfig(CONFIG, this.userConfig);
  }

  createUI() {
    if (this.container) return;

    this.container = document.createElement('div');
    this.container.className = 'github-i18n-config-container';

    const configPanel = document.createElement('div');
    configPanel.id = 'github-i18n-config-panel';
    configPanel.className = 'github-i18n-config-panel';
    configPanel.tabIndex = -1;
    configPanel.setAttribute('role', 'dialog');
    configPanel.setAttribute('aria-modal', 'true');
    configPanel.setAttribute('aria-labelledby', 'github-i18n-config-title');

    configPanel.appendChild(configRenderer.createHeader());
    configPanel.appendChild(configRenderer.createContent(this.config));
    configPanel.appendChild(configRenderer.createFooter());

    this.container.appendChild(configPanel);

    addConfigUIStyles();
    this.addEventListeners();
  }

  show() {
    if (this.isOpen) return;
    if (!this.container) {
      this.createUI();
    }

    document.body.appendChild(this.container);
    languageSwitch.attachPanel(this.container);
    // 共享激活令牌拒绝时撤销挂载，避免无焦点管理的 aria-modal 面板出现
    if (!this.panelFocus.activate()) {
      this.container.parentNode?.removeChild(this.container);
      languageSwitch.detachPanel();
      return;
    }
    this.isOpen = true;
    setTimeout(updatePerformanceStats, 100);
  }

  hide() {
    if (!this.isOpen) return;
    this.panelFocus.deactivate();
    this.container?.parentNode?.removeChild(this.container);
    languageSwitch.detachPanel();
    this.isOpen = false;
  }

  toggle() {
    if (this.isOpen) {
      this.hide();
    } else {
      this.show();
    }
  }

  addEventListeners() {
    if (!this.container) return;

    const actions = [
      ['.github-i18n-config-close', () => this.hide()],
      ['.github-i18n-config-save', () => this.handleSave()],
      ['.github-i18n-config-reset', () => this.handleReset()],
      ['.github-i18n-config-cancel', () => this.hide()],
    ];
    for (const [selector, handler] of actions) {
      const element = this.container.querySelector(selector);
      element?.addEventListener('click', handler);
      this.eventListeners.push({ element, event: 'click', handler });
    }

    const handleContainerClick = (e) => {
      if (e.target === this.container) this.hide();
    };
    this.container.addEventListener('click', handleContainerClick);
    this.eventListeners.push({
      element: this.container,
      event: 'click',
      handler: handleContainerClick,
    });
  }

  cleanupEventListeners() {
    this.eventListeners.forEach(({ element, event, handler }) => {
      element?.removeEventListener(event, handler);
    });
    this.eventListeners = [];
  }

  handleSave() {
    const settings = readSettingsFromPanel();
    // 写入消费方实际读取的路径（此前写成 CONFIG 顶层键，4 个开关均为空操作）
    applySettingsToConfig(settings);

    this.saveUserSettings(settings);
    this.hide();
  }

  handleReset() {
    // 语义：设置与语言模式复位默认并触发重译；胶囊位置属界面布局偏好，保留不动
    configStore.resetUserSettings();
    this.userConfig = {};
    this.settings = {};
    applySettingsToConfig(DEFAULT_SETTINGS);
    writeSettingsToPanel(DEFAULT_SETTINGS);
    languageSwitch.switchTo('zh').catch(() => {});
    this.hide();
  }
}

/** 全局配置界面单例（供脚本生命周期与菜单调用） */
const configUI = new ConfigUI();

/**
 * JSON处理工具
 * @file src/utils/string/json.js
 */

function safeJSONParse(jsonString, defaultValue = null) {
  try {
    return JSON.parse(jsonString);
  } catch (error) {
    console.warn('[GitHub 中文翻译] JSON解析失败:', error);
    return defaultValue;
  }
}

function safeJSONStringify(obj, defaultValue = '{}') {
  try {
    return JSON.stringify(obj);
  } catch (error) {
    console.warn('[GitHub 中文翻译] JSON序列化失败:', error);
    return defaultValue;
  }
}

/**
 * 版本工具模块
 * @file src\userscript\versionUtils.js
 * @version 1.9.24
 * @date 2026-09-19
 * @author Sut
 * @description 版本比较、提取等工具函数
 */

/**
 * 从脚本内容中提取版本号
 * 支持多种版本号格式
 * @param {string} content - 脚本内容
 * @returns {string|null} 提取的版本号或null
 */
function extractVersion(content) {
  const patterns = [
    /\/\*\s*@version\s+(\d+\.\d+\.\d+)\s*\*\//i,
    /\/\/\s*@version\s+(\d+\.\d+\.\d+)/i,
    /\/\/\s*version\s*:\s*(\d+\.\d+\.\d+)/i,
    /version\s*=\s*['"](\d+\.\d+\.\d+)['"]/i,
    /version:\s*['"](\d+\.\d+\.\d+)['"]/i,
  ];

  for (const pattern of patterns) {
    const match = content.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * 比较版本号，判断是否有新版本
 * @param {string} newVersion - 新版本号
 * @param {string} currentVersion - 当前版本号
 * @returns {boolean} 是否有新版本
 */
function isNewerVersion(newVersion, currentVersion) {
  const newParts = newVersion.split('.').map(Number);
  const currentParts = currentVersion.split('.').map(Number);

  for (let i = 0; i < Math.max(newParts.length, currentParts.length); i++) {
    const newPart = newParts[i] || 0;
    const currentPart = currentParts[i] || 0;

    if (newPart > currentPart) {
      return true;
    } else if (newPart < currentPart) {
      return false;
    }
  }

  return false;
}

/**
 * 更新通知数据持久化模块
 * @file src/userscript/updateNotification/store.js
 */

const NOTIFICATION_DISMISSED_KEY = 'githubZhUpdateNotificationDismissed';
const LAST_NOTIFIED_VERSION_KEY = 'githubZhLastNotifiedVersion';
const VERSION_HISTORY_KEY = 'githubZhVersionHistory';
const MAX_HISTORY_LENGTH = 10;

const updateStore = {
  isDismissed() {
    return localStorage.getItem(NOTIFICATION_DISMISSED_KEY) === 'dismissed';
  },

  setDismissed() {
    localStorage.setItem(NOTIFICATION_DISMISSED_KEY, 'dismissed');
  },

  getLastNotifiedVersion() {
    return localStorage.getItem(LAST_NOTIFIED_VERSION_KEY);
  },

  setLastNotifiedVersion(version) {
    localStorage.setItem(LAST_NOTIFIED_VERSION_KEY, version);
  },

  clearNotificationDismissal() {
    try {
      localStorage.removeItem(NOTIFICATION_DISMISSED_KEY);
      localStorage.removeItem(LAST_NOTIFIED_VERSION_KEY);
      return true;
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 清除通知忽略状态失败:', error);
      }
      return false;
    }
  },

  recordVersionHistory(version) {
    try {
      let history = safeJSONParse(localStorage.getItem(VERSION_HISTORY_KEY), []);
      if (!Array.isArray(history)) history = [];

      history.push({
        version,
        detectedAt: Date.now(),
      });

      if (history.length > MAX_HISTORY_LENGTH) {
        history = history.slice(-MAX_HISTORY_LENGTH);
      }

      localStorage.setItem(VERSION_HISTORY_KEY, JSON.stringify(history));
    } catch (_error) {
      // 忽略存储错误
    }
  },
};

/**
 * 更新通知渲染模块
 * @file src/userscript/updateNotification/renderer.js
 */

const updateRenderer = {
  createNotification(newVersion, onHide) {
    const notification = document.createElement('div');
    notification.className =
      'fixed bottom-4 right-4 bg-blue-50 border border-blue-200 rounded-lg p-4 shadow-lg z-50 max-w-md transform transition-all duration-300 translate-y-0 opacity-100';

    const notificationId = `github-zh-update-${Date.now()}`;
    notification.id = notificationId;

    const flexContainer = document.createElement('div');
    flexContainer.className = 'flex items-start';
    notification.appendChild(flexContainer);

    const iconContainer = document.createElement('div');
    iconContainer.className = 'flex-shrink-0 bg-blue-100 rounded-full p-2';
    flexContainer.appendChild(iconContainer);

    const svgIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgIcon.setAttribute('class', 'h-6 w-6 text-blue-600');
    svgIcon.setAttribute('fill', 'none');
    svgIcon.setAttribute('viewBox', '0 0 24 24');
    svgIcon.setAttribute('stroke', 'currentColor');
    iconContainer.appendChild(svgIcon);

    const pathElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    pathElement.setAttribute('stroke-linecap', 'round');
    pathElement.setAttribute('stroke-linejoin', 'round');
    pathElement.setAttribute('stroke-width', '2');
    pathElement.setAttribute('d', 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z');
    svgIcon.appendChild(pathElement);

    const contentContainer = document.createElement('div');
    contentContainer.className = 'ml-3 flex-1';
    flexContainer.appendChild(contentContainer);

    const titleElement = document.createElement('p');
    titleElement.className = 'text-sm font-medium text-blue-800';
    titleElement.textContent = 'GitHub 中文翻译脚本更新';
    contentContainer.appendChild(titleElement);

    const messageElement = document.createElement('p');
    messageElement.className = 'text-sm text-blue-700 mt-1';
    messageElement.textContent = `发现新版本 ${newVersion}，建议更新以获得更好的翻译体验。`;
    contentContainer.appendChild(messageElement);

    const buttonsContainer = document.createElement('div');
    buttonsContainer.className = 'mt-3 flex space-x-2';
    contentContainer.appendChild(buttonsContainer);

    const updateButton = document.createElement('a');
    updateButton.id = `${notificationId}-update-btn`;
    updateButton.href = CONFIG.updateCheck.scriptUrl || '#';
    updateButton.target = '_blank';
    updateButton.rel = 'noopener noreferrer';
    updateButton.className =
      'inline-flex items-center px-3 py-1.5 border border-blue-300 text-sm leading-4 font-medium rounded-md text-blue-700 bg-white hover:bg-blue-50 transition-colors';
    updateButton.textContent = '立即更新';
    buttonsContainer.appendChild(updateButton);

    const laterButton = document.createElement('button');
    laterButton.id = `${notificationId}-later-btn`;
    laterButton.className =
      'inline-flex items-center px-3 py-1.5 border border-transparent text-sm leading-4 font-medium rounded-md text-blue-700 bg-transparent hover:bg-blue-50 transition-colors';
    laterButton.textContent = '稍后';
    laterButton.addEventListener('click', () => {
      onHide(notification, false);
    });
    buttonsContainer.appendChild(laterButton);

    const dismissButton = document.createElement('button');
    dismissButton.id = `${notificationId}-dismiss-btn`;
    dismissButton.className =
      'inline-flex items-center px-2 py-1 border border-transparent text-sm font-medium rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors';
    dismissButton.textContent = '不再提醒';
    dismissButton.addEventListener('click', () => {
      onHide(notification, true);
    });
    buttonsContainer.appendChild(dismissButton);

    return notification;
  },
};

/**
 * 更新通知模块
 * @file src\userscript\updateNotification\index.js
 */

const NOTIFICATION_AUTO_HIDE_MS = 20000;
const NOTIFICATION_ANIMATION_MS = 300;

/**
 * 显示更新通知
 * @param {string} newVersion - 新版本号
 */
function showUpdateNotification(newVersion) {
  const lastNotifiedVersion = updateStore.getLastNotifiedVersion();

  if (updateStore.isDismissed() || lastNotifiedVersion === newVersion) {
    if (CONFIG.debugMode && lastNotifiedVersion === newVersion) {
      console.log(`[GitHub 中文翻译] 已经通知过版本 ${newVersion} 的更新`);
    }
    return;
  }

  try {
    const notification = updateRenderer.createNotification(newVersion, hideNotification);

    if (document.body) {
      document.body.appendChild(notification);
      updateStore.setLastNotifiedVersion(newVersion);

      if (CONFIG.updateCheck.autoHideNotification !== false) {
        setTimeout(() => {
          hideNotification(notification, false);
        }, NOTIFICATION_AUTO_HIDE_MS);
      }

      if (CONFIG.debugMode) {
        console.log(`[GitHub 中文翻译] 显示更新通知: 版本 ${newVersion}`);
      }
    }
  } catch (error) {
    console.error('[GitHub 中文翻译] 创建更新通知失败:', error);
  }
}

/**
 * 隐藏通知元素（带动画效果）
 * @param {HTMLElement} notification - 通知元素
 * @param {boolean} permanently - 是否永久隐藏
 */
function hideNotification(notification, permanently = false) {
  try {
    notification.style.transform = 'translateY(20px)';
    notification.style.opacity = '0';

    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, NOTIFICATION_ANIMATION_MS);

    if (permanently) {
      updateStore.setDismissed();
      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 更新通知已永久隐藏');
      }
    }
  } catch (error) {
    console.error('[GitHub 中文翻译] 隐藏通知失败:', error);
  }
}

/**
 * 记录版本历史
 * @param {string} version - 版本号
 */
function recordVersionHistory(version) {
  updateStore.recordVersionHistory(version);
}

/**
 * 清除更新通知的忽略状态
 * @returns {boolean} 是否成功
 */
function clearNotificationDismissal() {
  return updateStore.clearNotificationDismissal();
}

/**
 * 函数工具模块
 * @file functionUtils.js
 * @version 1.9.21
 * @date 2026-06-10
 * @author Sut
 * @description 包含节流、防抖、延迟等函数相关工具
 */

/**
 * 防抖函数，延迟执行函数直到停止触发一段时间
 * 支持返回Promise
 * @param {Function} func - 要防抖的函数
 * @param {number} delay - 延迟时间（毫秒）
 * @param {Object} options - 配置选项
 * @param {boolean} options.leading - 是否在开始时执行一次（默认false）
 * @returns {Function} 防抖后的函数
 */
function debounce(func, delay, options = {}) {
  const { leading = false } = options;
  let timeout, result;

  const later = (context, args) => {
    result = func.apply(context, args);
  };

  return function () {
    const args = arguments;
    // eslint-disable-next-line no-invalid-this
    const context = this;
    const isLeadingCall = !timeout && leading;

    clearTimeout(timeout);
    timeout = setTimeout(() => later(context, args), delay);

    if (isLeadingCall) {
      result = func.apply(context, args);
    }

    return result;
  };
}

/**
 * 延迟函数，返回Promise的setTimeout
 * @param {number} ms - 延迟时间（毫秒）
 * @returns {Promise<void>}
 */
function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * 版本检查请求模块
 * @file src/userscript/versionChecker/fetcher.js
 * @version 2.0.1
 * @description 拉取远端脚本内容用于版本比对。完整性校验仅在配置了可信哈希时启用：
 *   未配置时不作校验（不伪造「已校验」的安全假象）；已配置却校验失败则拒绝使用内容。
 *   此前硬编码的占位哈希无法通过真实产物校验且失败仅 warn，属于无效安全控制，已移除。
 */

const FETCH_TIMEOUT_MS = 8000;
const EXPONENTIAL_BASE = 2;
const REQUEST_HEADERS = {
  'Cache-Control': 'no-cache',
  Accept: 'text/javascript, text/plain, */*',
};

/**
 * 通过脚本管理器 GM_xmlhttpRequest 拉取文本：绕过页面 CORS 预检（fetch 在 github.com 上必被拦）
 * @param {string} url - 目标地址
 * @param {number} timeoutMs - 超时毫秒
 * @returns {Promise<string>} 响应文本
 */
function gmRequestText(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const gm = globalThis.GM_xmlhttpRequest;
    let settled = false;
    let timer = null;
    const finish = (handler, value) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      handler(value);
    };
    timer = setTimeout(() => finish(reject, new Error('请求超时')), timeoutMs);
    try {
      gm({
        method: 'GET',
        url,
        headers: REQUEST_HEADERS,
        timeout: timeoutMs,
        onload: (response) => {
          const status = response?.status ?? 0;
          if (status >= 200 && status < 300) {
            finish(resolve, response.responseText ?? '');
          } else {
            finish(reject, new Error(`HTTP错误! 状态码: ${status}`));
          }
        },
        onerror: () => finish(reject, new Error('网络请求失败')),
        ontimeout: () => finish(reject, new Error('请求超时')),
        onabort: () => finish(reject, new Error('请求被中止')),
      });
    } catch (error) {
      finish(reject, error);
    }
  });
}

/**
 * 浏览器原生 fetch 兜底（无 GM_xmlhttpRequest 时使用，需目标允许跨域）
 * @param {string} url - 目标地址
 * @param {number} timeoutMs - 超时毫秒
 * @returns {Promise<string>} 响应文本
 */
async function fetchText(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: REQUEST_HEADERS,
      signal: controller.signal,
      credentials: 'omit',
    });
    if (!response.ok) {
      throw new Error(`HTTP错误! 状态码: ${response.status}`);
    }
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

/** 优先走 GM_xmlhttpRequest，缺失时退回 fetch */
function requestText(url, timeoutMs) {
  if (typeof globalThis.GM_xmlhttpRequest === 'function') {
    return gmRequestText(url, timeoutMs);
  }
  return fetchText(url, timeoutMs);
}

/**
 * 可信脚本哈希表：由构建/发版流程注入，键为脚本 URL、值为 SHA-256 十六进制串。
 * 运行期可通过 `globalThis.GITHUB_ZH_SCRIPT_HASHES` 覆盖（便于维护者在不改源码的情况下登记）。
 * @type {Record<string, string>}
 */
const KNOWN_SCRIPT_HASHES =
  (typeof globalThis !== 'undefined' && globalThis.GITHUB_ZH_SCRIPT_HASHES) || {};

const versionFetcher = {
  async fetchWithRetry(url, maxRetries = 2, retryDelay = 1000) {
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (CONFIG.debugMode && attempt > 0) {
          console.log(`[GitHub 中文翻译] 重试更新检查 (${attempt}/${maxRetries})...`);
        }

        const scriptContent = await requestText(url, FETCH_TIMEOUT_MS);

        // 仅在登记了可信哈希时校验；失败必须阻断，不能继续使用可疑内容
        if (KNOWN_SCRIPT_HASHES[url]) {
          const isValid = await this.verifyScriptIntegrity(scriptContent, url);
          if (!isValid) {
            throw new Error('脚本完整性验证失败，已中止更新检查');
          }
        }

        return scriptContent;
      } catch (error) {
        lastError = error;

        if (attempt === maxRetries) {
          throw error;
        }

        await delay(retryDelay * Math.pow(EXPONENTIAL_BASE, attempt));
      }
    }

    throw lastError;
  },

  async verifyScriptIntegrity(scriptContent, url) {
    try {
      const expectedHash = KNOWN_SCRIPT_HASHES[url];
      // 未登记可信哈希时不做校验，也不宣称已校验
      if (!expectedHash) return true;

      const actualHash = await sha256Hash(scriptContent);
      const isValid = actualHash === expectedHash;

      if (CONFIG.debugMode) {
        console.log(`[GitHub 中文翻译] 脚本完整性验证: ${isValid ? '通过' : '失败'}`);
      }

      return isValid;
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 脚本完整性验证出错:', sanitizeErrorMessage(error));
      }
      return false;
    }
  },
};

/**
 * 版本更新检查模块
 * @file src\userscript\versionChecker\index.js
 */

const DEFAULT_INTERVAL_HOURS = 24;
const HOURS_TO_MS = 60 * 60 * 1000;
const PARSE_INT_RADIX = 10;

const versionChecker = {
  async checkForUpdates() {
    if (!CONFIG.updateCheck.enabled) {
      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 已禁用更新检查');
      }
      return false;
    }

    const lastCheck = localStorage.getItem('githubZhLastUpdateCheck');
    const now = Date.now();
    const intervalMs = (CONFIG.updateCheck.intervalHours || DEFAULT_INTERVAL_HOURS) * HOURS_TO_MS;

    if (lastCheck && now - parseInt(lastCheck, PARSE_INT_RADIX) < intervalMs) {
      if (CONFIG.debugMode) {
        console.log(
          `[GitHub 中文翻译] 未达到更新检查间隔，跳过检查 (上次检查: ${new Date(parseInt(lastCheck, PARSE_INT_RADIX)).toLocaleString()})`,
        );
      }
      return false;
    }

    try {
      localStorage.setItem('githubZhLastUpdateCheck', now.toString());

      const scriptContent = await versionFetcher.fetchWithRetry(CONFIG.updateCheck.scriptUrl);

      const remoteVersion = extractVersion(scriptContent);

      if (!remoteVersion) {
        throw new Error('无法从远程脚本提取有效的版本号');
      }

      if (CONFIG.debugMode) {
        console.log(`[GitHub 中文翻译] 当前版本: ${CONFIG.version}, 远程版本: ${remoteVersion}`);
      }

      if (isNewerVersion(remoteVersion, CONFIG.version)) {
        showUpdateNotification(remoteVersion);

        if (CONFIG.updateCheck.autoUpdateVersion) {
          this.updateVersionInStorage(remoteVersion);
        }

        recordVersionHistory(remoteVersion);

        return true;
      }

      return false;
    } catch (error) {
      const sanitizedError = sanitizeErrorMessage(error);
      const errorMsg = `[GitHub 中文翻译] 检查更新时发生错误: ${sanitizedError}`;
      if (CONFIG.debugMode) {
        console.error(errorMsg);
      }

      try {
        localStorage.setItem(
          'githubZhUpdateError',
          JSON.stringify({
            message: sanitizedError,
            timestamp: now,
          }),
        );
      } catch (_e) {
        // 忽略存储错误
      }

      return false;
    }
  },

  updateVersionInStorage(newVersion) {
    try {
      const cacheData = {
        version: newVersion,
        cachedAt: Date.now(),
        currentVersion: CONFIG.version,
      };

      localStorage.setItem('githubZhCachedVersion', safeJSONStringify(cacheData));

      if (CONFIG.debugMode) {
        console.log(
          `[GitHub 中文翻译] 已缓存新版本号: ${newVersion} (缓存时间: ${new Date().toLocaleString()})`,
        );
      }

      return true;
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 更新缓存版本号时出错:', error);
      }
      return false;
    }
  },

  getCachedVersion() {
    try {
      const cachedData = safeJSONParse(localStorage.getItem('githubZhCachedVersion'));
      return cachedData;
    } catch (_error) {
      return null;
    }
  },

  clearNotificationDismissal,
};

/**
 * 页面监控状态模块
 * @file src/userscript/page-monitor/state.js
 * @description 只登记需要统一注销的事件监听。节点检查缓存已随 v2 引擎删除
 *   （引擎按当前 DOM 对账，不再缓存「检查过哪些节点」）。
 */
const pageMonitorState = {
  eventListeners: [],

  addEventListener(listener) {
    this.eventListeners.push(listener);
    listener.target.addEventListener(listener.type, listener.handler);
  },

  cleanupEventListeners() {
    this.eventListeners.forEach((listener) => {
      try {
        listener.target.removeEventListener(listener.type, listener.handler);
      } catch (error) {
        console.warn('[GitHub 中文翻译] 移除事件监听器失败:', error);
      }
    });
    this.eventListeners = [];
  },
};

/**
 * 路径变化监听模块
 * @file src\userscript\page-monitor\pathListener.js
 * @version 1.13.34
 * @date 2026-06-10
 * @author Sut
 * @description 监听URL路径变化
 */

const pathListener = {
  lastPath: '',
  onPathChange: null,
  originalPushState: null,
  originalReplaceState: null,
  /** 已注册的 popstate 回调，供重复 init / stop 精确注销 */
  popstateHandler: null,

  /** 还原 history 方法，避免重复 init 层层包装、cleanup 后仍污染页面 */
  restoreHistoryMethods() {
    if (this.originalPushState && typeof history !== 'undefined') {
      history.pushState = this.originalPushState;
      history.replaceState = this.originalReplaceState;
      this.originalPushState = null;
      this.originalReplaceState = null;
    }
  },

  /** 注销上一次经 pageMonitorState 登记的 popstate 监听，防止 restart/init 叠加 */
  removePopstateListener() {
    if (!this.popstateHandler) return;
    const listeners = pageMonitorState.eventListeners;
    for (let i = listeners.length - 1; i >= 0; i--) {
      const listener = listeners[i];
      if (listener.type === 'popstate' && listener.handler === this.popstateHandler) {
        listener.target.removeEventListener(listener.type, listener.handler);
        listeners.splice(i, 1);
      }
    }
    this.popstateHandler = null;
  },

  init(pathChangeCallback) {
    this.onPathChange = pathChangeCallback;
    this.lastPath = window.location.pathname + window.location.search;
    this.setupPathListener();
  },

  setupPathListener() {
    this.removePopstateListener();
    const popstateHandler = debounce(() => {
      const currentPath = window.location.pathname + window.location.search;
      if (currentPath !== this.lastPath) {
        this.handlePathChange();
      }
    }, CONFIG.routeChangeDelay || 500);

    // 只经 pageMonitorState 注册一次，保证 stop/cleanup 可完整注销
    pageMonitorState.addEventListener({
      target: window,
      type: 'popstate',
      handler: popstateHandler,
    });
    this.popstateHandler = popstateHandler;

    this.restoreHistoryMethods();
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;
    this.originalPushState = originalPushState;
    this.originalReplaceState = originalReplaceState;

    history.pushState = function (...args) {
      originalPushState.apply(this, args);
      pathListener.handlePathChange();
    };

    history.replaceState = function (...args) {
      originalReplaceState.apply(this, args);
      pathListener.handlePathChange();
    };
  },

  stop() {
    this.removePopstateListener();
    this.restoreHistoryMethods();
  },

  handlePathChange() {
    try {
      const currentPath = window.location.pathname + window.location.search;
      if (currentPath === this.lastPath) return;
      this.lastPath = currentPath;

      if (CONFIG.debugMode) {
        console.log(`[GitHub 中文翻译] 页面路径变化: ${currentPath}`);
      }

      if (this.onPathChange) {
        setTimeout(() => {
          this.onPathChange();
        }, CONFIG.routeChangeDelay || 500);
      }
    } catch (error) {
      console.error('[GitHub 中文翻译] 路径变化处理失败:', error);
    }
  },
};

/**
 * DOM 变更队列
 * @file src/userscript/page-monitor/mutationQueue.js
 * @description 所有 MutationRecord 都进队列，不做权重打分、不按页面模式白名单丢弃。
 *   旧版用阈值判断「这次变更值不值得翻」，React 只回写一个文本节点时经常被整批丢掉，
 *   译文就停在英文。队列用 Set 去重，同一节点一轮只处理一次。
 */

/** 待对账的元素（自身文本/属性/整句组） */
const elements = new Set();
/** 待对账的文本节点（正文或非候选宿主） */
const texts = new Set();
/** 待展开对账的新增子树根 */
const subtrees = new Set();
/** 动态跳过/可见性信号触发的目标子树根（限流，避免 class/id 高频变更噪声） */
const skipSubtrees = new Set();

/** 触发目标子树限流入队的属性 */
const SKIP_SIGNAL_ATTRIBUTES = new Set([
  'data-no-translate',
  'translate',
  'itemprop',
  'class',
  'id',
  'hidden',
  'open',
  'data-overflowing',
]);
/** 单批跳过信号子树上限 */
const MAX_SKIP_SUBTREES = 30;

/** 判断节点是否仍挂在文档上 */
function connected(node) {
  return Boolean(node && node.isConnected !== false);
}

/**
 * 把一批 MutationRecord 放入队列
 * @param {MutationRecord[]} records - 观察器回调记录
 * @returns {void}
 */
function enqueueMutations(records) {
  for (const record of records) {
    const target = record.target;
    if (!connected(target)) continue;

    if (record.type === 'characterData') {
      texts.add(target);
      if (target.parentElement) elements.add(target.parentElement);
      continue;
    }

    if (record.type === 'childList') {
      if (target.nodeType === 1) elements.add(target);
      record.addedNodes.forEach((node) => {
        if (node.nodeType === 1) subtrees.add(node);
        else if (node.nodeType === 3) texts.add(node);
      });
      continue;
    }

    if (record.type === 'attributes' && target.nodeType === 1) {
      // 跳过标记、可见性与溢出状态变化时没有子节点变更，按目标子树限流入队：
      // 由 translation-core 先还原已译文，再按当前 DOM 判定跳过或补翻
      if (SKIP_SIGNAL_ATTRIBUTES.has(record.attributeName)) {
        if (skipSubtrees.size < MAX_SKIP_SUBTREES) skipSubtrees.add(target);
      } else elements.add(target);
    }
  }
}

/**
 * 取出一批待处理节点
 * @param {number} [limit=150] - 每类节点单批上限
 * @returns {{elements: Element[], texts: Text[], subtrees: Element[], restore: Element[]}} 变更集
 */
function takeMutations(limit = 150) {
  const take = (set) => {
    const out = Array.from(set).slice(0, limit);
    out.forEach((node) => set.delete(node));
    return out;
  };
  const regularSubtrees = take(subtrees);
  const restore = take(skipSubtrees);
  const mergedSubtrees = [
    ...regularSubtrees,
    ...restore.filter((node) => !regularSubtrees.includes(node)),
  ];
  return { elements: take(elements), texts: take(texts), subtrees: mergedSubtrees, restore };
}

/** 队列中待处理节点总数 */
function pendingCount() {
  return elements.size + texts.size + subtrees.size + skipSubtrees.size;
}

/** 清空队列（停止监控时调用） */
function clearQueue() {
  elements.clear();
  texts.clear();
  subtrees.clear();
  skipSubtrees.clear();
}

/**
 * DOM 观察器
 * @file src/userscript/page-monitor/domObserver.js
 * @description 单观察器覆盖整棵文档：childList / characterData / attributes 全量捕获，
 *   队列化后按时间片对账。旧版只在 main 与少数关键区域内观察，并把低权重变更丢掉，
 *   React 回写正文、导航或弹层时没有任何后续补翻机会。
 */

/** 观察配置：整棵文档、文本内容与可翻译属性 */
const OBSERVER_OPTIONS = {
  childList: true,
  subtree: true,
  characterData: true,
  characterDataOldValue: true,
  attributes: true,
  // open / hidden：details 弹层展开或 hidden="until-found" 容器显露时触发子树补翻
  // lang：相对时间组件被回写后恢复中文 locale；data-content：导航占位宽度属性回写后补翻
  // data-overflowing：ActionBar 过滤按钮溢出/展开切换（CSS 控制的可见性翻转，无子节点变更）
  // data-no-translate / translate / itemprop / class / id：动态跳过信号，变化时还原或补翻子树
  attributeFilter: [
    'placeholder',
    'title',
    'aria-label',
    'open',
    'hidden',
    'lang',
    'data-content',
    'data-overflowing',
    'data-no-translate',
    'translate',
    'itemprop',
    'class',
    'id',
  ],
};

/** 单批处理后的让出间隔（毫秒） */
const DRAIN_DELAY_MS = 16;
/** 每批每类节点上限 */
const BATCH_LIMIT = 150;

/** 页面级容器整体更换时改走全量时间片翻译，避免同步遍历整页 */
const PAGE_ROOT_SELECTOR = 'body, .application-main, #js-repo-pjax-container';

const domObserver = {
  observer: null,
  actions: null,
  scheduled: false,

  /**
   * 启动观察
   * @param {{reconcileBatch?: Function, translate?: Function}} actions - 翻译动作
   * @returns {void}
   */
  init(actions) {
    this.actions = actions || {};
    this.start();
  },

  start() {
    if (this.observer || typeof MutationObserver === 'undefined') return;
    const root = document.documentElement;
    if (!root) return;
    this.observer = new MutationObserver((records) => this.handle(records));
    this.observer.observe(root, OBSERVER_OPTIONS);
  },

  /**
   * 观察器回调：入队并调度，不做任何过滤
   * @param {MutationRecord[]} records - 变更记录
   */
  handle(records) {
    if (!records || records.length === 0) return;
    enqueueMutations(records);
    this.schedule();
  },

  schedule() {
    if (this.scheduled) return;
    this.scheduled = true;
    setTimeout(() => this.drain(), DRAIN_DELAY_MS);
  },

  /** 取一批变更交给引擎；剩余节点继续下一片 */
  drain() {
    this.scheduled = false;
    if (!this.actions?.reconcileBatch) {
      // 动作未注入时没有消费者，清空队列避免无界堆积
      clearQueue();
      return;
    }

    const batch = takeMutations(BATCH_LIMIT);
    const pageRoots = batch.subtrees.filter((node) => {
      try {
        return node.matches(PAGE_ROOT_SELECTOR);
      } catch (_error) {
        return false;
      }
    });

    if (pageRoots.length > 0) {
      // 整页容器被替换：走全量翻译（内部时间片），其余变更下一轮继续
      this.actions.translate?.();
      batch.subtrees = batch.subtrees.filter((node) => !pageRoots.includes(node));
    }

    try {
      this.actions.reconcileBatch(batch);
    } catch (error) {
      ErrorHandler.handleError('DOM 变更对账', error, ErrorHandler.ERROR_TYPES.DOM_OPERATION);
    }

    if (pendingCount() > 0) this.schedule();
  },

  stop() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.scheduled = false;
    clearQueue();
  },
};

/**
 * 页面监控主模块
 * @file src/userscript/page-monitor/index.js
 * @description v2：单观察器 + 队列 + 路由全量对账。页面监控只负责「何时翻」，
 *   翻什么、翻没翻由翻译引擎的注册表决定。
 */

/** restart() 延迟初始化窗口（毫秒） */
const RESTART_DELAY_MS = 100;

const pageMonitor = {
  actions: {},
  /** 生命周期代次号：stop/cleanup 递增，作废旧 restart 定时器 */
  generation: 0,
  restartTimer: null,

  init() {
    try {
      this.setupPageUnloadHandler();

      pathListener.init(() => {
        this.translateWithThrottle();
      });

      domObserver.init(this.buildObserverActions());

      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 页面监控初始化完成（全量观察）');
      }
    } catch (error) {
      ErrorHandler.handleError('页面监控初始化', error, ErrorHandler.ERROR_TYPES.OTHER);
    }
  },

  /** 观察器只拿到两个动作，不直连翻译核心 */
  buildObserverActions() {
    return {
      reconcileBatch: (batch) => this.actions.reconcileBatch?.(batch),
      translate: () => this.actions.translate?.(),
    };
  },

  setupPageUnloadHandler() {
    const unloadHandler = () => {
      markPageUnloading();
      this.cleanup();
    };

    registerPageUnloadHandler(unloadHandler, (type, handler) => {
      pageMonitorState.addEventListener({ target: window, type, handler });
    });
  },

  /** 路由变化：整页重新对账（内部按时间片推进） */
  translateWithThrottle() {
    return this.actions.translate?.();
  },

  /**
   * 注入翻译动作（由装配根调用）
   * @param {{ translate: Function, translateCriticalElementsOnly?: Function, reconcileBatch?: Function }} actions - 动作集合
   */
  setTranslateActions(actions) {
    this.actions = actions || {};
    if (domObserver.observer) domObserver.actions = this.buildObserverActions();
  },

  /** 取消尚未执行的 restart 延迟初始化，并使旧代次失效 */
  cancelPendingRestart() {
    this.generation++;
    if (this.restartTimer !== null) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
  },

  stop() {
    this.cancelPendingRestart();
    try {
      domObserver.stop();
      pathListener.stop();
      // 统一注销 state 注册表里的事件监听，避免 restart() 时重复追加 unload 等监听
      pageMonitorState.cleanupEventListeners();
      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 页面监控已停止');
      }
    } catch (error) {
      ErrorHandler.handleError('停止页面监控', error, ErrorHandler.ERROR_TYPES.OTHER);
    }
  },

  cleanup() {
    this.cancelPendingRestart();
    try {
      this.stop();
      pageMonitorState.cleanupEventListeners();
    } catch (error) {
      ErrorHandler.handleError('清理页面监控资源', error, ErrorHandler.ERROR_TYPES.OTHER);
    }
  },

  restart() {
    this.stop();
    const generation = this.generation;
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      // 清理发生在延迟窗口内时放弃初始化，避免监听与观察器复活
      if (generation !== this.generation) return;
      this.init();
    }, RESTART_DELAY_MS);
  },
};

/**
 * 脚本生命周期管理器
 * @file src/userscript/main/lifecycle.js
 * @version 1.13.35
 * @date 2026-11-06
 * @author Sut
 * @description 管理 init / start / cleanup 生命周期编排：翻译核心、页面监控与 UI 的启停
 */

/** 缓存事件回调引用：removeEventListener 必须使用与 addEventListener 相同的函数对象 */
let unloadHandler = null;
let visibilityChangeHandler = null;

const lifecycleManager = {
  cleanup() {
    try {
      if (pageMonitor && typeof pageMonitor.stop === 'function') {
        pageMonitor.stop();
      }

      if (translationCore && typeof translationCore.clearCache === 'function') {
        translationCore.clearCache();
      }

      if (configUI && typeof configUI.cleanup === 'function') {
        configUI.cleanup();
      }

      if (typeof window !== 'undefined' && unloadHandler) {
        window.removeEventListener('beforeunload', unloadHandler);
        window.removeEventListener('unload', unloadHandler);
        unloadHandler = null;
      }

      if (typeof document !== 'undefined' && visibilityChangeHandler) {
        document.removeEventListener('visibilitychange', visibilityChangeHandler);
        visibilityChangeHandler = null;
      }

      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 资源清理完成');
      }
    } catch (error) {
      ErrorHandler.handleError('资源清理', error, ErrorHandler.ERROR_TYPES.OTHER);
    }
  },

  init() {
    try {
      if (CONFIG.updateCheck.enabled) {
        versionChecker.checkForUpdates().catch((error) => {
          ErrorHandler.handleError('版本更新检查', error, ErrorHandler.ERROR_TYPES.NETWORK);
        });
      }

      if (typeof translationCore !== 'undefined' && typeof translationCore.init === 'function') {
        translationCore.init();
      }

      // 装配根注入：页面监控只感知「翻译动作」，不直连翻译核心门面
      if (
        typeof pageMonitor !== 'undefined' &&
        typeof pageMonitor.setTranslateActions === 'function'
      ) {
        pageMonitor.setTranslateActions({
          translate: (elements) => translationCore.translate(elements),
          translateCriticalElementsOnly: () => translationCore.translateCriticalElementsOnly(),
          reconcileBatch: (batch) => translationCore.reconcileBatch(batch),
        });
      }

      // 先挂观察器再首轮翻译：初始翻译按时间片推进，期间 React 的改动不能被漏掉
      if (typeof pageMonitor !== 'undefined' && typeof pageMonitor.init === 'function') {
        pageMonitor.init();
      }

      if (
        typeof translationCore !== 'undefined' &&
        typeof translationCore.translate === 'function'
      ) {
        translationCore.translate().catch((error) => {
          console.error('[GitHub 中文翻译] 初始翻译失败:', error);
        });
      }

      // 装配根注入：UI 不直连核心门面，核心也不感知 UI
      configUI.setTranslateAction(() => translationCore.translate());
      configUI.setLanguageAction((mode) => translationCore.applyLanguageMode(mode));
      setPerformanceSource(translationCore);

      if (typeof configUI !== 'undefined' && typeof configUI.init === 'function') {
        configUI.init();
      }

      if (typeof window !== 'undefined') {
        // 重复 init 时先注销旧监听，避免叠加多个回调
        if (unloadHandler) {
          window.removeEventListener('beforeunload', unloadHandler);
          window.removeEventListener('unload', unloadHandler);
        }
        unloadHandler = () => this.cleanup();
        window.addEventListener('beforeunload', unloadHandler);
        window.addEventListener('unload', unloadHandler);
      }

      if (typeof document !== 'undefined') {
        if (visibilityChangeHandler) {
          document.removeEventListener('visibilitychange', visibilityChangeHandler);
        }
        visibilityChangeHandler = () => {
          if (document.visibilityState === 'hidden') {
            if (translationCore && typeof translationCore.cleanCache === 'function') {
              translationCore.cleanCache();
            }
          }
        };
        document.addEventListener('visibilitychange', visibilityChangeHandler);
      }
    } catch (error) {
      console.error('[GitHub 中文翻译] 脚本初始化失败:', error);
    }
  },

  startScript() {
    if (typeof document === 'undefined') return;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', async () => {
        try {
          await this.init();
        } catch (error) {
          console.error('[GitHub 中文翻译] DOMContentLoaded 回调中初始化失败:', error);
        }
      });
    } else {
      try {
        this.init();
      } catch (error) {
        console.error('[GitHub 中文翻译] 直接初始化失败:', error);
      }
    }
  },
};

/**
 * GitHub 中文翻译主入口文件
 * @file src/userscript/main/index.js
 * @version 1.13.22
 * @date 2026-11-04
 * @author Sut
 * @description 用户脚本入口：装配配置 / 翻译核心 / 配置面板，并委托生命周期管理器启动
 */

// 初始化函数
const init = () => lifecycleManager.init();
const cleanup = () => lifecycleManager.cleanup();
const startScript = () => lifecycleManager.startScript();

// 导出函数

// 对外暴露运行实例（错误处理器的词典恢复与脚本菜单依赖此命名空间）
if (typeof window !== 'undefined') {
  window.GitHub_i18n = { translationCore, configUI };

  if (CONFIG.debugMode) {
    window.translationCore = translationCore;
    window.configUI = configUI;
  }
}

// 启动脚本
startScript();})();
