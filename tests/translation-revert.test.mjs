/**
 * 回写恢复（闪回）回归测试
 * @file tests/translation-revert.test.mjs
 * @description v2 的核心不变量：React / turbo 把已译文案回写成英文后，下一次对账
 *   必须恢复中文；整句组只被回写一部分时也不能丢另一半。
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
const { reconcileElement } = await import('../src/userscript/translation-core/engine/index.js');

dictionaryManager.init();
after(() => dom.window.close());

test('React 回写同一文本节点后，对账恢复中文', () => {
  const button = document.createElement('button');
  button.textContent = 'Settings';
  document.body.appendChild(button);

  assert.equal(elementTranslator.translateElement(button), true);
  button.firstChild.nodeValue = 'Settings';
  assert.equal(reconcileElement(button), true);
  assert.equal(button.textContent, '设置');
  assert.equal(reconcileElement(button), false, '恢复后不得反复写入');
});

test('被 React 拆成多个文本节点的整串文案仍能命中，且节点不删除', () => {
  const label = document.createElement('span');
  label.className = 'Button-label';
  label.appendChild(document.createTextNode('Contribution'));
  label.appendChild(document.createComment(''));
  label.appendChild(document.createTextNode(' settings'));
  document.body.appendChild(label);

  assert.equal(elementTranslator.translateElement(label), true);
  assert.equal(label.textContent.trim(), '贡献设置');
  assert.equal(label.childNodes.length, 3);
});

test('整句组只回写首节点时重建整句（不丢后半句）', () => {
  const label = document.createElement('span');
  label.className = 'Button-label';
  label.appendChild(document.createTextNode('Contribution'));
  label.appendChild(document.createComment(''));
  label.appendChild(document.createTextNode(' settings'));
  document.body.appendChild(label);

  elementTranslator.translateElement(label);
  // React 只把首节点写回英文，后半节点仍是脚本置空的 ''
  label.firstChild.nodeValue = 'Contribution';
  assert.equal(reconcileElement(label), true);
  assert.equal(label.textContent.trim(), '贡献设置');
});

test('整句组局部改写为无词条内容时还原原文，不留半句中文', () => {
  const label = document.createElement('span');
  label.className = 'Button-label';
  label.appendChild(document.createTextNode('Contribution'));
  label.appendChild(document.createTextNode(' settings'));
  document.body.appendChild(label);

  elementTranslator.translateElement(label);
  label.lastChild.nodeValue = ' preferences';
  reconcileElement(label);
  assert.equal(label.firstChild.nodeValue, 'Contribution');
  assert.equal(label.textContent, 'Contribution preferences');
});

test('含子元素的统计句走模板整串翻译', () => {
  const heading = document.createElement('h2');
  heading.appendChild(document.createTextNode('12,899 '));
  const strong = document.createElement('strong');
  strong.textContent = 'contributions';
  heading.appendChild(strong);
  heading.appendChild(document.createTextNode(' in the last year'));
  document.body.appendChild(heading);

  assert.equal(elementTranslator.translateElement(heading), true);
  assert.equal(heading.textContent.trim(), '过去一年 12,899 次贡献');
});

test('模板句里的子元素被 React 更新后，整句按新值重译', () => {
  const paragraph = document.createElement('p');
  paragraph.appendChild(document.createTextNode('Updated '));
  const time = document.createElement('relative-time');
  time.textContent = 'Dec 8, 2026';
  paragraph.appendChild(time);
  document.body.appendChild(paragraph);

  assert.equal(reconcileElement(paragraph), true);
  assert.equal(paragraph.textContent.trim(), '更新于 2026 年 12 月 8 日');

  time.textContent = 'Dec 9, 2026';
  assert.equal(reconcileElement(paragraph), true);
  assert.equal(paragraph.textContent.trim(), '更新于 2026 年 12 月 9 日');
});
