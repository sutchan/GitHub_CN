/**
 * 个人主页仓库列表页回归测试
 * @file tests/repository-tab.test.mjs
 * @version 2.0.1
 * @description 覆盖相对时间 Shadow DOM、SelectMenu 展开补翻、topic 标签跳过与 aria-label 精确翻译。
 */
/* global document */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'https://github.com/sutchan?tab=repositories',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.MutationObserver = dom.window.MutationObserver;
dom.window.HTMLElement.prototype.checkVisibility = function checkVisibility() {
  return !this.closest('[hidden]');
};

const { dictionaryManager } =
  await import('../src/userscript/translation-core/dictionaryManager.js');
const { reconcileElement, reconcileSubtree, reconcileBatch } =
  await import('../src/userscript/translation-core/engine/index.js');
const { domObserver } = await import('../src/userscript/page-monitor/domObserver.js');

dictionaryManager.init();
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

after(() => {
  domObserver.stop();
  dom.window.close();
});

test('仓库列表与个人资料新增词条命中', () => {
  const cases = {
    Follow: '关注',
    'Block or report user': '屏蔽或举报用户',
    Products: '产品',
    Developers: '开发者',
    Businesses: '企业',
    Resources: '资源',
    Next: '下一页',
    'Previous page': '上一页',
    'same time': '同一时间',
    'Close menu': '关闭菜单',
    'Select type': '选择类型',
  };
  for (const [key, expected] of Object.entries(cases)) {
    assert.equal(dictionaryManager.getTranslatedText(key), expected, key);
  }
});

test('topic 标签保持原文，不随词典条目被翻译', () => {
  document.body.innerHTML =
    '<div class="topics-row-container"><a class="topic-tag" href="/topics/privacy">privacy</a></div>';
  reconcileSubtree(document.body);
  assert.equal(document.querySelector('.topic-tag').textContent.trim(), 'privacy');
});

test('relative-time 设置中文 locale，供 Shadow DOM 渲染中文相对时间', () => {
  document.body.innerHTML =
    '<relative-time datetime="2026-12-24T07:30:16Z">Dec 24, 2026</relative-time>';
  const relativeTime = document.querySelector('relative-time');
  assert.equal(reconcileElement(relativeTime), true);
  assert.equal(relativeTime.getAttribute('lang'), 'zh-CN');
  assert.equal(reconcileElement(relativeTime), false);
  // React 回写英文 lang 后仍能恢复
  relativeTime.setAttribute('lang', 'en');
  assert.equal(reconcileElement(relativeTime), true);
  assert.equal(relativeTime.getAttribute('lang'), 'zh-CN');
});

test('输入框 placeholder 与 aria-label 同步翻译，属性只做整串精确匹配', () => {
  document.body.innerHTML = `
    <input id="search" placeholder="Find a repository…" aria-label="Find a repository…" />
    <span id="prev" aria-label="Previous page"></span>
    <span id="mixed" aria-label="Previous page extra"></span>
  `;
  reconcileSubtree(document.body);
  const search = document.getElementById('search');
  assert.equal(search.getAttribute('placeholder'), '查找仓库…');
  assert.equal(search.getAttribute('aria-label'), '查找仓库…');
  assert.equal(document.getElementById('prev').getAttribute('aria-label'), '上一页');
  assert.equal(document.getElementById('mixed').getAttribute('aria-label'), 'Previous page extra');
});

test('details[open] 展开后 SelectMenu 选项自动补翻', async () => {
  domObserver.init({
    reconcileBatch: (batch) => reconcileBatch(batch),
    translate: () => reconcileSubtree(document.body),
  });
  const details = document.createElement('details');
  details.innerHTML = `
    <summary>类型</summary>
    <details-menu class="SelectMenu" role="menu" hidden>
      <span class="SelectMenu-title">Select type</span>
      <label class="SelectMenu-item"><span class="text-normal">Sources</span></label>
    </details-menu>
  `;
  document.body.appendChild(details);
  await wait(120);
  const title = details.querySelector('.SelectMenu-title');
  const item = details.querySelector('.text-normal');
  assert.equal(title.textContent, 'Select type');
  assert.equal(item.textContent, 'Sources');

  details.querySelector('details-menu').removeAttribute('hidden');
  details.setAttribute('open', '');
  await wait(180);
  assert.equal(title.textContent, '选择类型');
  assert.equal(item.textContent, '源仓库');
});
