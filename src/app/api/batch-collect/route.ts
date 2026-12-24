/**
 * 批量 URL 采集 SSE 接口
 * @file src/app/api/batch-collect/route.ts
 * @version 1.17.2
 * @date 2026-12-16
 * @description POST /api/batch-collect：鉴权后读取并校验一次请求体；配置 COLLECT_SERVICE_URL
 *   时代理独立采集服务的 SSE 流，代理不可用时用已解析 URL 回退本地采集（默认行为不变）。
 *   T18：请求体可选携带 cookies 字段（登录态 cookie）以抓取私有页。
 */
import { NextRequest } from 'next/server';
import { collectFromUrls, type CookieInput } from '@/lib/collect/collector-logic';
import { extractUrls } from '@/lib/http/request-body';
import { createSseResponse } from '@/lib/http/sse-stream';
import { proxyCollectRequest } from '@/lib/collect/collect-service-client';
import { jsonError, prepareCollectBody } from '@/lib/http/request-body/collect-request';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const prepared = await prepareCollectBody(req, (body) => body);
  if (!prepared.ok) return prepared.response;
  const { raw, value: body } = prepared;

  const parsed = extractUrls(body);
  if (!parsed.ok) {
    return jsonError(parsed.error, 400);
  }

  // T18：可选登录态 cookie（数组），用于抓取需鉴权的私有页；非数组则忽略
  const cookiesRaw = (body as { cookies?: unknown } | null)?.cookies;
  const cookies = Array.isArray(cookiesRaw) ? (cookiesRaw as CookieInput[]) : undefined;

  // W5 解耦：配置了独立采集服务时代理其 SSE 流；返回 null 则回退本地采集
  const proxied = await proxyCollectRequest({ body: raw, signal: req.signal }, 'batch-collect');
  if (proxied) return proxied;

  return createSseResponse(req, (signal) => collectFromUrls(parsed.urls, { signal, cookies }));
}
