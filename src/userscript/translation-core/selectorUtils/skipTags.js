/**
 * 跳过翻译的标签与 class 模式
 * @file src/userscript/translation-core/selectorUtils/skipTags.js
 */

/** 这些标签的内容不参与翻译 */
export const SKIP_TAGS = [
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
export const SKIP_CLASS_PATTERNS = [
  // 技术类前缀（如 language-js、highlight-source、syntax-、progress-）
  /(?:^|[\s_-])(?:language|highlight|syntax|progress|markdown-code)-/i,
  // 独立技术类名：代码块、图标、实体/哈希、计数器与显式禁用标记
  /(?:^|[\s_-])(?:blob-code|code-line|diff-line|code-block|monaco-editor|no-translate|octicon|emoji|avatar|timestamp|numeral|filename|shortsha|hex-color|clipboard|sortable|topic-tag|user-name|repo-name|counter)(?:[\s_-]|$)/i,
  /(?:^|[\s_-])(?:highlight|token|sha|hash)(?:[\s_-]|$)/i,
  // 仅跳过独立的 size 语义类（如 file-info-size）；避免误伤 Primer 的 --size-small 等按钮变体类
  /(?:^|[\s_-])size(?:\s|$)/,
];
