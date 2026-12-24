/**
 * 页面级 SEO 元数据工厂
 * @file src/lib/seo/page-metadata.ts
 * @version 1.18.0
 * @description 为每个路由生成独立的 title / description / canonical / Open Graph / Twitter Card，
 *   避免子页面仅覆盖 title 导致分享卡片沿用首页标题与描述。
 */

import type { Metadata } from 'next';
import { SITE_NAME, SITE_URL } from './site';

/** 页面元数据入参 */
export interface PageMetadataInput {
  /** 页面完整标题（含站点后缀） */
  title: string;
  /** 页面描述，用于搜索摘要与社交分享卡片 */
  description: string;
  /** 站内路径，作为 canonical 与分享链接（如 `/overview`） */
  path: string;
}

/**
 * 生成页面级元数据
 * @param input - 标题、描述与站内路径
 * @returns 可直接导出为 Next.js 页面 `metadata` 的对象
 */
export function createPageMetadata({ title, description, path }: PageMetadataInput): Metadata {
  const url = new URL(path, SITE_URL).toString();
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'zh_CN',
      siteName: SITE_NAME,
      title,
      description,
      url,
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  };
}
