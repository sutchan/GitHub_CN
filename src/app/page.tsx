/**
 * 词典采集工作台首页（采集工具）
 * @file src/app/page.tsx
 * @version 1.13.19
 * @date 2026-12-24
 * @description 服务端页面：真实功能应用（探针 / 采集 / 预览 / 实时中心），并声明首页级 SEO 元数据；
 *              页头右侧提供项目仓库与一键安装脚本入口（仅首页）。
 */

import type { Metadata } from 'next';
import Shell from '@/components/Shell';
import CollectorConsole from '@/components/CollectorConsole';
import HomeQuickLinks from '@/components/HomeQuickLinks';
import { createPageMetadata } from '@/lib/seo/page-metadata';

// 首页需按请求注入 CSP nonce（x-nonce），静态预渲染无法注入，故改为动态渲染
export const dynamic = 'force-dynamic';

export const metadata: Metadata = createPageMetadata({
  title: '词典采集工作台 · GitHub 中文',
  description:
    '粘贴文本或输入页面 URL，抓取 GitHub 界面词条并在线分析待翻译条目，沉淀中文本地化词典',
  path: '/',
});

export default function CollectorPage() {
  return (
    <Shell
      active='console'
      title='词典采集工作台'
      subtitle='从 GitHub 原生界面抓取 UI 词条，沉淀中文本地化词典'
      topbarActions={<HomeQuickLinks />}
    >
      <CollectorConsole />
    </Shell>
  );
}
