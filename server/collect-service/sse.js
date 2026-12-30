/**
 * 独立采集服务 SSE 响应封装
 * @file server/collect-service/sse.js
 * @description 将采集异步生成器包装为 SSE 响应；异常统一经 safeCollectorError 脱敏，
 *   原始异常只写服务端日志，不进入 data: 帧。
 */
import { safeCollectorError } from '../../src/lib/collect/collect-errors.js';

/**
 * 将采集异步生成器包装为 SSE 响应
 * @param {(req: import('express').Request, signal: AbortSignal) => AsyncGenerator<object>} handler
 * @returns {import('express').RequestHandler}
 */
export function createSseHandler(handler) {
  return async (req, res) => {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    const ac = new AbortController();
    // 监听响应对象的 close：IncomingMessage 的 close 只表示请求体读完，不是连接断开。
    // 正常写完响应时 writableEnded 已置位，不应误触发取消。
    res.on('close', () => {
      if (!res.writableEnded) ac.abort();
    });

    try {
      const generator = handler(req, ac.signal);
      for await (const event of generator) {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      }
    } catch (error) {
      res.write(`data: ${JSON.stringify(safeCollectorError('采集过程发生错误', error))}\n\n`);
    } finally {
      res.end();
    }
  };
}
