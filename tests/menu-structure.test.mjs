/**
 * GitHub 菜单链接结构回归测试
 * @file tests/menu-structure.test.mjs
 * @description 覆盖汉堡菜单 / 头像下拉 / 仓库 tab 的真实 DOM 结构：
 *   `<a><span><svg/></span><span>Issues</span></a>` —— 图标节点不得被改写或摘除，
 *   文本节点命中词典；React 复用节点回写英文后能恢复。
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

const { dictionaryManager } =
  await import('../src/userscript/translation-core/dictionaryManager.js');
const { reconcileElement, reconcileSubtree } =
  await import('../src/userscript/translation-core/engine/index.js');

dictionaryManager.init();
after(() => dom.window.close());

/** 构造菜单链接：图标 span + 文本 span */
function buildMenuLink(label) {
  const link = document.createElement('a');
  link.className = 'prc-components-UnderlineItem-7fP-n';
  const iconSpan = document.createElement('span');
  iconSpan.appendChild(document.createElement('svg'));
  const textSpan = document.createElement('span');
  textSpan.textContent = label;
  link.appendChild(iconSpan);
  link.appendChild(textSpan);
  document.body.appendChild(link);
  return { link, iconSpan, textSpan };
}

test('GitHub 菜单链接：图标 span 不被改写，文本 span 命中词典', () => {
  const { link, iconSpan, textSpan } = buildMenuLink('Issues');

  reconcileSubtree(link);

  assert.equal(textSpan.textContent, '问题');
  assert.equal(iconSpan.firstChild.tagName.toLowerCase(), 'svg', '图标节点不得被摘除或替换');
  assert.equal(link.childElementCount, 2);
});

test('下拉菜单词条照常命中：Profile / Pull requests', () => {
  const dropdown = document.createElement('div');
  dropdown.className = 'dropdown-menu';
  dropdown.innerHTML = '<a><span>Profile</span></a><a><span>Pull requests</span></a>';
  document.body.appendChild(dropdown);

  reconcileSubtree(dropdown);

  const labels = Array.from(dropdown.querySelectorAll('span')).map((el) => el.textContent);
  assert.deepEqual(labels, ['个人资料', '拉取请求']);
});

test('React 复用节点回写英文后，对账能恢复中文（菜单闪退回归）', () => {
  const { textSpan } = buildMenuLink('Issues');

  reconcileSubtree(textSpan.parentElement);
  assert.equal(textSpan.textContent, '问题');

  // 模拟 React/turbo 复用同一 DOM 节点、把文本回写为英文原文
  textSpan.firstChild.nodeValue = 'Issues';
  assert.equal(reconcileElement(textSpan), true);
  assert.equal(textSpan.textContent, '问题');
  assert.equal(reconcileElement(textSpan), false, '恢复后不得反复写入');
});

test('整条菜单被替换为新节点时，新增子树对账仍能翻译', () => {
  document.body.innerHTML = '';
  const { link } = buildMenuLink('Issues');
  const replacement = document.createElement('a');
  replacement.className = 'prc-components-UnderlineItem-7fP-n';
  replacement.innerHTML = '<span><svg></svg></span><span>Pull requests</span>';
  link.replaceWith(replacement);

  reconcileSubtree(replacement);
  assert.equal(replacement.lastElementChild.textContent, '拉取请求');
});
