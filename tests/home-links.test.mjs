/**
 * 首页顶部快捷入口回归测试
 * @file tests/home-links.test.mjs
 * @version 2.1.0
 * @description 校验首页顶部含「项目仓库」与「一键安装脚本」外链：
 *   链接地址指向 GitHub_CN 仓库与主分支构建产物、新窗口打开带 noopener noreferrer、
 *   仅在首页传入 Shell 的 topbarActions，其余页面不渲染；样式具备触控目标与对比度基线。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const COMPONENT = 'src/components/HomeQuickLinks.tsx';
const REPO_URL = 'https://github.com/sutchan/GitHub_CN';
const INSTALL_URL =
  'https://github.com/sutchan/GitHub_CN/raw/refs/heads/main/build/GitHub_zh-cn.user.js';

test('首页快捷入口组件包含项目仓库与一键安装脚本链接', () => {
  const src = fs.readFileSync(COMPONENT, 'utf8');
  assert.ok(src.includes(`'${REPO_URL}'`), '缺少项目仓库链接');
  assert.ok(src.includes(`'${INSTALL_URL}'`), '缺少一键安装脚本链接');
  assert.match(src, /href=\{REPO_URL\}/);
  assert.match(src, /href=\{INSTALL_URL\}/);
  assert.match(src, />\s*项目仓库\s*</);
  assert.match(src, />\s*一键安装脚本\s*</);
});

test('首页快捷入口外链新窗口打开并带 noopener noreferrer', () => {
  const src = fs.readFileSync(COMPONENT, 'utf8');
  const anchors = src.match(/<a\b[\s\S]*?<\/a>/g) || [];
  assert.equal(anchors.length, 2, '应仅有两个外链');
  for (const anchor of anchors) {
    assert.match(anchor, /target='_blank'/);
    assert.match(anchor, /rel='noopener noreferrer'/);
  }
});

test('仅首页通过 Shell 的 topbarActions 渲染快捷入口', () => {
  const page = fs.readFileSync('src/app/page.tsx', 'utf8');
  assert.match(page, /import HomeQuickLinks from '@\/components\/HomeQuickLinks'/);
  assert.match(page, /topbarActions=\{<HomeQuickLinks \/>\}/);

  const shell = fs.readFileSync('src/components/Shell.tsx', 'utf8');
  assert.match(shell, /topbarActions\?: ReactNode/);
  assert.match(shell, /\{topbarActions && <div className='topbar-actions'>/);

  const pagesDir = 'src/app';
  const pageFiles = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'page.tsx') pageFiles.push(full);
    }
  };
  walk(pagesDir);
  const using = pageFiles.filter((file) =>
    fs.readFileSync(file, 'utf8').includes('topbarActions='),
  );
  assert.deepEqual(using, ['src/app/page.tsx']);
});

test('快捷入口样式满足触控目标与对比度基线', () => {
  const css = fs.readFileSync('src/app/styles/layout.css', 'utf8');
  assert.match(css, /\.home-link\s*\{[^}]*min-height:\s*2\.25rem/);
  assert.match(css, /\.home-link-primary\s*\{[^}]*background:\s*var\(--brand-ink\)/);
  assert.match(css, /\.home-link-primary\s*\{[^}]*color:\s*#fff/);
  assert.match(css, /\.home-links\s*\{[^}]*flex-wrap:\s*wrap/);
});
