/**
 * pinnedFetch IP 钉扎与 fail-closed 单测
 * @file scripts/collect-tests/pinned-fetch.test.cjs
 * @description 注入 node:http / node:https 的 mock transport，断言 lookup 钉扎、
 *   TLS SNI 保留与缺少 pinnedAddress 时拒绝出网；不发起真实网络请求。
 */
const { test, mock, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const https = require('node:https');
const { Readable } = require('node:stream');

const { pinnedFetch } = require('../../src/lib/collect/fetch-pinned.js');

afterEach(() => mock.restoreAll());

/** 构造可被 Readable.toWeb 消费的伪响应 */
function fakeResponse(statusCode) {
  const res = Readable.from([Buffer.from('ok')]);
  res.statusCode = statusCode;
  res.headers = { 'content-type': 'text/html' };
  return res;
}

/** 替换 transport.request，返回捕获的调用参数 */
function patchRequest(transport, { statusCode = 200, error = null } = {}) {
  const calls = [];
  mock.method(transport, 'request', (parsed, options, callback) => {
    const req = {
      on(event, handler) {
        if (event === 'error' && error) queueMicrotask(() => handler(error));
        return req;
      },
      end() {
        calls.push({ parsed, options });
        if (!error) queueMicrotask(() => callback(fakeResponse(statusCode)));
      },
    };
    return req;
  });
  return calls;
}

/** 以两种 lookup 调用约定验证钉扎结果 */
async function assertPinnedLookup(options, address, family) {
  const all = await new Promise((resolve, reject) => {
    options.lookup('attacker.test', { all: true }, (err, records) =>
      err ? reject(err) : resolve(records),
    );
  });
  assert.deepEqual(all, [{ address, family }]);

  const single = await new Promise((resolve, reject) => {
    options.lookup('attacker.test', {}, (err, resolved, resolvedFamily) =>
      err ? reject(err) : resolve({ address: resolved, family: resolvedFamily }),
    );
  });
  assert.deepEqual(single, { address, family });
}

test('pinnedFetch 以 lookup 钉扎 IPv4 并保留 TLS SNI', async () => {
  const calls = patchRequest(https);
  const res = await pinnedFetch('https://github.com/pulls', {
    headers: { 'user-agent': 'unit-test' },
    pinnedAddress: '140.82.112.4',
  });

  assert.equal(res.status, 200);
  assert.equal(res.ok, true);
  assert.equal(res.headers.get('content-type'), 'text/html');
  assert.equal(calls.length, 1);
  const { parsed, options } = calls[0];
  assert.equal(parsed.hostname, 'github.com');
  assert.equal(options.servername, 'github.com');
  assert.equal(options.agent, false);
  assert.deepEqual(options.headers, { 'user-agent': 'unit-test' });
  await assertPinnedLookup(options, '140.82.112.4', 4);
});

test('pinnedFetch 支持 IPv6 钉扎且不设置 servername（http）', async () => {
  const calls = patchRequest(http, { statusCode: 302 });
  const res = await pinnedFetch('http://example.com/next', {
    pinnedAddress: '2606:4700:4700::1111',
  });

  assert.equal(res.status, 302);
  assert.equal(res.ok, false);
  assert.equal(calls.length, 1);
  const { options } = calls[0];
  assert.equal(options.servername, undefined);
  await assertPinnedLookup(options, '2606:4700:4700::1111', 6);
});

test('pinnedFetch 缺少或非法 pinnedAddress 时 fail-closed，不调用传输层', async () => {
  const httpsCalls = patchRequest(https);
  const httpCalls = patchRequest(http);
  for (const pinnedAddress of [undefined, '', 'not-an-ip', null, 123]) {
    await assert.rejects(
      () => pinnedFetch('https://github.com/', { pinnedAddress }),
      /缺少可钉扎的公网 IP/,
    );
  }
  assert.equal(httpsCalls.length, 0);
  assert.equal(httpCalls.length, 0);
});

test('pinnedFetch 透传底层请求错误', async () => {
  patchRequest(https, { error: new Error('socket hang up') });
  await assert.rejects(
    () => pinnedFetch('https://github.com/', { pinnedAddress: '140.82.112.4' }),
    /socket hang up/,
  );
});
