/**
 * 全局布局
 * @file src/app/layout.tsx
 * @version 1.13.29
 * @date 2026-12-24
 * @author Sut
 * @description 加载 Tailwind 入口与 src/app/styles 下的自包含样式模块（经 Next 打包，不再依赖 public 静态目录），提供全站元数据
 */

import type { Metadata } from 'next';
import './globals.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/footer.css';
import './styles/topnav.css';
import './styles/cards.css';
import './styles/cards-data-center.css';
import './styles/cards-probe.css';
import './styles/buttons.css';
import './styles/code.css';
import './styles/terms.css';
import './styles/progress.css';
import './styles/terminal.css';
import './styles/toast.css';
import './styles/showcase.css';
import './styles/coverage.css';
import './styles/dictionary.css';
import './styles/dictionary-manage.css';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from '@/lib/seo/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: '/',
  },
  twitter: {
    card: 'summary',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='zh-CN' id='app-root'>
      <body id='app-body'>
        <GoogleAnalytics />
        {children}
      </body>
    </html>
  );
}
