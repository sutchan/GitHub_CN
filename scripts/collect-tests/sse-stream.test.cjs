/**
 * SSE 流解析与取消单测
 * @file scripts/collect-tests/sse-stream.test.cjs
 * @description 覆盖客户端 readSseStream 解析/异常/中断，以及服务端 createSseResponse
 *   在消费者取消时向生成器透传 AbortSignal。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const { readSseStream } = require('../../src/hooks/collector-sse.ts');
const { createSseResponse } = require('../../src/lib/http/sse-stream.ts');

/** 由字符串片段构造 Response（可注入读失败） */
function makeResponse(parts) {
  let index = 0;
  return new Response(
    new ReadableStream({
      pull(controller) {
        if (index >= parts.length) {
          controller.close();
          return;
        }
        const part = parts[index++];
        if (part instanceof Error) controller.error(part);
        else controller.enqueue(new TextEncoder().encode(part));
      },
    }),
  );
}

test('readSseStream 解析多条事件、忽略心跳并兼容末帧无分隔符', async () => {
  const events = [];
  const errors = [];
  const response = makeResponse([
    ': ping\n\n',
    'data: {"type":"log","message":"hello"}\n\n',
    'data: {"type":"progress","data":{"type":"fetch","current":1,"total":2}}\n\ndata: {"type":"done","code":0}',
  ]);
  await readSseStream(
    response,
    (e) => events.push(e),
    (m) => errors.push(m),
  );
  assert.equal(errors.length, 0);
  assert.equal(events.length, 3);
  assert.equal(events[0].message, 'hello');
  assert.equal(events[1].data.current, 1);
  assert.equal(events[2].type, 'done');
});

test('readSseStream 对非法 JSON 与非 200 响应回调 onError', async () => {
  const errors = [];
  await readSseStream(
    makeResponse(['data: not-json\n\n']),
    () => {},
    (m) => errors.push(m),
  );
  assert.deepEqual(errors, ['收到无法解析的事件流数据']);

  const nonOk = new Response(null, { status: 503 });
  const badStatus = [];
  await readSseStream(
    nonOk,
    () => {},
    (m) => badStatus.push(m),
  );
  assert.deepEqual(badStatus, ['服务端返回异常状态: 503']);
});

test('readSseStream 读取中断时回调 onError 且不抛未捕获异常', async () => {
  const errors = [];
  const response = makeResponse(['data: {"type":"log","message":"first"}\n\n', new Error('cut')]);
  await readSseStream(
    response,
    () => {},
    (m) => errors.push(m),
  );
  assert.deepEqual(errors, ['事件流读取中断']);
});

test('createSseResponse 在消费者 cancel 时中断生成器', async () => {
  const ac = new AbortController();
  let abortedInFinally = false;
  const generator = async function* (signal) {
    try {
      for (let i = 0; i < 20; i += 1) {
        yield { type: 'log', message: `step-${i}` };
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
    } finally {
      abortedInFinally = signal.aborted;
    }
  };
  const res = createSseResponse({ signal: ac.signal }, generator);
  const reader = res.body.getReader();
  const first = await reader.read();
  assert.match(new TextDecoder().decode(first.value), /"step-0"/);
  await reader.cancel();
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(abortedInFinally, true);
});
