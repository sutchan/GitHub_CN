/**
 * 进程内词典分析测试
 * @file tests/text-analysis.test.mjs
 * @version 1.18.0
 * @description 校验服务端进程内分析（text-match / text-analysis）与 scripts/collect-dict.cjs
 *   的口径一致，并覆盖 runTextAnalysis 的事件流、取消与事件条数上限。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import {
  analyzeTexts,
  computeCoverage,
  runTextAnalysis,
} from '../src/lib/collect/text-analysis.js';
import {
  normalizeText,
  stripTemplateTokens,
  findUntranslated,
} from '../src/lib/collect/text-match.js';
import { CollectErrorCode } from '../src/lib/collect/collect-codes.js';

const require = createRequire(import.meta.url);
const scriptAnalyze = require('../scripts/collect-dict.cjs').analyzeTexts;

const DICT = {
  'Sign in': '登录',
  Issue: '议题',
  'New issue': '新建议题',
  'Hello {{name}} friend': '你好，{{name}} 朋友',
};

const SAMPLE = [
  'Sign in',
  'sign in',
  '  Issue  ',
  'New issue',
  'Unknown label',
  'Hello {{user}} friend',
  '123',
  '!!!',
  '&amp;nbsp;',
  'A',
];

function drain(generator) {
  return (async () => {
    const events = [];
    for await (const event of generator) events.push(event);
    return events;
  })();
}

test('normalizeText / stripTemplateTokens 与 collect-dict.cjs 行为一致', () => {
  const script = require('../scripts/collect-dict.cjs');
  for (const raw of ['  Sign in  ', '&amp; Issue &#39;', 'Welcome {{name}}!', '{{name}}', '']) {
    assert.equal(normalizeText(raw), script.normalizeText(raw));
    assert.equal(stripTemplateTokens(raw), script.stripTemplateTokens(raw));
  }
});

test('进程内 analyzeTexts 与 scripts/collect-dict.cjs 输出一致', () => {
  const local = analyzeTexts(SAMPLE, DICT);
  const scripted = scriptAnalyze(SAMPLE, DICT);

  assert.deepEqual(local.untranslated, scripted.untranslated);
  assert.deepEqual([...local.translated].sort(), [...scripted.translated].sort());
  assert.equal(local.coverage.total, scripted.coverage.total);
  assert.equal(local.coverage.covered, scripted.coverage.covered);
  assert.ok(Math.abs(local.coverage.rate - scripted.coverage.rate) < 1e-12);
  assert.deepEqual(local.coverage.topUnmatched, scripted.coverage.topUnmatched);
});

test('findUntranslated 支持大小写 / 归一化与占位符剥离匹配', () => {
  const { untranslated, translated } = findUntranslated(SAMPLE, DICT);
  assert.ok(translated.has('Sign in'));
  assert.ok(translated.has('Issue'));
  assert.ok(translated.has('Hello {{user}} friend'));
  assert.ok(untranslated.includes('Unknown label'));
});

test('computeCoverage 支持带 page 的条目并按页聚合', () => {
  const report = computeCoverage(
    [
      { text: 'Sign in', page: 'home' },
      { text: 'Unknown label', page: 'home' },
      { text: 'Issue', page: 'repo' },
    ],
    DICT,
  );
  assert.equal(report.total, 3);
  assert.equal(report.covered, 2);
  assert.equal(report.byPage.home.total, 2);
  assert.equal(report.byPage.repo.total, 1);
});

test('runTextAnalysis 输出 log / term / done 事件并按字典统计', async () => {
  const events = await drain(
    runTextAnalysis(['Sign in', 'Unknown label', 'Unknown label'], { dictionary: DICT }),
  );
  assert.equal(events[0].type, 'log');
  assert.match(events[0].message, new RegExp(`已加载 ${Object.keys(DICT).length} 个词条`));
  const terms = events.filter((event) => event.type === 'term');
  assert.deepEqual(
    terms.map((event) => event.data.text),
    ['Unknown label'],
  );
  assert.ok(events.some((event) => event.message?.includes('📊 发现 1 个待翻译词条')));
  assert.deepEqual(events.at(-1), { type: 'done', code: 0 });
  const messages = events.map((event) => event.message ?? '').join('\n');
  assert.doesNotMatch(messages, /puppeteer-core|npm install|collect-dict\.cjs/);
});

test('runTextAnalysis 已取消信号返回 INPUT_INVALID，不输出 done', async () => {
  const controller = new AbortController();
  controller.abort();
  const events = await drain(
    runTextAnalysis(['Sign in'], { signal: controller.signal, dictionary: DICT }),
  );
  assert.deepEqual(events, [
    { type: 'error', message: '请求已取消', code: CollectErrorCode.INPUT_INVALID },
  ]);
});

test('runTextAnalysis 限制逐条下发的词条数量', async () => {
  const texts = Array.from({ length: 10 }, (_, index) => `Unknown term ${index + 1}`);
  const events = await drain(runTextAnalysis(texts, { dictionary: DICT, maxTerms: 3 }));
  const terms = events.filter((event) => event.type === 'term');
  assert.equal(terms.length, 3);
  assert.ok(events.some((event) => event.message?.includes('... 还有 7 个词条')));
});
