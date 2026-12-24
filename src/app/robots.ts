/**
 * 站点抓取规则
 * @file src/app/robots.ts
 * @version 1.13.33
 * @description 为公开站点提供 robots 规则与 sitemap 索引
 */

import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo/site';

export default function robots(): MetadataRoute.Robots {
  const base = SITE_URL;
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${base}/sitemap.xml`,
  };
}
