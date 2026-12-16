/**
 * 通用工具与数据脱敏边界测试
 * @file tests/utils-safety.test.mjs
 * @version 1.17.3
 * @description 覆盖安全 JSON、正则风险识别、错误消息脱敏、混淆往返与词典统计。
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { safeJSONParse, safeJSONStringify } from '../src/utils/string/json.js';
import { escapeRegExp, isSafeRegex, safeRegExp } from '../src/utils/string/regex.js';
import { sanitizeErrorMessage } from '../src/utils/string/security.js';
import { obfuscateData, deobfuscateData, sha256Hash } from '../src/utils/securityUtils.js';
import { DictionaryStats } from '../src/utils/tools/dictionaryStats.js';
import { debounce, delay } from '../src/utils/functionUtils.js';

if (!globalThis.crypto) globalThis.crypto = webcrypto;
const originalWarn = console.warn;
after(() => {
  console.warn = originalWarn;
});

test('安全 JSON 解析与序列化对非法输入返回默认值', () => {
  console.warn = () => {};
  assert.deepEqual(safeJSONParse('{"a":1}', {}), { a: 1 });
  assert.deepEqual(safeJSONParse('not-json', { fallback: true }), { fallback: true });
  assert.equal(safeJSONStringify({ a: 1 }), '{"a":1}');
  assert.equal(safeJSONStringify(BigInt(1), '{}'), '{}');
});

test('正则工具转义特殊字符并拒绝嵌套量词与超长模式', () => {
  console.warn = () => {};
  assert.equal(escapeRegExp('a+b(c)'), 'a\\+b\\(c\\)');
  assert.equal(isSafeRegex('abc'), true);
  assert.equal(isSafeRegex('(a+)+'), false);
  assert.equal(isSafeRegex('a'.repeat(101)), false);
  assert.equal(isSafeRegex('a*b*c*d*e*f*'), false);
  assert.equal(safeRegExp('['), null);
  assert.ok(safeRegExp('^abc$') instanceof RegExp);
});

test('错误消息脱敏隐藏令牌、路径位置并限制长度', () => {
  const message = sanitizeErrorMessage(
    'failed at /workspace/src/a.js:12:3 token = "abcdefghijklmnopqrstuvwxyz"',
  );
  assert.equal(message.includes('/workspace/'), false);
  assert.equal(message.includes('abcdefghijklmnopqrstuvwxyz'), false);
  assert.ok(message.includes('[已隐藏]'));
  assert.equal(sanitizeErrorMessage('x'.repeat(300)).length, 203);
  assert.equal(sanitizeErrorMessage({}), '[object Object]');
});

test('配置混淆支持中文往返且损坏数据不会还原', () => {
  const raw = '{"性能":"启用","debugMode":true}';
  const encoded = obfuscateData(raw);
  assert.notEqual(encoded, raw);
  assert.equal(deobfuscateData(encoded), raw);
  assert.notEqual(deobfuscateData('broken-base64'), raw);
});

test('SHA-256 哈希与标准向量一致', async () => {
  assert.equal(
    await sha256Hash('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
});

test('词典统计返回可展示的完成率口径', () => {
  const merged = DictionaryStats.mergeDictionaries();
  const stats = DictionaryStats.validateDictionary();
  assert.equal(typeof merged, 'object');
  assert.ok(stats.totalEntries > 0);
  assert.ok(stats.translatedEntries >= 0 && stats.translatedEntries <= stats.totalEntries);
  assert.match(stats.completionRate, /^\d+\.\d{2}$/);
});

test('防抖支持 leading 立即执行与 trailing 收尾执行', async () => {
  let calls = 0;
  const fn = debounce(
    () => {
      calls += 1;
    },
    10,
    { leading: true },
  );
  fn();
  assert.equal(calls, 1);
  fn();
  await delay(25);
  assert.equal(calls, 2);
});
