/**
 * 站点基础常量
 * @file src/lib/seo/site.ts
 * @version 1.18.0
 * @description 站点地址与名称的唯一来源，供 layout / metadata / robots / sitemap / manifest 复用，
 *   避免同一兜底地址在多处各写一份而漂移。
 */

/** 站点基础地址（可由 NEXT_PUBLIC_SITE_URL 覆盖，用于生成绝对 URL） */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://github.appti.cn';

/** 站点名称（Open Graph siteName） */
export const SITE_NAME = 'GitHub Chinese 简体中文';

/** 首页标题 */
export const SITE_TITLE = '词典采集工作台 · GitHub 中文';

/** 首页描述（同时作为未单独声明描述页面的兜底） */
export const SITE_DESCRIPTION = '从 GitHub 原生界面抓取 UI 词条，沉淀中文本地化词典';
