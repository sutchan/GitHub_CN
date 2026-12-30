/**
 * 钉扎公网 IP 的 HTTP(S) 请求（Node 内置模块，无新增依赖）
 * @file src/lib/collect/fetch-pinned.js
 * @version 2.6.0
 * @description 使用 node:http / node:https 的 lookup 回调把连接直接绑定到已校验的公网 IP，
 *   杜绝「校验后重新解析 DNS」造成的 DNS rebinding；同时保留 TLS SNI 与证书校验
 *   （servername 仍为原始主机名），并关闭连接复用避免复用指向其他 IP 的 socket。
 */
import http from 'node:http';
import https from 'node:https';
import { isIP } from 'node:net';
import { Readable } from 'node:stream';

/**
 * 请求单跳页面并返回与 fetch 兼容的最小响应对象
 * @param {string} url - 已通过 resolveAndGuardUrl 校验的目标 URL
 * @param {{ headers?: Record<string, string>, signal?: AbortSignal, pinnedAddress?: string }} [options]
 * @returns {Promise<{ status: number, ok: boolean, headers: Headers, body: ReadableStream }>}
 */
export function pinnedFetch(url, { headers, signal, pinnedAddress } = {}) {
  return new Promise((resolve, reject) => {
    if (typeof pinnedAddress !== 'string' || isIP(pinnedAddress) === 0) {
      // 无法可靠钉扎时必须 fail-closed，不能退化为让运行时自行解析 DNS
      reject(new Error('缺少可钉扎的公网 IP，已拒绝出网'));
      return;
    }
    const parsed = new URL(url);
    const isHttps = parsed.protocol === 'https:';
    const transport = isHttps ? https : http;
    const family = isIP(pinnedAddress);
    const req = transport.request(
      parsed,
      {
        method: 'GET',
        headers,
        agent: false,
        // Node 26 的 autoSelectFamily 可能以 { all: true } 调用 lookup，需返回数组形式
        lookup: (_hostname, options, cb) => {
          if (options?.all) cb(null, [{ address: pinnedAddress, family }]);
          else cb(null, pinnedAddress, family);
        },
        ...(isHttps ? { servername: parsed.hostname } : {}),
        ...(signal ? { signal } : {}),
      },
      (res) => {
        const status = res.statusCode ?? 0;
        resolve({
          status,
          ok: status >= 200 && status < 300,
          headers: new Headers(res.headers),
          body: Readable.toWeb(res),
        });
      },
    );
    req.on('error', reject);
    req.end();
  });
}
