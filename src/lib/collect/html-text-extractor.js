/**
 * 轻量 HTML 可见文本提取（零依赖，服务端 fetch 回退路径使用）
 * @file src/lib/collect/html-text-extractor.js
 * @version 1.18.0
 * @date 2026-12-24
 * @description 在不引入 jsdom / 浏览器的情况下从 HTML 提取可见 UI 文案：
 *   跳过 script/style 等非文本标签、内容噪声容器（markdown-body 等）、hidden / aria-hidden 子树，
 *   解码常见 HTML 实体。降噪口径与 extract-shared.js / extract-html-text.js 保持一致。
 */

/** 跳过文本提取的标签（与 extract-shared.js 的 SKIP_TAGS 对齐） */
const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEMPLATE',
  'SVG',
  'HEAD',
  'LINK',
  'META',
  'TITLE',
  'CODE',
  'PRE',
  'TEXTAREA',
  'INPUT',
]);

/** HTML 空元素（无闭合标签，不进入嵌套栈） */
const VOID_TAGS = new Set([
  'AREA',
  'BASE',
  'BR',
  'COL',
  'EMBED',
  'HR',
  'IMG',
  'INPUT',
  'LINK',
  'META',
  'PARAM',
  'SOURCE',
  'TRACK',
  'WBR',
]);

/** GitHub 内容型容器类名（噪声，与 extract-shared.js 一致） */
const NOISE_CLASSES = new Set([
  'markdown-body',
  'highlight',
  'blob-code',
  'CodeMirror',
  'js-comment-body',
  'timeline-comment',
  'diff-view',
  'comment-body',
]);

/** 常见命名实体表 */
const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
/** Unicode 最大合法码点 */
const MAX_UNICODE_CODE_POINT = 0x10ffff;

/** 词法单元：注释 / CDATA / 声明 / 闭合标签 / 起始标签 / 文本 */
const TOKEN_RE =
  /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<![^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;

/**
 * 解码 HTML 实体（命名实体 + 十进制 / 十六进制数字实体）
 * @param {string} input - 原始文本
 * @returns {string} 解码后的文本
 */
export function decodeHtmlEntities(input) {
  return String(input).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body) => {
    if (body[0] === '#') {
      const hex = body[1] === 'x' || body[1] === 'X';
      const codePoint = Number.parseInt(hex ? body.slice(2) : body.slice(1), hex ? 16 : 10);
      if (!Number.isFinite(codePoint) || codePoint <= 0 || codePoint > MAX_UNICODE_CODE_POINT) {
        return match;
      }
      try {
        return String.fromCodePoint(codePoint);
      } catch {
        return match;
      }
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

/**
 * 读取标签属性值
 * @param {string} attrs - 标签属性串
 * @param {string} name - 属性名
 * @returns {string} 属性值（不存在时为空串）
 */
function attrValue(attrs, name) {
  const re = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i');
  const match = re.exec(attrs);
  return match ? (match[1] ?? match[2] ?? match[3] ?? '') : '';
}

/**
 * 判断起始标签是否应跳过其子树文本
 * @param {string} tag - 大写标签名
 * @param {string} attrs - 标签属性串
 * @returns {boolean}
 */
function isNoiseElement(tag, attrs) {
  if (SKIP_TAGS.has(tag)) return true;
  if (/(?:^|\s)hidden(?:\s|=|$)/i.test(attrs)) return true;
  if (/aria-hidden\s*=\s*["']?true/i.test(attrs)) return true;
  const className = attrValue(attrs, 'class');
  if (!className) return false;
  return className.split(/\s+/).some((token) => NOISE_CLASSES.has(token));
}

/**
 * 从 HTML 字符串提取可见文本块
 * @param {string} html - 页面 HTML
 * @param {{ minLength?: number, maxLength?: number }} [options] - 文本长度区间（含）
 * @returns {string[]} 文本块列表
 */
export function extractTextFromHtml(html, { minLength = 2, maxLength = 300 } = {}) {
  if (!html || typeof html !== 'string') return [];
  const collected = [];
  const stack = [];
  let skipDepth = 0;
  TOKEN_RE.lastIndex = 0;

  let match = TOKEN_RE.exec(html);
  while (match !== null) {
    const closeTag = match[1];
    const openTag = match[2];
    const attrs = match[3] ?? '';
    const text = match[4];

    if (text !== undefined) {
      if (skipDepth === 0) {
        const decoded = decodeHtmlEntities(text).replace(/\s+/g, ' ').trim();
        if (decoded.length >= minLength && decoded.length <= maxLength) collected.push(decoded);
      }
    } else if (openTag) {
      const tag = openTag.toUpperCase();
      const selfClosing = /\/\s*$/.test(attrs);
      if (!VOID_TAGS.has(tag) && !selfClosing) {
        const skip = isNoiseElement(tag, attrs);
        stack.push({ tag, skip });
        if (skip) skipDepth += 1;
      }
    } else if (closeTag) {
      const tag = closeTag.toUpperCase();
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        if (stack[i].tag !== tag) continue;
        for (let j = stack.length - 1; j >= i; j -= 1) {
          if (stack[j].skip) skipDepth = Math.max(0, skipDepth - 1);
        }
        stack.length = i;
        break;
      }
    }

    match = TOKEN_RE.exec(html);
  }
  return collected;
}
