/**
 * 首页顶部快捷入口
 * @file src/components/HomeQuickLinks.tsx
 * @version 2.1.0
 * @date 2026-12-24
 * @author Sut
 * @description 服务端组件：仅首页顶部展示「项目仓库」与「一键安装脚本」两个外链；
 *              外链新窗口打开并带 noopener noreferrer，避免第三方页面取得 opener。
 */

const REPO_URL = 'https://github.com/sutchan/GitHub_CN';
const INSTALL_URL =
  'https://github.com/sutchan/GitHub_CN/raw/refs/heads/main/build/GitHub_zh-cn.user.js';

export default function HomeQuickLinks() {
  return (
    <nav id='home-quick-links' className='home-links' aria-label='项目仓库与一键安装脚本'>
      <a
        id='home-repo-link'
        className='home-link'
        href={REPO_URL}
        target='_blank'
        rel='noopener noreferrer'
      >
        项目仓库
      </a>
      <a
        id='home-install-link'
        className='home-link home-link-primary'
        href={INSTALL_URL}
        target='_blank'
        rel='noopener noreferrer'
      >
        一键安装脚本
      </a>
    </nav>
  );
}
