/**
 * 服务端 fetch 抓取回退路径测试
 * @file tests/fetch-collector.test.mjs
 * @version 1.18.0
 * @description 用本机临时 HTTP 服务验证 collectFetchBatch：文本提取与降噪、cookie 主机匹配、
 *   单 URL 失败隔离、重定向跟随与 SSRF 重定向拦截，不依赖外网与浏览器。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { buildCookieHeader } from '../src/lib/collect/fetch-transport.js';
import { collectFetchBatch } from '../src/lib/collect/fetch-collector.js';
import { CollectErrorCode } from '../src/lib/collect/collect-codes.js';

const PAGE_HTML = `<!doctype html><html><head><title>T</title></head><body>
  <div id="react-app">
    <button>Sign in</button>
    <div class="markdown-body">README Body</div>
    <div aria-hidden="true">Hidden Label</div>
    <p id="cookie"></p>
    <script>window.__token = 'secret-token';</script>
  </div>
</body></html>`;

/**
 * 启动临时 HTTP 服务
 * @param {(req: http.IncomingMessage, res: http.ServerResponse) => void} handler - 请求处理器
 */
async function startServer(handler) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    base: `http://127.0.0.1:${port}`,
    async close() {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

/** 通用路由处理器：按路径返回页面 / 500 / 重定向 / 循环重定向 */
function routeHandler(req, res) {
  const url = new URL(req.url, 'http://127.0.0.1');
  const send = (status, body, headers = {}) => {
    res.writeHead(status, { 'content-type': 'text/html; charset=utf-8', ...headers });
    res.end(body);
  };
  if (url.pathname === '/page-a') {
    const cookie = req.headers.cookie ?? 'none';
    send(200, PAGE_HTML.replace('<p id="cookie"></p>', `<p>Cookie: ${cookie}</p>`));
    return;
  }
  if (url.pathname === '/fail-500') {
    send(500, 'boom');
    return;
  }
  send(404, 'not found');
}

async function drain(urls, options) {
  const events = [];
  const it = collectFetchBatch(urls, urls.length, options);
  let res = await it.next();
  while (!res.done) {
    events.push(res.value);
    res = await it.next();
  }
  return { events, texts: res.value };
}

test('buildCookieHeader 仅发送与目标主机域名边界匹配的 cookie', () => {
  const cookies = [
    { name: 'sess', value: 'abc', domain: '.github.com' },
    { name: 'other', value: 'x', domain: '.other.com' },
    { name: 'plain', value: '1' },
  ];
  assert.equal(buildCookieHeader('https://github.com/a', cookies), 'sess=abc; plain=1');
  assert.equal(buildCookieHeader('https://evilgithub.com/a', cookies), 'plain=1');
  assert.equal(buildCookieHeader('not a url', cookies), '');
});

test('collectFetchBatch 提取文本并降噪，按主机注入 cookie', async () => {
  const srv = await startServer(routeHandler);
  try {
    const cookies = [
      { name: 'sess', value: 'abc', domain: '127.0.0.1' },
      { name: 'leak', value: 'no', domain: '.other.com' },
    ];
    const { events, texts } = await drain([`${srv.base}/page-a`], { cookies });
    assert.ok(texts instanceof Set);
    assert.ok(texts.has('Sign in'));
    assert.ok(texts.has('Cookie: sess=abc'));
    assert.equal(texts.has('leak=no'), false);
    assert.equal(
      Array.from(texts).some((t) => t.includes('README Body')),
      false,
    );
    assert.equal(
      Array.from(texts).some((t) => t.includes('secret-token')),
      false,
    );
    assert.ok(events.some((e) => e.type === 'progress' && e.data?.type === 'fetch'));
    assert.ok(events.some((e) => e.type === 'log' && e.message.includes('成功从')));
  } finally {
    await srv.close();
  }
});

test('collectFetchBatch 单 URL 失败记错误事件并继续处理其余 URL', async () => {
  const srv = await startServer(routeHandler);
  try {
    const { events, texts } = await drain([`${srv.base}/fail-500`, `${srv.base}/page-a`]);
    const errors = events.filter((e) => e.type === 'error');
    assert.equal(errors.length, 1);
    assert.equal(errors[0].code, CollectErrorCode.FETCH_FAILED);
    assert.match(errors[0].message, /页面返回状态码 500/);
    assert.ok(texts.has('Sign in'));
    assert.equal(events.filter((e) => e.type === 'progress').length, 2);
  } finally {
    await srv.close();
  }
});

test('collectFetchBatch 跟随合法重定向并拒绝不安全 / 过多重定向', async () => {
  const fakeFetch = async (url) => {
    if (url === 'https://example.com/redirect-ok') {
      return new Response(null, { status: 302, headers: { location: '/final' } });
    }
    if (url === 'https://example.com/final') {
      return new Response('<button>Redirected Label</button>', { status: 200 });
    }
    if (url === 'https://example.com/redirect-bad') {
      return new Response(null, {
        status: 302,
        headers: { location: 'http://169.254.169.254/latest/meta-data/' },
      });
    }
    if (url === 'https://example.com/redirect-loop') {
      return new Response(null, { status: 302, headers: { location: '/redirect-loop' } });
    }
    return new Response('not found', { status: 404 });
  };

  const ok = await drain(['https://example.com/redirect-ok'], { fetchImpl: fakeFetch });
  assert.ok(ok.texts.has('Redirected Label'));
  assert.equal(
    ok.events.some((e) => e.type === 'error'),
    false,
  );

  const bad = await drain(['https://example.com/redirect-bad'], { fetchImpl: fakeFetch });
  assert.equal(bad.texts.size, 0);
  assert.match(bad.events.find((e) => e.type === 'error').message, /重定向被安全策略拒绝/);

  const loop = await drain(['https://example.com/redirect-loop'], { fetchImpl: fakeFetch });
  assert.equal(loop.texts.size, 0);
  assert.match(loop.events.find((e) => e.type === 'error').message, /重定向次数过多/);
});

test('collectFetchBatch 已取消信号直接结束，不发起请求', async () => {
  const controller = new AbortController();
  controller.abort();
  const { events, texts } = await drain(['http://127.0.0.1:1/never'], {
    signal: controller.signal,
  });
  assert.equal(events.length, 0);
  assert.equal(texts.size, 0);
});
