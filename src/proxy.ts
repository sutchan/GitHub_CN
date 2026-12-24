/**
 * 全局 Proxy（Next.js 16 起取代 middleware 约定）
 * 为所有响应附加基础安全响应头，含基于 nonce 的 Content-Security-Policy
 * @file src/proxy.ts
 * @version 1.13.29
 * @date 2026-12-24
 * @description 帧嵌套策略统一由 CSP frame-ancestors 控制；不再下发与之冲突的
 *   X-Frame-Options: SAMEORIGIN（浏览器同时存在两者时会拒绝可信预览容器嵌入）。
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * 构建内容安全策略
 * - `script-src` 采用 `'self'` + `nonce`：同源 Next chunk 由 `'self'` 放行（静态预渲染页面无法
 *   经 `x-nonce` 注入 nonce），内联脚本须匹配 nonce；不启用 `strict-dynamic`，因为它会忽略
 *   `'self'`，导致静态页全部客户端 chunk 被 CSP 阻断
 * - `style-src` 需 `'unsafe-inline'`：自包含 CSS 与框架注入的内联样式依赖它
 * - `frame-ancestors` 允许 `'self'` 与 Google Cloud / AI Studio 预览容器（避免 iFrame 嵌入白屏）
 * @param nonce - 本次请求的随机 nonce（base64url 安全）
 * @returns 可直接写入响应头的 CSP 字符串
 */
function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.google-analytics.com",
    "font-src 'self' data:",
    "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self' https://*.google.com https://*.run.app",
    'upgrade-insecure-requests',
  ].join('; ');
}

export function proxy(request: NextRequest) {
  // 生成 128-bit 随机 nonce（UUID 去横线，符合 Next 内置脚本 nonce 注入约定）
  const nonce = crypto.randomUUID().replace(/-/g, '');
  const csp = buildCsp(nonce);

  // 写入 x-nonce 请求头：动态渲染页面与 GoogleAnalytics 内联脚本据此注入匹配 nonce
  // 2026-12-24 浏览器实测：静态预渲染首页的 18 个 Next chunk 无 nonce，移除 strict-dynamic 后由 'self' 正常加载
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  response.headers.set('Content-Security-Policy', csp);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  // 帧嵌套白名单由 CSP frame-ancestors 统一声明（X-Frame-Options 无法表达多来源白名单，
  // 同时下发 SAMEORIGIN 会覆盖并拒绝可信预览容器，故不再设置）
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-DNS-Prefetch-Control', 'off');

  return response;
}

export const config = {
  // 跳过 Next 内部静态资源与图片优化
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
