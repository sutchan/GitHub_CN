/**
 * 用户脚本装配根与配置面板交互回归测试
 * @file tests/userscript-integration.test.mjs
 * @version 1.17.3
 * @description 覆盖 lifecycle 的 init/start/cleanup 注入路径、配置持久化、浮动按钮与菜单注册。
 */
/* global document, window */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://github.com/',
  pretendToBeVisual: true,
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.localStorage = dom.window.localStorage;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;

const { CONFIG } = await import('../src/userscript/config/index.js');
const { lifecycleManager } = await import('../src/userscript/main/lifecycle.js');
const { translationCore } = await import('../src/userscript/translation-core/index.js');
const { pageMonitor } = await import('../src/userscript/page-monitor/index.js');
const { configUI, ConfigUI } = await import('../src/userscript/ui/configUI/index.js');
const { configStore } = await import('../src/userscript/ui/configUI/store.js');
const { configBootstrap, FLOATING_BUTTON_ID } =
  await import('../src/userscript/ui/configUI/bootstrap.js');
const { default: virtualDomManager } = await import('../src/userscript/core/virtualDom/index.js');

const originalUpdateCheck = CONFIG.updateCheck.enabled;
const originalMethods = {
  translate: translationCore.translate,
  translateCriticalElementsOnly: translationCore.translateCriticalElementsOnly,
  clearCache: translationCore.clearCache,
  init: translationCore.init,
  monitorInit: pageMonitor.init,
  monitorStop: pageMonitor.stop,
  setTranslateActions: pageMonitor.setTranslateActions,
  uiInit: configUI.init,
  uiCleanup: configUI.cleanup,
  setTranslateAction: configUI.setTranslateAction,
  lifecycleInit: lifecycleManager.init,
};

CONFIG.updateCheck.enabled = false;

after(() => {
  lifecycleManager.cleanup();
  translationCore.translate = originalMethods.translate;
  translationCore.translateCriticalElementsOnly = originalMethods.translateCriticalElementsOnly;
  translationCore.clearCache = originalMethods.clearCache;
  translationCore.init = originalMethods.init;
  pageMonitor.init = originalMethods.monitorInit;
  pageMonitor.stop = originalMethods.monitorStop;
  pageMonitor.setTranslateActions = originalMethods.setTranslateActions;
  configUI.init = originalMethods.uiInit;
  configUI.cleanup = originalMethods.uiCleanup;
  configUI.setTranslateAction = originalMethods.setTranslateAction;
  lifecycleManager.init = originalMethods.lifecycleInit;
  CONFIG.updateCheck.enabled = originalUpdateCheck;
  virtualDomManager.stopAutoCleanup();
  virtualDomManager.clear();
  delete globalThis.GM_registerMenuCommand;
  dom.window.close();
});

test('startScript 在 loading 阶段等待 DOMContentLoaded', () => {
  const calls = [];
  const descriptor = Object.getOwnPropertyDescriptor(document, 'readyState');
  Object.defineProperty(document, 'readyState', { configurable: true, value: 'loading' });
  lifecycleManager.init = () => calls.push('init');

  try {
    lifecycleManager.startScript();
    assert.deepEqual(calls, []);
    document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
    assert.deepEqual(calls, ['init']);
  } finally {
    lifecycleManager.init = originalMethods.lifecycleInit;
    if (descriptor) Object.defineProperty(document, 'readyState', descriptor);
    else delete document.readyState;
  }
});

test('startScript 在已就绪文档上直接初始化', () => {
  const calls = [];
  lifecycleManager.init = () => calls.push('init');
  try {
    lifecycleManager.startScript();
    assert.deepEqual(calls, ['init']);
  } finally {
    lifecycleManager.init = originalMethods.lifecycleInit;
  }
});

test('init 注入翻译动作并在 beforeunload 时清理资源', async () => {
  const calls = [];
  let actions = null;
  let uiAction = null;

  translationCore.init = () => calls.push('translation:init');
  translationCore.translate = async () => calls.push('translation:translate');
  translationCore.translateCriticalElementsOnly = () => calls.push('translation:critical');
  translationCore.clearCache = () => calls.push('translation:clearCache');
  pageMonitor.init = () => calls.push('monitor:init');
  pageMonitor.stop = () => calls.push('monitor:stop');
  pageMonitor.setTranslateActions = (next) => {
    actions = next;
  };
  configUI.init = () => calls.push('ui:init');
  configUI.cleanup = () => calls.push('ui:cleanup');
  configUI.setTranslateAction = (fn) => {
    uiAction = fn;
  };

  lifecycleManager.init();

  assert.ok(actions, '页面监控应收到翻译动作');
  await actions.translate([document.body]);
  actions.translateCriticalElementsOnly();
  assert.ok(uiAction, '配置面板应收到翻译动作');
  await uiAction();
  assert.ok(calls.includes('translation:init'));
  assert.ok(calls.includes('monitor:init'));
  assert.ok(calls.includes('ui:init'));
  assert.equal(calls.filter((name) => name === 'translation:translate').length, 3);

  window.dispatchEvent(new dom.window.Event('beforeunload'));
  assert.ok(calls.includes('monitor:stop'));
  assert.ok(calls.includes('translation:clearCache'));
  assert.ok(calls.includes('ui:cleanup'));
});

test('配置保存落到嵌套结构且可回读、合并、重置', () => {
  const settings = {
    debugMode: true,
    autoUpdate: false,
    enablePartialMatch: true,
    enableContentTranslation: false,
    enableTranslationCache: true,
    enableVirtualDom: false,
  };
  const payload = configStore.saveUserSettings(settings);

  assert.deepEqual(payload, {
    debugMode: true,
    updateCheck: { enabled: false },
    performance: {
      enablePartialMatch: true,
      enableContentTranslation: false,
      enableTranslationCache: true,
      enableVirtualDom: false,
    },
  });
  assert.deepEqual(configStore.loadUserSettings(), payload);

  const target = { performance: { enablePartialMatch: false } };
  configStore.mergeUserConfig(target, payload);
  assert.equal(target.performance.enablePartialMatch, true);
  assert.equal(target.updateCheck.enabled, false);

  configStore.resetUserSettings();
  assert.deepEqual(configStore.loadUserSettings(), {});
});

test('浮动按钮幂等创建、可移除，菜单命令注册两条', () => {
  const commands = [];
  globalThis.GM_registerMenuCommand = (name) => commands.push(name);
  configBootstrap.registerMenuCommands({ open() {}, translate() {} });
  assert.deepEqual(commands, ['打开配置面板', '立即翻译页面']);

  let clicked = 0;
  const button = configBootstrap.createFloatingButton(() => {
    clicked += 1;
  });
  assert.equal(button.id, FLOATING_BUTTON_ID);
  assert.equal(button.getAttribute('aria-label'), '打开 GitHub 中文翻译设置');
  assert.equal(button.type, 'button');
  assert.equal(
    configBootstrap.createFloatingButton(() => {}),
    button,
    '重复创建应返回同一节点',
  );

  button.click();
  assert.equal(clicked, 1);
  configBootstrap.removeFloatingButton();
  assert.equal(document.getElementById(FLOATING_BUTTON_ID), null);
});

test('ConfigUI 注入动作时拒绝非函数并保留有效函数', () => {
  const ui = new ConfigUI();
  ui.setTranslateAction(null);
  assert.equal(ui.translateAction, null);
  const action = () => Promise.resolve();
  ui.setTranslateAction(action);
  assert.equal(ui.translateAction, action);
});
