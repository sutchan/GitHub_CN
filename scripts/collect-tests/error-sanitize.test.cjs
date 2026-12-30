/**
 * SSE / API 错误脱敏单测
 * @file scripts/collect-tests/error-sanitize.test.cjs
 * @description 锁定独立采集服务 SSE 异常与 fetch 回退路径均经 safeCollectorError 脱敏，
 *   不向客户端泄露原始 URL、内部路径或异常细节，同时保留 CollectErrorCode 契约。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const { createSseHandler } = require('../../server/collect-service/sse.js');
const { collectFetchBatch } = require('../../src/lib/collect/fetch-collector.js');
const { CollectErrorCode } = require('../../src/lib/collect/collect-codes.js');

const SECRET_DETAIL = '/home/secret/internal.js:42 token=SECRET123';
const SECRET_URL = 'https://internal.corp/private?token=SECRET123';

/** 捕获 SSE 响应帧与服务端日志 */
function captureConsoleError() {
  const original = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args.join(' '));
  return {
    logged,
    restore() {
      console.error = original;
    },
  };
}

test('独立采集服务 SSE 异常经 safeCollectorError 脱敏，原始异常只进服务端日志', async () => {
  const cap = captureConsoleError();
  const frames = [];
  const res = {
    writeHead() {},
    on() {},
    write(chunk) {
      frames.push(chunk);
    },
    end() {},
  };
  const handler = createSseHandler(async function* () {
    yield { type: 'log', message: '开始采集' };
    throw new Error(`访问 ${SECRET_URL} 失败: ${SECRET_DETAIL}`);
  });
  try {
    await handler({}, res);
  } finally {
    cap.restore();
  }
  assert.equal(frames.length, 2);
  const payload = frames[1];
  assert.match(payload, /^data: /);
  const event = JSON.parse(payload.slice(6).trim());
  assert.equal(event.type, 'error');
  assert.equal(event.code, CollectErrorCode.SUBPROCESS_FAILED);
  assert.doesNotMatch(event.message, /secret|internal\.js|SECRET123|internal\.corp|token=/);
  assert.equal(cap.logged.length, 1);
  assert.match(cap.logged[0], /SECRET123/);
});

test('fetch 回退路径异常经 safeCollectorError 脱敏并保留 FETCH_FAILED 错误码', async () => {
  const cap = captureConsoleError();
  const events = [];
  const fetchImpl = async () => {
    throw new Error(`访问 ${SECRET_URL} 失败: ${SECRET_DETAIL}`);
  };
  try {
    for await (const event of collectFetchBatch(['https://93.184.216.34/'], 1, { fetchImpl })) {
      events.push(event);
    }
  } finally {
    cap.restore();
  }
  const errors = events.filter((event) => event.type === 'error');
  assert.equal(errors.length, 1);
  assert.equal(errors[0].code, CollectErrorCode.FETCH_FAILED);
  assert.doesNotMatch(
    JSON.stringify(errors[0]),
    /secret|internal\.js|SECRET123|internal\.corp|token=/,
  );
  assert.equal(cap.logged.length, 1);
  assert.match(cap.logged[0], /SECRET123/);
});
