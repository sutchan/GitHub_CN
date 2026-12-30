/**
 * 词典导入 / 补丁单测
 * @file scripts/collect-tests/dictionary-io.test.cjs
 * @description 锁定采集导出「待补译清单」不产出恒等伪译文、元数据不泄漏、
 *   已有译文不被恒等/占位值覆盖，以及扁平/数组格式兼容与原型键防御。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  parseImportedDictionary,
  buildDictionaryPatch,
  applyPatch,
} = require('../../src/lib/dictionary/dictionary-io.js');
const { UNTRANSLATED_PREFIX } = require('../../src/utils/entryRules.js');

test('采集导出包装格式缺译文时不产生伪词条且明确提示先补译', () => {
  const exportJson = JSON.stringify({
    exportedAt: '2026-12-30T00:00:00.000Z',
    total: 3,
    terms: [
      { text: 'Sign in', status: 'untranslated' },
      { text: 'Pull request', status: 'untranslated' },
      { text: 'Settings', status: 'translated' },
    ],
  });
  const res = parseImportedDictionary(exportJson);
  assert.equal(res.ok, false);
  assert.match(res.error, /待补译清单|补充译文/);
  assert.doesNotMatch(res.error, /Sign in|Pull request/);
});

test('采集导出仅消费 terms，exportedAt / total 元数据不泄漏为词条', () => {
  const exportJson = JSON.stringify({
    exportedAt: '2026-12-30T00:00:00.000Z',
    total: 3,
    terms: [
      { text: 'Sign in', status: 'untranslated', value: '登录' },
      { text: 'Pull request', status: 'untranslated' },
      null,
    ],
  });
  const res = parseImportedDictionary(exportJson);
  assert.equal(res.ok, true);
  assert.deepEqual(res.data, { 'Sign in': '登录' });
  assert.equal(res.count, 1);
  assert.equal(res.skipped, 2);
  assert.equal('exportedAt' in res.data, false);
  assert.equal('total' in res.data, false);
  assert.equal('terms' in res.data, false);
});

test('parseImportedDictionary 拒绝恒等译文与「待翻译: 」占位值', () => {
  const res = parseImportedDictionary(
    JSON.stringify({
      'Sign in': 'Sign in',
      'Pull request': `${UNTRANSLATED_PREFIX}Pull request`,
      Settings: '设置',
      '': '空键',
      'Bad value': { nested: true },
    }),
  );
  assert.equal(res.ok, true);
  assert.deepEqual(res.data, { Settings: '设置' });
  assert.equal(res.count, 1);
  assert.equal(res.skipped, 4);
});

test('扁平对象与 [{key,value}] 数组格式均兼容', () => {
  const flat = parseImportedDictionary(JSON.stringify({ 'Sign in': '登录', Settings: '设置' }));
  assert.equal(flat.ok, true);
  assert.deepEqual(flat.data, { 'Sign in': '登录', Settings: '设置' });

  const arr = parseImportedDictionary(
    JSON.stringify([
      { key: 'Sign in', value: '登录' },
      { key: 'Settings', value: '设置' },
    ]),
  );
  assert.equal(arr.ok, true);
  assert.deepEqual(arr.data, { 'Sign in': '登录', Settings: '设置' });
});

test('buildDictionaryPatch 与 applyPatch 拒绝恒等/占位值覆盖已译键', () => {
  const base = { 'Sign in': '登录', Settings: '设置' };
  const incoming = {
    'Sign in': 'Sign in',
    Settings: `${UNTRANSLATED_PREFIX}Settings`,
    'Pull request': 'Pull request',
    'New item': '新条目',
  };
  const patch = buildDictionaryPatch(base, incoming);
  assert.deepEqual(patch.updated, {});
  assert.deepEqual(patch.added, { 'New item': '新条目' });

  const applied = applyPatch(base, {
    added: { 'Bad new': 'Bad new' },
    updated: { 'Sign in': 'Sign in', Settings: `${UNTRANSLATED_PREFIX}Settings` },
  });
  assert.deepEqual(applied, { 'Sign in': '登录', Settings: '设置' });
});

test('原型键 __proto__ 不污染 Object.prototype 且不静默丢词条', () => {
  // 字面量 { __proto__: ... } 会改原型而非产生键，故直接用 JSON 文本构造原型键
  const payload = '{"__proto__":"原型","constructor":"构造器","Sign in":"登录"}';
  const res = parseImportedDictionary(payload);
  assert.equal(res.ok, true);
  assert.equal(Object.prototype.hasOwnProperty.call(res.data, '__proto__'), true);
  assert.equal(res.data.__proto__, '原型');
  assert.equal({}.__proto__, Object.prototype);

  const patch = buildDictionaryPatch({}, res.data);
  assert.equal(Object.prototype.hasOwnProperty.call(patch.added, '__proto__'), true);
  const applied = applyPatch({}, patch);
  assert.equal(applied.__proto__, '原型');
  assert.equal({}.__proto__, Object.prototype);
});
