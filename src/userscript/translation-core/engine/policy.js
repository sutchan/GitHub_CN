/**
 * 翻译作用域判定
 * @file src/userscript/translation-core/engine/policy.js
 * @description 只回答一个问题：这个文本节点/属性该不该翻。判定完全无状态，
 *   不再缓存「候选元素」快照——快照过期正是增量阶段整片漏翻的来源。
 */
import { selectorsConfig, GLOBAL_NAVIGATION_SELECTORS } from '../../config/selectors.js';
import { CONFIG } from '../../config/index.js';
import {
  hasSkipClass,
  hasSkipId,
  isHiddenElement,
  isNumericOrSpecialOnly,
  isSkipTag,
  isUserLabelElement,
  isVisuallyHiddenText,
} from '../selectorUtils/index.js';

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
export const TRANSLATABLE_ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'data-content'];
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
export function isInsideNavigation(element) {
  return Boolean(closest(element, NAV_SELECTOR));
}

/**
 * 是否位于 README / Issue 正文容器内
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否在正文内
 */
export function isInsideContent(element) {
  return Boolean(closest(element, CONTENT_SELECTOR));
}

/**
 * 元素自身是否带跳过标记（标签、class、id、自定义 label、显式 no-translate）
 * @param {Element} element - 目标元素
 * @returns {boolean} 是否跳过
 */
export function isSkippedElement(element) {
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
export function isUiHost(element) {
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
export function canTranslateUiText(node) {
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
export function canTranslateContentText(node) {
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
export function canTranslateAttribute(element, name, value) {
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
