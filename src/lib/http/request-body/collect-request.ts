/**
 * 采集类 Route Handler 公共前置处理
 * @file src/lib/http/request-body/collect-request.ts
 * @version 1.17.2
 * @date 2026-12-16
 * @description 统一 `/api/collect` 与 `/api/batch-collect` 的鉴权、限流读体与 JSON 解析，
 *   消除两路由的重复样板；解析后的目标值由调用方经 select 回调提取，解构异常同样归入
 *   「请求体不是合法的 JSON」，保持原行为不变。
 */
import type { NextRequest } from 'next/server';
import { checkApiAccess } from '@/lib/http/api-guard';
import { MAX_COLLECT_BODY_BYTES, readLimitedBody } from '@/lib/http/request-body/limit';

/** 构造统一 JSON 错误响应（避免每个路由重复 Response 样板） */
export function jsonError(error: string, status: number): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

type Prepared<T> = { ok: true; raw: string; value: T } | { ok: false; response: Response };

/**
 * 采集请求公共前置：鉴权 → 限流读体 → JSON 解析 → 提取目标值
 * @param req - Next 请求
 * @param select - 从已解析 body 中提取本路由所需的值；解构抛错时归入 JSON 解析失败
 * @returns 成功含原始字符串（供代理转发）与目标值；失败含已构造好的错误 Response
 */
export async function prepareCollectBody<T>(
  req: NextRequest,
  select: (body: unknown) => T,
): Promise<Prepared<T>> {
  const denied = checkApiAccess(req);
  if (denied) return { ok: false, response: denied };

  // 请求体只读一次：原始字符串供代理转发，解析结果供本地回退
  const limited = await readLimitedBody(req, MAX_COLLECT_BODY_BYTES);
  if (!limited.ok) {
    return { ok: false, response: jsonError(limited.error, limited.status) };
  }

  const raw = limited.text;
  try {
    return { ok: true, raw, value: select(JSON.parse(raw)) };
  } catch {
    return { ok: false, response: jsonError('请求体不是合法的 JSON', 400) };
  }
}
