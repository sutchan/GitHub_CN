/**
 * Web App Manifest
 * @file src/app/manifest.ts
 * @version 1.18.0
 * @description 输出 /manifest.webmanifest，供浏览器识别站点名称、主题色与图标。
 */

import type { MetadataRoute } from 'next';
import { SITE_DESCRIPTION, SITE_TITLE } from '@/lib/seo/site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_TITLE,
    short_name: 'GitHub 中文',
    description: SITE_DESCRIPTION,
    lang: 'zh-CN',
    start_url: '/',
    display: 'standalone',
    background_color: '#f6f8fa',
    theme_color: '#2ea44f',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
