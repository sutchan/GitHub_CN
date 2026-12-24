/**
 * 全局导航隐藏副本回归测试
 * @file tests/global-nav-hidden-copy.test.mjs
 * @description GitHub 会同时渲染桌面端 / 移动端两份导航，其中一份在断点外是隐藏的。
 *   只在可见副本上翻译，用户切到窄屏时会看到整条英文导航，因此隐藏判定对导航容器
 *   开例外；普通隐藏区域仍不翻译。
 */
/* global document, Node */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'https://github.com/sutchan',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.location = dom.window.location;
dom.window.HTMLElement.prototype.checkVisibility = function checkVisibility() {
  let node = this;
  while (node && node.nodeType === Node.ELEMENT_NODE) {
    if (dom.window.getComputedStyle(node).display === 'none') return false;
    node = node.parentElement;
  }
  return true;
};

const { dictionaryManager } =
  await import('../src/userscript/translation-core/dictionaryManager.js');
const { reconcileSubtree } = await import('../src/userscript/translation-core/engine/index.js');

dictionaryManager.init();
after(() => dom.window.close());

test('隐藏的导航副本仍翻译，隐藏的正文元素照旧跳过', () => {
  document.body.innerHTML = `
    <nav class="UnderlineNav-body" aria-label="User profile" style="display:none">
      <a href="?tab=repositories"><span>Repositories</span></a>
    </nav>
    <main><div id="hidden-body" style="display:none"><span>Repositories</span></div></main>
  `;

  const nav = document.querySelector('nav.UnderlineNav-body');
  const navSpan = nav.querySelector('span');
  const bodySpan = document.querySelector('#hidden-body span');

  reconcileSubtree(document.body);

  assert.equal(navSpan.textContent, '仓库', '隐藏导航副本应翻译（窄屏切换后才是中文）');
  assert.equal(nav.getAttribute('aria-label'), '用户资料');
  assert.equal(bodySpan.textContent, 'Repositories', '普通隐藏区域不应被翻译');
});

test('隐藏导航被 React 回写后仍能恢复', () => {
  const nav = document.querySelector('nav.UnderlineNav-body');
  const navSpan = nav.querySelector('span');
  navSpan.firstChild.nodeValue = 'Repositories';
  reconcileSubtree(nav);

  assert.equal(navSpan.textContent, '仓库');
});
