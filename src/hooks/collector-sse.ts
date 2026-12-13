/**
 * SSE 事件流解析（纯函数，无 React 依赖）
 * @file src/hooks/collector-sse.ts
 * @version 1.11.6
 * @description 将 `fetch` 响应体解析为 `StreamEvent` 并回调，便于单测与复用
 */

import type { StreamEvent } from './collector-types';

/**
 * 读取并解析 SSE 流
 * @param response - fetch 响应
 * @param onEvent - 成功解析单条事件时回调
 * @param onError - 遇到异常状态或解析失败时回调
 */
export async function readSseStream(
  response: Response,
  onEvent: (event: StreamEvent) => void,
  onError: (message: string) => void,
): Promise<void> {
  if (!response.ok || !response.body) {
    onError(`服务端返回异常状态: ${response.status}`);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  /** 解析单条 SSE chunk（去掉 `data: ` 前缀后 JSON.parse），解析失败回调 onError */
  const consumeChunk = (chunk: string) => {
    if (!chunk.startsWith('data: ')) return;
    try {
      onEvent(JSON.parse(chunk.slice(6)) as StreamEvent);
    } catch {
      onError('收到无法解析的事件流数据');
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() ?? '';
      chunks.forEach(consumeChunk);
    }
    // 末条事件可能缺尾部分隔符：循环结束后仍残留 buffer 时按单条事件解析，避免丢失
    if (buffer.trim()) consumeChunk(buffer);
  } catch {
    onError('事件流读取中断');
  } finally {
    // 无论正常结束、解析异常还是中断，释放读取器，避免响应体流被长期占用
    reader.cancel().catch(() => undefined);
  }
}
