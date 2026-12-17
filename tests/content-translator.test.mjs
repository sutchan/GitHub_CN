/**
 * 页面内容翻译回归测试
 * @file tests/content-translator.test.mjs
 * @description 正文（README / 文件页）词条替换、代码块与链接地址保护、
 *   开关生效、以及 React 回写后恢复。v2 统一走引擎对账，正文与界面共用注册表。
 */
/* global document */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;

dom.window.HTMLElement.prototype.checkVisibility = function checkVisibility() {
  return !this.hasAttribute('hidden');
};

const { CONFIG } = await import('../src/userscript/config/index.js');
const { dictionaryManager } =
  await import('../src/userscript/translation-core/dictionaryManager.js');
const { reconcileSubtree } = await import('../src/userscript/translation-core/engine/index.js');

dictionaryManager.init();
after(() => dom.window.close());

/**
 * 构造正文容器
 * @param {string} inner - 内部 HTML
 * @returns {HTMLElement} `.markdown-body` 容器
 */
function buildReadme(inner) {
  const readme = document.createElement('div');
  readme.className = 'markdown-body';
  readme.innerHTML = inner;
  document.body.appendChild(readme);
  return readme;
}

test('正文里的词典词条被替换，代码块与链接地址保持原文', () => {
  const readme = buildReadme(
    [
      '<h2>Pull requests</h2>',
      '<p>Settings</p>',
      '<pre><code>Settings</code></pre>',
      '<p><a href="https://example.com/Settings">https://example.com/Settings</a></p>',
    ].join(''),
  );

  reconcileSubtree(readme);

  assert.equal(readme.querySelector('h2').textContent, '拉取请求');
  assert.equal(readme.querySelectorAll('p')[0].textContent, '设置');
  assert.equal(readme.querySelector('code').textContent, 'Settings');
  assert.equal(readme.querySelector('a').textContent, 'https://example.com/Settings');
});

test('关闭 contentTranslation 开关时正文保持原文', () => {
  const original = CONFIG.performance.enableContentTranslation;
  CONFIG.performance.enableContentTranslation = false;

  const readme = buildReadme('<p>Issues</p>');
  reconcileSubtree(readme);

  assert.equal(readme.querySelector('p').textContent, 'Issues');
  CONFIG.performance.enableContentTranslation = original;
});

test('同一文本节点不会在二次遍历中被重复改写', () => {
  const readme = buildReadme('<p>New repository</p>');
  reconcileSubtree(readme);
  const first = readme.querySelector('p').textContent;
  reconcileSubtree(readme);

  assert.equal(readme.querySelector('p').textContent, first);
  assert.equal(first, '新建仓库');
});

test('节点被组件复用回写英文后，正文对账可恢复中文', () => {
  const readme = buildReadme('<p>Settings</p>');
  const textNode = readme.querySelector('p').firstChild;

  reconcileSubtree(readme);
  assert.equal(textNode.nodeValue, '设置');

  // 模拟 React/turbo 复用同一文本节点、把译文回写为英文原文
  textNode.nodeValue = 'Settings';
  reconcileSubtree(readme);

  assert.equal(textNode.nodeValue, '设置');
});
