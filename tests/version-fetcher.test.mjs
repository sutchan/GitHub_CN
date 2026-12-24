/**
 * 更新检查请求回归测试
 * @file tests/version-fetcher.test.mjs
 * @version 2.0.1
 * @description 锁定更新检查优先走 GM_xmlhttpRequest（避免页面 fetch 被 CORS 拦截），以及无 GM 时的 fetch 回退。
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const { versionFetcher } = await import('../src/userscript/versionChecker/fetcher.js');
const { CONFIG } = await import('../src/userscript/config/index.js');

test('更新检查地址指向当前仓库 raw 地址', () => {
  assert.match(
    CONFIG.updateCheck.scriptUrl,
    /^https:\/\/raw\.githubusercontent\.com\/sutchan\/GitHub_CN\/main\//,
  );
});

test('更新检查优先使用 GM_xmlhttpRequest，不触发页面 fetch', async () => {
  const originalGm = globalThis.GM_xmlhttpRequest;
  const originalFetch = globalThis.fetch;
  const calls = [];
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    throw new Error('不应调用 fetch');
  };
  globalThis.GM_xmlhttpRequest = (options) => {
    calls.push(options);
    options.onload({ status: 200, responseText: '// @version 2.0.1\n' });
  };
  try {
    const url = CONFIG.updateCheck.scriptUrl;
    const content = await versionFetcher.fetchWithRetry(url, 0, 0);
    assert.ok(content.includes('@version 2.0.1'));
    assert.equal(fetchCalled, false);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, 'GET');
    assert.equal(calls[0].url, url);
    assert.equal(calls[0].headers['Cache-Control'], 'no-cache');
  } finally {
    globalThis.GM_xmlhttpRequest = originalGm;
    globalThis.fetch = originalFetch;
  }
});

test('GM 不可用时回退 fetch 解析文本', async () => {
  const originalGm = globalThis.GM_xmlhttpRequest;
  const originalFetch = globalThis.fetch;
  globalThis.GM_xmlhttpRequest = undefined;
  globalThis.fetch = async () => ({ ok: true, text: async () => 'fallback body' });
  try {
    const content = await versionFetcher.fetchWithRetry('https://example.com/script.js', 0, 0);
    assert.equal(content, 'fallback body');
  } finally {
    globalThis.GM_xmlhttpRequest = originalGm;
    globalThis.fetch = originalFetch;
  }
});

test('GM 返回非 2xx 时抛出 HTTP 错误', async () => {
  const originalGm = globalThis.GM_xmlhttpRequest;
  globalThis.GM_xmlhttpRequest = (options) => {
    options.onload({ status: 404, responseText: '' });
  };
  try {
    await assert.rejects(
      versionFetcher.fetchWithRetry('https://example.com/script.js', 0, 0),
      /HTTP错误! 状态码: 404/,
    );
  } finally {
    globalThis.GM_xmlhttpRequest = originalGm;
  }
});
