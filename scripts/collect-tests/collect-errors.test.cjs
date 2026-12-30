/**
 * 采集错误脱敏单测
 * @file scripts/collect-tests/collect-errors.test.cjs
 * @description 锁定 SSE error 事件不泄露内部路径与异常细节，并保留错误码契约。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const { describeError, safeCollectorError } = require('../../src/lib/collect/collect-errors.js');
const { CollectErrorCode } = require('../../src/lib/collect/collect-codes.js');

test('describeError 兼容 Error 与非 Error 异常', () => {
  assert.equal(describeError(new Error('boom')), 'boom');
  assert.equal(describeError('raw reason'), 'raw reason');
});

test('safeCollectorError 隐藏内部异常详情并返回通用文案', () => {
  const original = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args.join(' '));
  try {
    const event = safeCollectorError('页面抓取失败', new Error('/home/secret/internal.js:42 boom'));
    assert.equal(event.type, 'error');
    assert.equal(event.code, CollectErrorCode.SUBPROCESS_FAILED);
    assert.equal(event.message, '页面抓取失败，请稍后重试或联系管理员');
    assert.doesNotMatch(event.message, /secret|internal\.js|boom/);
    assert.equal(logged.length, 1);
    assert.match(logged[0], /internal\.js:42 boom/);
  } finally {
    console.error = original;
  }
});

test('safeCollectorError 支持自定义对外错误码', () => {
  const original = console.error;
  console.error = () => {};
  try {
    const event = safeCollectorError('抓取失败', new Error('x'), CollectErrorCode.FETCH_FAILED);
    assert.equal(event.code, CollectErrorCode.FETCH_FAILED);
  } finally {
    console.error = original;
  }
});
