// Google Analytics 4（GA4）接线（严格 CSP 站点）：衡量 ID 取自构建期环境变量
// NEXT_PUBLIC_GA_MEASUREMENT_ID；内联脚本沿用 middleware 下发的 x-nonce，保证 CSP 放行。
import Script from 'next/script';
import { headers } from 'next/headers';

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const GA_ID_PATTERN = /^G-[A-Z0-9-]+$/;

export default async function GoogleAnalytics() {
  if (process.env.NODE_ENV !== 'production') return null;
  if (!GA_MEASUREMENT_ID || !GA_ID_PATTERN.test(GA_MEASUREMENT_ID)) return null;

  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return (
    <>
      <Script
        id='ga4-src'
        nonce={nonce}
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy='afterInteractive'
      />
      <Script id='ga4-init' nonce={nonce} strategy='afterInteractive'>
        {`window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', '${GA_MEASUREMENT_ID}', { anonymize_ip: true });`}
      </Script>
    </>
  );
}
