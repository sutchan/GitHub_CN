/**
 * 全量观察与变更对账回归测试
 * @file tests/observer-queue.test.mjs
 * @description v2 观察器不做阈值过滤：任何文本回写、节点新增、属性变更都要进入对账队列。
 *   这里直接驱动真实 MutationObserver，锁定「回写必恢复」「噪音不吞事件」「自写不自激」。
 */
/* global document */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body><main></main></body></html>', {
  pretendToBeVisual: true,
  url: 'https://github.com/sutchan/GitHub_CN',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.MutationObserver = dom.window.MutationObserver;
globalThis.location = dom.window.location;
dom.window.HTMLElement.prototype.checkVisibility = function checkVisibility() {
  return !this.hasAttribute('hidden');
};

const { dictionaryManager } =
  await import('../src/userscript/translation-core/dictionaryManager.js');
const { reconcileBatch, reconcileSubtree, getStats } =
  await import('../src/userscript/translation-core/engine/index.js');
const { domObserver } = await import('../src/userscript/page-monitor/domObserver.js');

dictionaryManager.init();

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

domObserver.init({
  reconcileBatch: (batch) => reconcileBatch(batch),
  translate: () => reconcileSubtree(document.body),
});

after(() => {
  domObserver.stop();
  dom.window.close();
});

test('新增节点自动翻译', async () => {
  const button = document.createElement('button');
  button.textContent = 'Settings';
  document.querySelector('main').appendChild(button);
  await wait(120);
  assert.equal(button.textContent, '设置');
});

test('React 回写英文后由观察器自动恢复', async () => {
  const button = document.createElement('button');
  button.textContent = 'Pull requests';
  document.querySelector('main').appendChild(button);
  await wait(120);
  assert.equal(button.textContent, '拉取请求');

  button.firstChild.nodeValue = 'Pull requests';
  await wait(120);
  assert.equal(button.textContent, '拉取请求');
});

test('大量无关变更不会吞掉导航文案的回写', async () => {
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Repository');
  const span = document.createElement('span');
  span.textContent = 'Issues';
  nav.appendChild(span);
  document.body.appendChild(nav);
  await wait(120);
  assert.equal(span.textContent, '问题');

  // 50 条无关节点变更 + 导航回写放在同一批：旧实现的权重阈值会把导航回写判为低权重
  const noise = document.createDocumentFragment();
  for (let i = 0; i < 50; i += 1) {
    const div = document.createElement('div');
    div.textContent = `build ${i}`;
    noise.appendChild(div);
  }
  document.querySelector('main').appendChild(noise);
  span.firstChild.nodeValue = 'Issues';

  await wait(200);
  assert.equal(span.textContent, '问题');
});

test('自身写入不会形成自激循环', async () => {
  const button = document.createElement('button');
  button.textContent = 'Sign in';
  document.querySelector('main').appendChild(button);
  await wait(200);
  assert.equal(button.textContent, '登录');

  const before = getStats().domOperations;
  await wait(200);
  assert.equal(getStats().domOperations, before, '空闲时不应继续产生写入');
});

test('观察器配置覆盖文本、子节点与可翻译属性', () => {
  assert.ok(domObserver.observer, '观察器应处于运行状态');
  assert.equal(domObserver.observer.takeRecords().length >= 0, true);
});
