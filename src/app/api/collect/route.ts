/**
 * 文本采集 SSE 接口
 * @file src/app/api/collect/route.ts
 * @version 1.17.2
 * @date 2026-12-16
 * @description POST /api/collect：鉴权后读取并校验一次请求体；配置 COLLECT_SERVICE_URL
 *   时代理独立采集服务的 SSE 流，代理不可用时用已解析数据回退本地采集（默认行为不变）。
 */
import { NextRequest } from 'next/server';
import { processRawData } from '@/lib/collect/collector-logic';
import { createSseResponse } from '@/lib/http/sse-stream';
import { proxyCollectRequest } from '@/lib/collect/collect-service-client';
import { jsonError, prepareCollectBody } from '@/lib/http/request-body/collect-request';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const prepared = await prepareCollectBody(req, (body) => {
    const { data } = body as { data?: unknown };
    return data;
  });
  if (!prepared.ok) return prepared.response;
  const { raw, value: data } = prepared;

  if (typeof data !== 'string' || data.length === 0) {
    return jsonError('没有提供数据', 400);
  }

  // W5 解耦：配置了独立采集服务时代理其 SSE 流；返回 null 则回退本地采集
  const proxied = await proxyCollectRequest({ body: raw, signal: req.signal }, 'collect');
  if (proxied) return proxied;

  return createSseResponse(req, (signal) => processRawData(data as string, { signal }));
}
