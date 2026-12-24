/**
 * 采集流程异常路径与边界条件测试
 * @file tests/collector-process-edges.test.mjs
 * @version 1.18.0
 * @description 覆盖空输入、取消信号、非法 URL、超量 URL、错误脱敏与进程内文本清洗，
 *   不启动真实浏览器或子进程。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CollectErrorCode } from '../src/lib/collect/collect-codes.js';
import { MAX_COLLECT_URLS } from '../src/lib/http/request-body/index.js';
import { processRawData, collectFromUrls } from '../src/lib/collect/collector-core.js';
import { describeError, safeCollectorError } from '../src/lib/collect/collect-errors.js';

async function collectEvents(generator) {
  const events = [];
  for await (const event of generator) events.push(event);
  return events;
}

test('processRawData 对已取消请求直接返回 INPUT_INVALID', async () => {
  const controller = new AbortController();
  controller.abort();
  const events = await collectEvents(processRawData('Sign in', { signal: controller.signal }));
  assert.deepEqual(events, [
    { type: 'error', message: '请求已取消', code: CollectErrorCode.INPUT_INVALID },
  ]);
});

test('processRawData 对空白文本返回 INPUT_INVALID', async () => {
  const events = await collectEvents(processRawData('   '));
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'error');
  assert.equal(events[0].code, CollectErrorCode.INPUT_INVALID);
  assert.match(events[0].message, /粘贴内容为空/);
});

test('processRawData 进程内清洗合法文本：输出 term 与 done，不产生错误', async () => {
  const events = await collectEvents(
    processRawData('Sign in\nZzz Unique Untranslated Phrase\n123\n!!!'),
  );
  assert.equal(events[0].type, 'progress');
  const terms = events.filter((event) => event.type === 'term');
  assert.deepEqual(
    terms.map((event) => event.data.text),
    ['Zzz Unique Untranslated Phrase'],
  );
  assert.equal(
    events.some((event) => event.type === 'error'),
    false,
  );
  const done = events.filter((event) => event.type === 'done');
  assert.deepEqual(done, [{ type: 'done', code: 0 }]);
});

test('processRawData 事件日志不泄露开发者指令或绝对路径', async () => {
  const events = await collectEvents(processRawData('Some Unknown Label'));
  const messages = events
    .filter((event) => event.type === 'log' || event.type === 'error')
    .map((event) => event.message ?? '')
    .join('\n');
  assert.doesNotMatch(messages, /puppeteer-core|npm install|PUPPETEER_EXECUTABLE_PATH/);
  assert.doesNotMatch(messages, /[A-Za-z]:\\|\/(?:home|Users|workspace|var\/task)\//);
});

test('collectFromUrls 对取消、空列表与全非法 URL 均不启动抓取', async () => {
  const controller = new AbortController();
  controller.abort();
  const cancelled = await collectEvents(
    collectFromUrls(['https://example.com'], { signal: controller.signal }),
  );
  assert.equal(cancelled[0].code, CollectErrorCode.INPUT_INVALID);

  const empty = await collectEvents(collectFromUrls([]));
  assert.equal(empty[0].code, CollectErrorCode.INPUT_INVALID);

  const invalid = await collectEvents(collectFromUrls(['ftp://example.com', 'not a url']));
  assert.equal(invalid.length, 2);
  assert.ok(invalid.every((event) => event.code === CollectErrorCode.INVALID_URL));
});

test('collectFromUrls 在 URL 超量时先行拒绝', async () => {
  const urls = Array.from(
    { length: MAX_COLLECT_URLS + 1 },
    (_, index) => `https://example.com/${index}`,
  );
  const events = await collectEvents(collectFromUrls(urls));
  assert.equal(events.length, 1);
  assert.equal(events[0].code, CollectErrorCode.INPUT_INVALID);
  assert.match(events[0].message, new RegExp(`最多抓取 ${MAX_COLLECT_URLS}`));
});

test('采集错误对外脱敏且保留错误码', () => {
  const originalError = console.error;
  console.error = () => {};
  try {
    assert.equal(describeError(new Error('boom')), 'boom');
    assert.equal(describeError('plain'), 'plain');
    const event = safeCollectorError('文本清洗失败', new Error('/workspace/secret token=abc'));
    assert.equal(event.type, 'error');
    assert.equal(event.code, CollectErrorCode.SUBPROCESS_FAILED);
    assert.equal(event.message, '文本清洗失败，请稍后重试或联系管理员');
    assert.equal(event.message.includes('/workspace/'), false);
  } finally {
    console.error = originalError;
  }
});
