/**
 * 文本归一化与词典匹配单测
 * @file scripts/collect-tests/text-match.test.cjs
 * @description 覆盖 HTML 实体、占位符剥离、大小写/索引命中和噪声候选过滤。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  normalizeText,
  stripTemplateTokens,
  isTranslatableCandidate,
  createDictionaryIndex,
  matchDictionary,
  findUntranslated,
} = require('../../src/lib/collect/text-match.js');

test('normalizeText 解码实体、压缩空白并去首尾标点', () => {
  assert.equal(normalizeText('  &nbsp;Sign&nbsp;in! '), 'Sign in');
  assert.equal(normalizeText('Pull&#39;s &amp; issues?'), "Pull's & issues");
});

test('stripTemplateTokens 剥离 printf / 命名 / mustache 占位符', () => {
  assert.equal(stripTemplateTokens('hello %s and {0}'), 'hello and');
  assert.equal(stripTemplateTokens('{{count}} items'), 'items');
});

test('isTranslatableCandidate 过滤纯数字、纯标点与无字母中文文本', () => {
  assert.equal(isTranslatableCandidate('Sign in'), true);
  assert.equal(isTranslatableCandidate('登录'), true);
  assert.equal(isTranslatableCandidate('42'), false);
  assert.equal(isTranslatableCandidate('...'), false);
  assert.equal(isTranslatableCandidate('🎉🎉'), false);
  assert.equal(isTranslatableCandidate('a'), false);
});

test('createDictionaryIndex 与 matchDictionary 支持大小写、归一化与占位符命中', () => {
  const index = createDictionaryIndex({ 'Sign in': '登录', 'View {0} files': '查看 {0} 个文件' });
  assert.equal(matchDictionary('sign in', index), true);
  assert.equal(matchDictionary(normalizeText('SIGN IN!'), index), true);
  assert.equal(matchDictionary('View {0} files', index), true);
  assert.equal(matchDictionary('Unknown string', index), false);
});

test('findUntranslated 过滤噪声并按归一化文本分类', () => {
  const { untranslated, translated } = findUntranslated(['Sign in', 'Foo bar', 'sign in', '???'], {
    'Sign in': '登录',
  });
  assert.deepEqual(untranslated, ['Foo bar']);
  assert.deepEqual([...translated], ['Sign in', 'sign in']);
});
