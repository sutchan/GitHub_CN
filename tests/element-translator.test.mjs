/**
 * 翻译器 DOM 安全与回写恢复回归测试
 * @file tests/element-translator.test.mjs
 * @description 覆盖「只改文本、不搬移 DOM」与 v2 对账语义：
 *   React 复用节点把译文回写成英文后，再次对账必须恢复中文；整句组只回写其中一个
 *   节点时也要能重建整句。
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
const { elementTranslator } =
  await import('../src/userscript/translation-core/elementTranslator/index.js');

dictionaryManager.init();
after(() => dom.window.close());

test('翻译只改文本节点，不摘除、不重排子元素', () => {
  const host = document.createElement('div');
  const span = document.createElement('span');
  const textNode = document.createTextNode('Sign in');
  const badge = document.createElement('b');
  badge.textContent = 'now';
  span.appendChild(textNode);
  span.appendChild(badge);
  host.appendChild(span);
  document.body.appendChild(host);

  assert.equal(elementTranslator.translateElement(span), true);
  assert.equal(span.childNodes.length, 2, '子节点数量不得变化');
  assert.equal(span.firstChild, textNode, '文本节点必须是同一个实例（原地改写）');
  assert.equal(span.lastChild, badge, '子元素不得被摘除或替换');
  assert.equal(span.textContent, '登录now');
});

test('替换时保留文本前后的空白', () => {
  const paragraph = document.createElement('p');
  paragraph.textContent = '  Pull request  ';
  document.body.appendChild(paragraph);
  elementTranslator.translateElement(paragraph);
  assert.equal(paragraph.textContent, '  拉取请求  ');
});

test('已翻译元素二次调用直接返回 false', () => {
  const button = document.createElement('button');
  button.textContent = 'Settings';
  document.body.appendChild(button);

  assert.equal(elementTranslator.translateElement(button), true);
  assert.equal(button.textContent, '设置');
  assert.equal(elementTranslator.translateElement(button), false);
});

test('父元素不递归改写子元素文本', () => {
  const container = document.createElement('div');
  const child = document.createElement('button');
  child.textContent = 'Pull request';
  container.appendChild(child);
  document.body.appendChild(container);

  assert.equal(elementTranslator.translateElement(container), false);
  assert.equal(child.textContent, 'Pull request');
});

test('hidden 元素不参与翻译', () => {
  const hidden = document.createElement('div');
  hidden.setAttribute('hidden', '');
  hidden.textContent = 'Sign in';
  document.body.appendChild(hidden);

  assert.equal(elementTranslator.translateElement(hidden), false);
  assert.equal(hidden.textContent, 'Sign in');
});

test('超长文本不做 Trie 部分匹配', () => {
  assert.equal(dictionaryManager.getTranslatedText('Sign in ' + 'a'.repeat(300)), null);
});

test('短文本仍走部分匹配', () => {
  assert.equal(dictionaryManager.getTranslatedText('Please Sign in now'), 'Please 登录 now');
});

test('非模板文本不做跨元素合并', () => {
  const box = document.createElement('div');
  box.appendChild(document.createTextNode('Hello '));
  const strong = document.createElement('strong');
  strong.textContent = 'World';
  box.appendChild(strong);
  document.body.appendChild(box);

  assert.equal(elementTranslator.translateElement(box), false);
  assert.equal(box.textContent, 'Hello World');
});

test('用户自定义标签保留原文，仓库可见性徽章照常翻译', () => {
  const userLabel = document.createElement('span');
  userLabel.className = 'Label Label--secondary';
  userLabel.setAttribute('style', '--label-r:255; --label-g:0; --label-b:0;');
  userLabel.textContent = 'beta';
  document.body.appendChild(userLabel);

  const badge = document.createElement('span');
  badge.className = 'Label Label--secondary';
  badge.textContent = 'Public';
  document.body.appendChild(badge);

  assert.equal(elementTranslator.translateElement(userLabel), false);
  assert.equal(userLabel.textContent, 'beta');
  assert.equal(elementTranslator.translateElement(badge), true);
  assert.equal(badge.textContent, '公开');
});
