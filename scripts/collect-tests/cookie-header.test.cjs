/**
 * buildCookieHeader 域名边界单测
 * @file scripts/collect-tests/cookie-header.test.cjs
 * @description 仅覆盖显式 domain 的匹配规则与空输入；无 domain cookie 的绑定策略
 *   由采集传输层并行修复，此处不锁定其过渡行为。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const { buildCookieHeader } = require('../../src/lib/collect/fetch-transport.js');

const COOKIES = [
  { name: 'user_session', value: 'secret', domain: '.github.com' },
  { name: 'exact', value: '1', domain: 'example.org' },
];

test('buildCookieHeader 按显式 domain 边界匹配主域与子域', () => {
  assert.equal(buildCookieHeader('https://github.com/pulls', COOKIES), 'user_session=secret');
  assert.equal(buildCookieHeader('https://gist.github.com/x', COOKIES), 'user_session=secret');
  assert.equal(buildCookieHeader('https://example.org/x', COOKIES), 'exact=1');
  assert.equal(buildCookieHeader('https://sub.example.org/x', COOKIES), 'exact=1');
});

test('buildCookieHeader 不放行同后缀伪造域名与无关主机', () => {
  assert.equal(buildCookieHeader('https://evilgithub.com/x', COOKIES), '');
  assert.equal(buildCookieHeader('https://example.org.evil.test/x', COOKIES), '');
  assert.equal(buildCookieHeader('https://api.github.com.evil.test/x', COOKIES), '');
});

test('buildCookieHeader 处理空输入、畸形条目与非法目标 URL', () => {
  assert.equal(buildCookieHeader('https://github.com/', []), '');
  assert.equal(buildCookieHeader('https://github.com/', undefined), '');
  assert.equal(buildCookieHeader('not-a-url', COOKIES), '');
  assert.equal(
    buildCookieHeader('https://github.com/', [
      null,
      'bad',
      { name: '', value: 'x' },
      { value: 'y' },
    ]),
    '',
  );
});
