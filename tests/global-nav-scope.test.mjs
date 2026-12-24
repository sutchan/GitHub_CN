/**
 * 全局导航作用域回归测试
 * @file tests/global-nav-scope.test.mjs
 * @description 个人 / 组织页的横向 UnderlineNav 挂在全局 header 内，不在 main 中。
 *   v2 用单观察器覆盖整棵文档，这里锁定：① 导航常量仍可用于关键区域兜底；
 *   ② header 内导航、营销头、仓库 tab 都能被子树对账翻译；③ 多份同名导航全部生效。
 */
/* global document */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'https://github.com/sutchan',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.location = dom.window.location;
dom.window.HTMLElement.prototype.checkVisibility = function checkVisibility() {
  return !this.hasAttribute('hidden');
};

const { GLOBAL_NAVIGATION_SELECTORS } = await import('../src/userscript/config/selectors.js');
const { dictionaryManager } =
  await import('../src/userscript/translation-core/dictionaryManager.js');
const { reconcileSubtree } = await import('../src/userscript/translation-core/engine/index.js');

dictionaryManager.init();
after(() => dom.window.close());

test('全局导航选择器常量均为非空字符串', () => {
  assert.ok(GLOBAL_NAVIGATION_SELECTORS.length >= 4);
  for (const selector of GLOBAL_NAVIGATION_SELECTORS) {
    assert.equal(typeof selector, 'string');
    assert.ok(selector.trim().length > 0);
  }
});

test('header 内导航文案全部命中词典', () => {
  document.body.innerHTML = `
    <header class="GlobalNav appHeader__6OmbvL">
      <nav class="prc-UnderlineNav-UnderlineWrapper-GWONT" aria-label="Organization"><ul id="nav"></ul></nav>
    </header>
    <main>正文内容</main>
  `;
  const labels = [
    'Overview',
    'Repositories',
    'Projects',
    'Packages',
    'Teams',
    'People',
    'Insights',
    'Settings',
  ];
  const list = document.getElementById('nav');
  const spans = labels.map((label) => {
    const li = document.createElement('li');
    const anchor = document.createElement('a');
    anchor.innerHTML = '<span><svg></svg></span>';
    const text = document.createElement('span');
    text.textContent = label;
    anchor.appendChild(text);
    li.appendChild(anchor);
    list.appendChild(li);
    return text;
  });

  reconcileSubtree(document.querySelector('header'));

  const expected = ['概览', '仓库', '项目', '包', '团队', '人员', '洞察', '设置'];
  assert.deepEqual(
    spans.map((span) => span.textContent),
    expected,
  );
});

test('未登录态营销头与仓库 tab 栏都在可翻译范围内', () => {
  document.body.innerHTML = `
    <header class="root__q6pgdo HeaderMktg header-logged-out" role="banner" data-marketing-header="true">
      <nav><a href="/explore"><span>Explore</span></a><a href="/pricing"><span>Pricing</span></a></nav>
    </header>
    <div class="application-main"><main id="js-repo-pjax-container">
      <header data-component="SplitPageLayout.Header">
        <nav class="prc-components-UnderlineWrapper" aria-label="Repository"><ul><li><a><span>Code</span></a></li></ul></nav>
      </header>
      <div class="repository-content">正文</div>
    </main></div>
  `;

  const marketingHeader = document.querySelector('header.HeaderMktg');
  const repoNav = document.querySelector('nav[aria-label="Repository"]');
  const selectors = GLOBAL_NAVIGATION_SELECTORS.join(', ');
  assert.ok(marketingHeader.matches(selectors));
  assert.ok(repoNav.matches(selectors));

  reconcileSubtree(document.body);

  const texts = Array.from(document.querySelectorAll('header span')).map((el) => el.textContent);
  assert.deepEqual(texts, ['探索', '价格', '代码']);
});

test('桌面端 / 移动端两份同名导航全部翻译', () => {
  document.body.innerHTML = `
    <div class="UnderlineNav"><nav aria-label="User profile" class="UnderlineNav-body"><a><span>Overview</span></a></nav></div>
    <div class="UnderlineNav"><nav aria-label="User profile" class="UnderlineNav-body"><a><span>Repositories</span></a></nav></div>
  `;

  reconcileSubtree(document.body);

  const labels = Array.from(document.querySelectorAll('.UnderlineNav-body span')).map(
    (el) => el.textContent,
  );
  assert.deepEqual(labels, ['概览', '仓库']);
  const navLabels = Array.from(document.querySelectorAll('.UnderlineNav-body')).map((el) =>
    el.getAttribute('aria-label'),
  );
  assert.deepEqual(navLabels, ['用户资料', '用户资料']);
});
