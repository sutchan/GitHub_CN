/**
 * PROMPT 验收命令与 CI 作业对齐门禁
 * @file scripts/check-prompt-alignment.cjs
 * @version 1.0.0
 * @date 2026-12-24
 * @description 校验 .github/workflows/ci-cd.yml 中的门禁命令（npm run / node scripts 检查）
 *   均在 PROMPT.md「## 验收命令」小节出现，且关键门禁仍保留在 CI，防止两边漂移。
 *   exit 0 = 对齐；exit 1 = 存在未同步命令。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const promptText = fs.readFileSync(path.join(ROOT, 'PROMPT.md'), 'utf8');
const ciText = fs.readFileSync(path.join(ROOT, '.github/workflows/ci-cd.yml'), 'utf8');

/** 同一门禁在 PROMPT 中的等价写法（npm 脚本别名等） */
const ALIASES = {
  'node scripts/check-tracked-temps.cjs': [
    'npm run check:temps',
    'node scripts/check-tracked-temps.cjs',
  ],
  'npm run build:web': ['npm run build', 'npm run build:web'],
};

/** 必须保留在 CI 中的核心门禁命令 */
const REQUIRED_CI = [
  'npm run lint',
  'npm run format:check',
  'npm run lint:length',
  'npm run typecheck',
  'node scripts/check-handoff-state.cjs',
  'node scripts/check-tracked-temps.cjs',
  'npm run test:unit',
  'npm run validate',
  'npm run test:integration',
];

const errors = [];

const sectionMatch = promptText.match(/## 验收命令[\s\S]*?(?=\n## |$)/);
if (!sectionMatch) {
  errors.push('PROMPT.md 缺少「## 验收命令」小节');
}
const section = sectionMatch ? sectionMatch[0] : '';

// CI 单行 run 命令（跳过多行块 run: | 与含表达式的动态命令）
const ciCommands = [...ciText.matchAll(/^\s+run:\s+([^\s|][^\n]*)$/gm)]
  .map((m) => m[1].trim())
  .filter((cmd) => /^(npm run |node scripts\/)/.test(cmd))
  .filter((cmd) => !cmd.includes('${{'));

for (const cmd of ciCommands) {
  const candidates = ALIASES[cmd] || [cmd];
  if (!candidates.some((c) => section.includes(c))) {
    errors.push(`CI 门禁命令未写入 PROMPT 验收命令：${cmd}`);
  }
}

for (const cmd of REQUIRED_CI) {
  if (!ciText.includes(cmd)) {
    errors.push(`核心门禁命令在 CI 中缺失：${cmd}`);
  }
}

if (errors.length > 0) {
  for (const error of errors) {
    console.error(`✗ ${error}`);
  }
  process.exitCode = 1;
} else {
  console.log(`✓ PROMPT 验收命令与 CI 对齐（核对 ${ciCommands.length} 条命令）`);
}
