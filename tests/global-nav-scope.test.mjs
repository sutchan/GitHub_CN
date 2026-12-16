/**
 * 全局导航作用域回归测试
 * @file tests/global-nav-scope.test.mjs
 * @description 个人 / 组织页的横向 UnderlineNav（Overview / Repositories / Projects /
 *   Packages / Teams / People / Insights / Settings）挂在全局 header 内，位于 main 与
 *   正文关键区域之外。回归锁定：① 关键区域收集必须纳入 header 导航容器；② 观察器全局
 *   导航选择器能命中真实结构；③ header 内导航文本 span 进入候选并命中词典翻译。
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
const { pageAnalyzer } = await import('../src/userscript/page-monitor/pageAnalyzer.js');
const { dictionaryManager } =
  await import('../src/userscript/translation-core/dictionaryManager.js');
const { elementTranslator } =
  await import('../src/userscript/translation-core/elementTranslator/index.js');
const { elementSelector } = await import('../src/userscript/translation-core/elementSelector.js');
const virtualDomManager = (await import('../src/userscript/core/virtualDom/index.js')).default;

dictionaryManager.init();

function buildNav() {
  const header = document.createElement('header');
  header.className = 'GlobalNav appHeader__6OmbvL prc-Stack-Stack-UQ9k6';

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Organization');
  nav.className = 'prc-UnderlineNav-UnderlineWrapper-GWONT LocalNavigation__QHRW7C';

  const items = [
    'Overview',
    'Repositories',
    'Projects',
    'Packages',
    'Teams',
    'People',
    'Insights',
    'Settings',
  ];
  const spans = [];
  for (const label of items) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.className = 'prc-components-UnderlineItem-7fP-n';
    const icon = document.createElement('span');
    icon.appendChild(document.createElement('svg'));
    const text = document.createElement('span');
    text.textContent = label;
    spans.push({ label, el: text });
    a.appendChild(icon);
    a.appendChild(text);
    li.appendChild(a);
    nav.appendChild(li);
  }
  header.appendChild(nav);

  const main = document.createElement('main');
  main.textContent = '正文内容';
  document.body.appendChild(header);
  document.body.appendChild(main);

  return { header, nav, spans };
}

after(() => {
  virtualDomManager.stopAutoCleanup();
  virtualDomManager.clear();
  dom.window.close();
});

test('全局导航选择器常量均为非空字符串', () => {
  assert.ok(GLOBAL_NAVIGATION_SELECTORS.length >= 4);
  for (const sel of GLOBAL_NAVIGATION_SELECTORS) {
    assert.equal(typeof sel, 'string');
    assert.ok(sel.trim().length > 0);
  }
});

test('关键区域收集纳入 header 内导航容器（不被 main 作用域排除）', () => {
  const { header, nav } = buildNav();
  const keyAreas = pageAnalyzer.identifyKeyTranslationAreas();
  assert.ok(keyAreas.includes(header), '全局 header 应进入增量翻译关键区域');
  assert.ok(keyAreas.includes(nav), 'UnderlineNav 容器应进入增量翻译关键区域');
});

test('header 内导航文本 span 进入候选并命中词典翻译', () => {
  const { spans } = buildNav();
  for (const { el } of spans) {
    const candidates = elementSelector.getElementsToTranslate(el.parentElement);
    assert.ok(candidates.includes(el), `${el.textContent} 文本 span 应进入候选`);
    const ok = elementTranslator.translateElement(el);
    assert.ok(ok, `${el.textContent} 应翻译成功`);
  }
  const expected = {
    Overview: '概览',
    Repositories: '仓库',
    Projects: '项目',
    Packages: '包',
    Teams: '团队',
    People: '人员',
    Insights: '洞察',
    Settings: '设置',
  };
  for (const { label, el } of spans) {
    assert.equal(el.textContent, expected[label]);
  }
});

test('营销头顶栏与仓库 tab 栏均进入观察选择器与增量作用域', () => {
  document.body.innerHTML = `
    <header class="root__q6pgdo HeaderMktg header-logged-out" role="banner" data-marketing-header="true">
      <nav><a href="/features">Products</a><a href="/pricing">Pricing</a></nav>
    </header>
    <div class="application-main"><main id="js-repo-pjax-container">
      <header data-component="SplitPageLayout.Header">
        <nav class="prc-components-UnderlineWrapper" aria-label="Repository"><ul><li>Code</li></ul></nav>
      </header>
      <div class="repository-content">正文</div>
    </main></div>
  `;

  const marketingHeader = document.querySelector('header.HeaderMktg');
  const repoNav = document.querySelector('nav[aria-label="Repository"]');
  assert.ok(marketingHeader, '测试结构应包含营销头');
  assert.ok(repoNav, '测试结构应包含仓库 tab 栏');

  const selectors = GLOBAL_NAVIGATION_SELECTORS.join(', ');
  assert.ok(marketingHeader.matches(selectors), '营销头应被全局导航选择器命中');
  assert.ok(repoNav.matches(selectors), '仓库 tab 栏应被全局导航选择器命中');

  const keyAreas = pageAnalyzer.identifyKeyTranslationAreas();
  assert.ok(keyAreas.includes(marketingHeader), '营销头应进入增量翻译关键区域');
  assert.ok(keyAreas.includes(repoNav), '仓库 tab 栏应进入增量翻译关键区域');
});

test('同一选择器命中多份导航时全部纳入并全部补绑观察', async () => {
  const { ensureGlobalNavObserved, resetGlobalNavObserved } =
    await import('../src/userscript/page-monitor/domObserver/globalNavRoot.js');
  document.body.innerHTML = `
    <div class="UnderlineNav"><nav aria-label="User profile" class="UnderlineNav-body"><a>Overview</a></nav></div>
    <div class="UnderlineNav"><nav aria-label="User profile" class="UnderlineNav-body"><a>Repositories</a></nav></div>
  `;
  const navs = Array.from(document.querySelectorAll('nav[aria-label="User profile"]'));
  assert.equal(navs.length, 2, '测试结构应包含桌面端 / 移动端两份导航');

  const keyAreas = pageAnalyzer.identifyKeyTranslationAreas();
  navs.forEach((nav) => {
    assert.ok(keyAreas.includes(nav), '两份导航副本都应进入增量翻译关键区域');
  });

  const observed = [];
  resetGlobalNavObserved();
  const newlyBound = ensureGlobalNavObserved({ observe: (node) => observed.push(node) }, {});
  assert.equal(newlyBound, true);
  navs.forEach((nav) => {
    assert.ok(observed.includes(nav), '两份导航副本都应被补绑观察');
  });
  resetGlobalNavObserved();
});
