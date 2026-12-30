/**
 * buildCookieHeader 域名边界单测
 * @file scripts/collect-tests/cookie-header.test.cjs
 * @description 覆盖显式 domain 匹配、无 domain 的 host-only 绑定初始主机、
 *   跨域跳转清空 Cookie 与空输入；不发起真实网络请求。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const { buildCookieHeader } = require('../../src/lib/collect/fetch-transport.js');

const COOKIES = [
  { name: 'user_session', value: 'secret', domain: '.github.com' },
  { name: 'exact', value: '1', domain: 'example.org' },
];
/** 无 domain 的 host-only cookie（仅绑定初始主机） */
const HOST_ONLY = [{ name: 'sid', value: 'host-only' }, ...COOKIES];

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

test('buildCookieHeader 无 domain 的 host-only cookie 仅绑定初始主机', () => {
  assert.equal(
    buildCookieHeader('https://github.com/pulls', HOST_ONLY, 'github.com'),
    'sid=host-only; user_session=secret',
  );
  // 同源子域只发送域限定 cookie，host-only 不外泄
  assert.equal(
    buildCookieHeader('https://gist.github.com/x', HOST_ONLY, 'github.com'),
    'user_session=secret',
  );
  // 未传入 originHost 时回退为当前目标主机
  assert.equal(
    buildCookieHeader('https://github.com/x', HOST_ONLY),
    'sid=host-only; user_session=secret',
  );
});

test('buildCookieHeader 跨域跳转剥离凭据后不再注入 Cookie', () => {
  // 模拟 fetchPageHtml 跨域跳转：origin 变化时 activeCookies 清空，后续跳均无凭据
  const onlyGithub = HOST_ONLY.filter((cookie) => cookie.domain !== 'example.org');
  assert.equal(
    buildCookieHeader('https://github.com/x', onlyGithub, 'github.com'),
    'sid=host-only; user_session=secret',
  );
  assert.equal(buildCookieHeader('https://example.org/x', onlyGithub, 'github.com'), '');
  assert.equal(buildCookieHeader('https://example.org/x', [], 'github.com'), '');
  assert.equal(buildCookieHeader('https://evilgithub.com/x', onlyGithub, 'github.com'), '');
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
