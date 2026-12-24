/**
 * 接力状态文档一致性门禁
 * @file scripts/check-handoff-state.cjs
 * @version 1.18.0
 * @date 2026-12-24
 * @description 校验 docs/STATE.md 的版本行、必需小节、相对链接与「不重复任务清单」约束，
 *   防止接力状态与 package.json / docs/tasks.md 漂移。
 */
const fs = require('fs');
const path = require('path');

const STATE_FILE = path.join('docs', 'STATE.md');
const REQUIRED_SECTIONS = ['## 上轮完成', '## 下一步', '## 已知坑'];
const VERSION_LINE = /^>\s*版本：\*\*v(\d+\.\d+\.\d+)\*\*/m;
const LINK_RE = /\[[^\]]+\]\(([^)]+)\)/g;
const CHECKBOX_RE = /^\s*[-*]\s+\[[ xX]\]/m;

/** 校验并收集所有错误 */
function collectErrors() {
  const errors = [];
  if (!fs.existsSync(STATE_FILE)) {
    return [`缺少 ${STATE_FILE}`];
  }

  const content = fs.readFileSync(STATE_FILE, 'utf-8');
  const expected = require('../package.json').version;
  const versionMatch = content.match(VERSION_LINE);
  if (!versionMatch) {
    errors.push('缺少版本行「> 版本：**vX.Y.Z**」');
  } else if (versionMatch[1] !== expected) {
    errors.push(`版本行 v${versionMatch[1]} 与 package.json ${expected} 不一致`);
  }

  for (const section of REQUIRED_SECTIONS) {
    if (!content.includes(section)) {
      errors.push(`缺少必需小节「${section}」`);
    }
  }

  if (CHECKBOX_RE.test(content)) {
    errors.push('不得维护任务清单（- [ ] / - [x]），活动任务唯一来源为 docs/tasks.md');
  }

  for (const match of content.matchAll(LINK_RE)) {
    const target = match[1].split('#')[0].trim();
    if (!target || /^https?:\/\//.test(target)) continue;
    const resolved = path.resolve(path.dirname(STATE_FILE), target);
    if (!fs.existsSync(resolved)) {
      errors.push(`相对链接失效：${target}`);
    }
  }

  return errors;
}

const errors = collectErrors();
if (errors.length > 0) {
  for (const error of errors) {
    console.error(`✗ ${error}`);
  }
  process.exitCode = 1;
} else {
  console.log(`✓ 接力状态文档校验通过（${STATE_FILE}）`);
}
