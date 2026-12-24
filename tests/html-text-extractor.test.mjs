/**
 * 轻量 HTML 可见文本提取测试
 * @file tests/html-text-extractor.test.mjs
 * @version 1.18.0
 * @description 校验零依赖提取器：跳过 script/style、内容噪声容器与 hidden / aria-hidden，
 *   解码 HTML 实体，并在标签畸形 / 未闭合时安全返回。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeHtmlEntities, extractTextFromHtml } from '../src/lib/collect/html-text-extractor.js';

test('extractTextFromHtml 提取可见文案并跳过脚本、噪声容器与隐藏子树', () => {
  const html = `
    <html><head><title>标题不应出现</title><style>.a{color:red}</style></head>
    <body>
      <div id="react-app">
        <button>Sign in</button>
        <div class="markdown-body"><p>README Body</p></div>
        <div aria-hidden="true">Hidden Label</div>
        <div hidden>Hidden Block</div>
        <pre><code>const secret = 1;</code></pre>
        <script>var token = "secret";</script>
        <p>Token &amp; Policy&nbsp;Co</p>
      </div>
    </body></html>`;
  const texts = extractTextFromHtml(html);
  assert.ok(texts.includes('Sign in'));
  assert.ok(texts.includes('Token & Policy Co'));
  for (const forbidden of [
    '标题不应出现',
    'README Body',
    'Hidden Label',
    'Hidden Block',
    'secret',
  ]) {
    assert.equal(
      texts.some((text) => text.includes(forbidden)),
      false,
      `不应提取：${forbidden}`,
    );
  }
});

test('extractTextFromHtml 处理自闭合标签、嵌套同名标签与非法闭合', () => {
  const html = `
    <div>
      <img src="a.png" alt="ignored" />
      <div>Outer <span>Inner</span></div>
      <br/>
      <p>Before &#39;quoted&#x21;&#39;</p>
      <div class="js-comment-body"><div>nested noise</div><p>still noise</p></div>
      </span>
      <p>After</p>
    </div>`;
  const texts = extractTextFromHtml(html);
  assert.ok(texts.includes('Outer'));
  assert.ok(texts.includes('Inner'));
  assert.ok(texts.includes("Before 'quoted!'"));
  assert.ok(texts.includes('After'));
  assert.equal(
    texts.some((text) => text.includes('nested noise') || text.includes('still noise')),
    false,
  );
});

test('extractTextFromHtml 依据长度区间过滤并安全处理空输入', () => {
  assert.deepEqual(extractTextFromHtml(''), []);
  assert.deepEqual(extractTextFromHtml(null), []);
  const texts = extractTextFromHtml('<p>x</p><p>Two words</p><p>' + 'a'.repeat(20) + '</p>', {
    minLength: 3,
    maxLength: 10,
  });
  assert.ok(texts.includes('Two words'));
  assert.equal(texts.includes('x'), false);
  assert.equal(
    texts.some((text) => text.length > 10),
    false,
  );
});

test('decodeHtmlEntities 解码命名与数字实体并保留未知实体', () => {
  assert.equal(
    decodeHtmlEntities('A &amp; B &lt;tag&gt; &quot;q&quot; &apos;s&apos;'),
    `A & B <tag> "q" 's'`,
  );
  assert.equal(decodeHtmlEntities('&#39;&#x41;'), `'A`);
  assert.equal(decodeHtmlEntities('&unknown; &#x110000;'), '&unknown; &#x110000;');
});
