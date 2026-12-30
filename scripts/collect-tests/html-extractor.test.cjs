/**
 * 轻量 HTML 文本提取单测
 * @file scripts/collect-tests/html-extractor.test.cjs
 * @description 覆盖 fetch 回退提取路径的实体解码、噪声子树跳过与长度过滤。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  decodeHtmlEntities,
  extractTextFromHtml,
} = require('../../src/lib/collect/html-text-extractor.js');

test('decodeHtmlEntities 解码命名与数字实体并保留非法实体', () => {
  assert.equal(decodeHtmlEntities('&amp;&lt;&gt;&quot;&apos;&nbsp;'), '&<>"\' ');
  assert.equal(decodeHtmlEntities('&#65;&#x42;'), 'AB');
  assert.equal(decodeHtmlEntities('&unknown;'), '&unknown;');
  assert.equal(decodeHtmlEntities('&#0;'), '&#0;');
});

test('extractTextFromHtml 跳过脚本、隐藏与内容噪声子树', () => {
  const html = [
    '<html><head><title>ignored</title><style>.a{}</style></head>',
    '<body>',
    '<button aria-hidden="true">Hidden</button>',
    '<div hidden>Also hidden</div>',
    '<script>var secret = 1;</script>',
    '<div class="markdown-body">Body paragraph</div>',
    '<pre>code block</pre>',
    '<button>Sign in</button>',
    '<a href="/issues">View &amp; sort</a>',
    '</body></html>',
  ].join('');
  assert.deepEqual(extractTextFromHtml(html), ['Sign in', 'View & sort']);
});

test('extractTextFromHtml 遵守 minLength / maxLength 并兼容空输入', () => {
  const html = '<div>A</div><div>Short</div><div>' + 'x'.repeat(40) + '</div>';
  assert.deepEqual(extractTextFromHtml(html, { minLength: 2, maxLength: 10 }), ['Short']);
  assert.deepEqual(extractTextFromHtml(''), []);
  assert.deepEqual(extractTextFromHtml(null), []);
});
