/**
 * 全局导航回写触发回归测试
 * @file tests/global-nav-trigger.test.mjs
 * @description 仓库页顶部 tab（代码 / 问题 / 拉取请求 / …）被 React 回写英文后，必须能
 *   独立触发重译：① 导航文案的小范围回写不能被「大批量变更的加权阈值」吞掉；
 *   ② 脚本自身写入的中文不能反过来触发自己（自激）；③ 未登录态的营销头顶栏
 *   （header.HeaderMktg / data-marketing-header）也要进入观察与增量作用域。
 */
/* global document */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'https://github.com/sutchan/demo',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.location = dom.window.location;
dom.window.HTMLElement.prototype.checkVisibility = function checkVisibility() {
  return !this.hasAttribute('hidden');
};

const { isGlobalNavContentMutation } =
  await import('../src/userscript/page-monitor/domObserver/globalNavRoot.js');
const { shouldTriggerTranslation } =
  await import('../src/userscript/page-monitor/domObserver/trigger.js');

const LABELS = ['Code', 'Issues', 'Pull requests', 'Actions', 'Projects', 'Wiki', 'Insights'];

/** 观察器配置：与生产一致，便于直接拿真实 MutationRecord 判定 */
const OBSERVE_OPTIONS = {
  childList: true,
  characterData: true,
  characterDataOldValue: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['id', 'class', 'href', 'title'],
};

/**
 * 搭建仓库页结构：全局头 + 仓库 tab + 正文
 * @returns {{header: Element, nav: Element, spans: Element[], content: Element, main: Element}}
 */
function buildRepositoryPage() {
  document.body.innerHTML = `
    <header class="GlobalNav appHeader__6OmbvL"><nav class="prc-components-UnderlineWrapper" aria-label="Repository"><ul id="repo-nav"></ul></nav></header>
    <div class="application-main"><main id="js-repo-pjax-container"><div class="repository-content" id="repo-content"></div></main></div>
  `;
  const list = document.getElementById('repo-nav');
  const spans = LABELS.map((label) => {
    const li = document.createElement('li');
    const anchor = document.createElement('a');
    const icon = document.createElement('span');
    icon.appendChild(document.createElement('svg'));
    const span = document.createElement('span');
    span.setAttribute('data-component', 'text');
    span.setAttribute('data-content', label);
    span.textContent = '中文占位';
    anchor.appendChild(icon);
    anchor.appendChild(span);
    li.appendChild(anchor);
    list.appendChild(li);
    return span;
  });
  return {
    header: document.querySelector('header.GlobalNav'),
    nav: document.querySelector('nav[aria-label="Repository"]'),
    spans,
    content: document.getElementById('repo-content'),
    main: document.getElementById('js-repo-pjax-container'),
  };
}

/**
 * 收集一段同步 DOM 操作产生的变更记录
 * @param {Element[]} roots - 观察目标
 * @param {() => void} mutate - 触发变更的操作
 * @returns {Promise<MutationRecord[]>} 变更记录
 */
async function collectMutations(roots, mutate) {
  const records = [];
  const observer = new dom.window.MutationObserver((batch) => records.push(...batch));
  roots.forEach((root) => observer.observe(root, OBSERVE_OPTIONS));
  mutate();
  await new Promise((resolve) => setTimeout(resolve, 50));
  observer.disconnect();
  return records;
}

after(() => {
  dom.window.close();
});

test('导航内英文回写命中专用触发通道', async () => {
  const { header, main, spans } = buildRepositoryPage();
  const records = await collectMutations([header, main], () => {
    spans.forEach((span, index) => {
      span.firstChild.nodeValue = LABELS[index];
    });
  });

  assert.ok(records.length > 0, '应产生变更记录');
  assert.equal(isGlobalNavContentMutation(records), true);
});

test('脚本自身写入的中文不会自激触发', async () => {
  const { header, main, spans } = buildRepositoryPage();
  const records = await collectMutations([header, main], () => {
    spans.forEach((span, index) => {
      span.firstChild.nodeValue = `译文${index}`;
    });
  });

  assert.equal(isGlobalNavContentMutation(records), false);
});

test('导航外的英文变更不占用专用触发通道', async () => {
  const { header, main, content } = buildRepositoryPage();
  const records = await collectMutations([header, main], () => {
    const paragraph = document.createElement('p');
    paragraph.textContent = 'Loading repository data';
    content.appendChild(paragraph);
  });

  assert.equal(isGlobalNavContentMutation(records), false);
});

test('大批量重渲染把导航回写挤出阈值窗口时，专用通道仍能触发', async () => {
  const { header, main, spans, content } = buildRepositoryPage();
  const records = await collectMutations([header, main], () => {
    // 模拟 React 重渲染：大量属性变更 + 骨架节点增删（无文本）
    for (let i = 0; i < 60; i += 1) {
      const block = document.createElement('div');
      content.appendChild(block);
      block.className = `skeleton-${i}`;
      block.remove();
    }
    // 导航文案回写排在整批记录的末尾
    spans.forEach((span, index) => {
      span.firstChild.nodeValue = LABELS[index];
    });
  });

  assert.ok(records.length > 50, `噪音记录应超过阈值检查窗口，实际 ${records.length}`);
  const windowedRecords = records.slice(0, 50);
  assert.equal(
    shouldTriggerTranslation(windowedRecords),
    false,
    '前置窗口里的无关变更不应触发（回归基线：这正是导航卡英文的原因）',
  );
  assert.equal(isGlobalNavContentMutation(records), true, '专用通道必须兜住这次导航回写');
});

test('跨微任务分批投递的变更累积后仍能识别导航回写', async () => {
  const { header, main, spans, content } = buildRepositoryPage();
  const batches = [];
  const observer = new dom.window.MutationObserver((batch) => batches.push(batch));
  observer.observe(header, OBSERVE_OPTIONS);
  observer.observe(main, OBSERVE_OPTIONS);

  // 第一批：正文噪音
  const noise = document.createElement('div');
  content.appendChild(noise);
  await new Promise((resolve) => setTimeout(resolve, 20));
  // 第二批：导航回写
  spans.forEach((span, index) => {
    span.firstChild.nodeValue = LABELS[index];
  });
  await new Promise((resolve) => setTimeout(resolve, 20));
  observer.disconnect();

  assert.equal(batches.length, 2, '应分两批投递');
  assert.equal(isGlobalNavContentMutation(batches[1]), true, '单看最后一批也能识别');
  const merged = batches.flat();
  assert.equal(isGlobalNavContentMutation(merged), true, '累积后同样识别');
});
