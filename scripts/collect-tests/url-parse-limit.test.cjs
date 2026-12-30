/**
 * URL 解析归一化与服务端上限单测
 * @file scripts/collect-tests/url-parse-limit.test.cjs
 * @description 覆盖客户端 parseUrls 与服务端 extractUrls 的 trim / 去重 / 非 http(s) 过滤，
 *   以及服务端 MAX_COLLECT_URLS 硬上限。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const { parseUrls } = require('../../src/components/data-center/parse-urls.ts');
const { extractUrls, MAX_COLLECT_URLS } = require('../../src/lib/http/request-body/index.js');

test('parseUrls 逐行 trim、去重并过滤非 http(s) 输入', () => {
  const raw = [
    '  https://github.com/  ',
    'https://github.com/',
    'http://github.com/issues',
    'ftp://github.com/',
    '//github.com/pulls',
    'relative/path',
    '',
  ].join('\n');
  assert.deepEqual(parseUrls(raw), ['https://github.com/', 'http://github.com/issues']);
});

test('extractUrls 与 parseUrls 对常规输入口径一致', () => {
  const raw = ['https://github.com/', 'https://github.com/issues', 'https://github.com/'].join(
    '\n',
  );
  const parsed = extractUrls({ urls: parseUrls(raw) });
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.urls, ['https://github.com/', 'https://github.com/issues']);
});

test('extractUrls 拒绝空列表与超过 MAX_COLLECT_URLS 的请求', () => {
  assert.equal(extractUrls({}).ok, false);
  assert.equal(extractUrls({ urls: [] }).ok, false);
  assert.equal(extractUrls({ urls: [1, null, '  '] }).ok, false);

  const urls = Array.from({ length: MAX_COLLECT_URLS + 1 }, (_, i) => `https://github.com/p/${i}`);
  const overLimit = extractUrls({ urls });
  assert.equal(overLimit.ok, false);
  assert.match(overLimit.error, new RegExp(String(MAX_COLLECT_URLS)));

  const atLimit = extractUrls({ urls: urls.slice(0, MAX_COLLECT_URLS) });
  assert.equal(atLimit.ok, true);
  assert.equal(atLimit.urls.length, MAX_COLLECT_URLS);
});
