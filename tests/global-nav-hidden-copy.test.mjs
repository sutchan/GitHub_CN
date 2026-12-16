/**
 * 全局导航隐藏副本回归测试
 * @file tests/global-nav-hidden-copy.test.mjs
 * @description GitHub 会同时渲染桌面端 / 移动端两份导航，其中一份在断点外是隐藏的。
 *   只在可见副本上翻译，用户切到窄屏（隐藏副本转为可见）时导航会整条停在英文，
 *   因此隐藏判定要对全局导航容器开例外：容器内的文案照常进入候选并翻译。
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
  // 桌面宽度下 GitHub 用 display:none 藏起移动端那一份；祖先的 display:none 同样算隐藏
  let node = this;
  while (node && node.nodeType === Node.ELEMENT_NODE) {
    if (dom.window.getComputedStyle(node).display === 'none') return false;
    node = node.parentElement;
  }
  return true;
};

const { dictionaryManager } =
  await import('../src/userscript/translation-core/dictionaryManager.js');
const { elementSelector } = await import('../src/userscript/translation-core/elementSelector.js');
const { elementTranslator } =
  await import('../src/userscript/translation-core/elementTranslator/index.js');
const virtualDomManager = (await import('../src/userscript/core/virtualDom/index.js')).default;

dictionaryManager.init();

after(() => {
  virtualDomManager.stopAutoCleanup();
  virtualDomManager.clear();
  dom.window.close();
});

test('隐藏的导航副本仍进入候选并翻译，隐藏的正文元素照旧跳过', () => {
  document.body.innerHTML = `
    <nav class="UnderlineNav-body" aria-label="User profile" style="display:none">
      <a href="?tab=repositories"><span>Repositories</span></a>
    </nav>
    <main><div id="hidden-body" style="display:none"><span>Repositories</span></div></main>
  `;

  const navSpan = document.querySelector('nav[aria-label="User profile"] span');
  const bodySpan = document.querySelector('#hidden-body span');

  assert.ok(
    elementSelector.getElementsToTranslate(document.querySelector('nav')).includes(navSpan),
    '隐藏导航副本里的文本应进入候选（窄屏切换后才能是中文）',
  );
  assert.equal(
    elementSelector.getElementsToTranslate(document.getElementById('hidden-body')).length,
    0,
    '普通区域里的隐藏元素仍应跳过',
  );

  assert.equal(elementTranslator.translateElement(navSpan), true);
  assert.equal(navSpan.textContent, '仓库');
  assert.equal(bodySpan.textContent, 'Repositories', '普通隐藏区域不应被翻译');
});
