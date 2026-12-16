/**
 * 用户脚本核心边界条件与降级策略回归测试
 * @file tests/userscript-core-guards.test.mjs
 * @version 1.17.3
 * @description 覆盖标识符守卫、日期模板、选择器匹配、虚拟节点清理、错误降级与恢复重试。
 */
/* global document */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
globalThis.HTMLElement = dom.window.HTMLElement;

const { isIdentifierLikeText } =
  await import('../src/userscript/translation-core/identifierGuard.js');
const { monthNumber, formatMonthDay, formatFullDate } =
  await import('../src/userscript/translation-core/patternDates.js');
const {
  isSkipTag,
  hasSkipClass,
  hasSkipId,
  isUserLabelElement,
  isHiddenElement,
  getDirectText,
  isNumericOrSpecialOnly,
} = await import('../src/userscript/translation-core/selectorUtils/matchers.js');
const { collectStaleNodeIds, pickOldestNodeIds, removeNodes } =
  await import('../src/userscript/core/virtualDom/cleanup.js');
const { MAX_AGE_MS } = await import('../src/userscript/core/virtualDom/constants.js');
const { ERROR_TYPES, DEFAULT_THRESHOLD } =
  await import('../src/userscript/core/errorHandler/constants.js');
const { resolveErrorThreshold, applyEmergencyMeasure } =
  await import('../src/userscript/core/errorHandler/overflow.js');
const { recoveryManager } = await import('../src/userscript/core/errorHandler/recovery.js');
const { markPageUnloading, isPageUnloading, registerPageUnloadHandler, PAGE_UNLOAD_EVENTS } =
  await import('../src/userscript/core/pageLifecycle.js');

after(() => dom.window.close());

test('标识符守卫只识别 owner/repo、连字符与驼峰形态', () => {
  assert.equal(isIdentifierLikeText('Tanox/OpenPNR'), true);
  assert.equal(isIdentifierLikeText('DNS_Shield'), true);
  assert.equal(isIdentifierLikeText('SmartHomeQuote'), true);
  assert.equal(isIdentifierLikeText('Sign in'), false);
  assert.equal(isIdentifierLikeText(''), false);
});

test('日期模板解析缩写、全称、序数后缀与非法输入', () => {
  assert.equal(monthNumber('JAN'), 1);
  assert.equal(monthNumber('not-a-month'), null);
  assert.equal(formatMonthDay('Dec 3'), '12 月 3 日');
  assert.equal(formatMonthDay('December 3rd'), '12 月 3 日');
  assert.equal(formatMonthDay('2026-12-03'), null);
  assert.equal(formatFullDate('Nov', 30, 2026), '2026 年 11 月 30 日');
  assert.equal(formatFullDate('Foo', 1, 2026), null);
});

test('选择器跳过规则区分实体标识与用户标签', () => {
  assert.equal(isSkipTag('SCRIPT'), true);
  assert.equal(isSkipTag('BUTTON'), false);
  assert.equal(hasSkipClass(null), false);
  assert.equal(hasSkipClass(42), false);
  assert.equal(hasSkipClass('language-js'), true);
  assert.equal(hasSkipId('issue-body-7'), true);
  assert.equal(hasSkipId('main'), false);

  const label = document.createElement('span');
  label.className = 'Label';
  label.setAttribute('style', '--label-r: 1;');
  assert.equal(isUserLabelElement(label), true);
  label.removeAttribute('style');
  assert.equal(isUserLabelElement(label), false);

  label.textContent = 'Sign in';
  assert.equal(isHiddenElement(label), false);
  assert.equal(isHiddenElement(null), true);
});

test('直接文本统计忽略子元素文本并过滤纯数字特殊字符', () => {
  const host = document.createElement('div');
  host.appendChild(document.createTextNode(' Settings '));
  const child = document.createElement('span');
  child.textContent = 'ignored';
  host.appendChild(child);
  host.appendChild(document.createTextNode(' now'));
  assert.equal(getDirectText(host), 'Settings  now');
  assert.equal(isNumericOrSpecialOnly('123, 4'), true);
  assert.equal(isNumericOrSpecialOnly('Sign in'), false);
});

test('虚拟节点清理识别脱离文档与过期节点并按时间淘汰', () => {
  const fresh = document.createElement('div');
  const stale = document.createElement('div');
  const detached = document.createElement('div');
  document.body.append(fresh, stale);
  const now = 1_000_000;
  const nodes = new Map([
    ['fresh', { element: fresh, lastUpdated: now }],
    ['stale', { element: stale, lastUpdated: now - MAX_AGE_MS - 1 }],
    ['detached', { element: detached, lastUpdated: now }],
  ]);

  assert.deepEqual(collectStaleNodeIds(nodes, now).sort(), ['detached', 'stale']);
  assert.deepEqual(pickOldestNodeIds(nodes, 2), ['stale', 'fresh']);

  const manager = { nodes, nodeCache: new Map(nodes) };
  assert.equal(removeNodes(manager, ['stale', 'detached']), 2);
  assert.equal(manager.nodes.has('stale'), false);
  assert.equal(manager.nodeCache.has('detached'), false);
  fresh.remove();
  stale.remove();
});

test('错误阈值与紧急降级按类型生效', () => {
  assert.equal(resolveErrorThreshold(ERROR_TYPES.DICTIONARY, { maxDictionaryErrorCount: 7 }), 7);
  assert.equal(resolveErrorThreshold('unknown', {}), DEFAULT_THRESHOLD);

  const performance = { batchDelay: 0, networkRequestInterval: 99_999 };
  applyEmergencyMeasure(ERROR_TYPES.TRANSLATION, performance, null);
  assert.equal(performance.batchDelay, 200);
  applyEmergencyMeasure(ERROR_TYPES.NETWORK, performance, null);
  assert.equal(performance.networkRequestInterval, 5000);

  let recovered = 0;
  applyEmergencyMeasure(ERROR_TYPES.DICTIONARY, performance, () => {
    recovered += 1;
  });
  assert.equal(recovered, 1);
});

test('恢复管理器支持异步重试并返回最终结果', async () => {
  let attempts = 0;
  const ok = await recoveryManager.attemptRecovery(
    '测试恢复',
    async () => {
      attempts += 1;
      if (attempts < 2) throw new Error('temporary');
    },
    2,
  );
  assert.equal(ok, true);
  assert.equal(attempts, 2);

  let failed = 0;
  const okAfterFailure = await recoveryManager.attemptRecovery(
    '测试耗尽',
    () => {
      failed += 1;
      throw new Error('permanent');
    },
    1,
  );
  assert.equal(okAfterFailure, false);
  assert.equal(failed, 1);
});

test('页面卸载状态与注册清单可被自定义注册器捕获', () => {
  const registered = [];
  registerPageUnloadHandler(
    () => {},
    (type) => registered.push(type),
  );
  assert.deepEqual(registered, PAGE_UNLOAD_EVENTS);
  markPageUnloading();
  assert.equal(isPageUnloading(), true);
});
