/**
 * 全功能测试编排脚本
 * @file scripts/comprehensive-suite.mjs
 * @version 1.17.3
 * @description 顺序运行静态门禁、构建、单测、集成与产物校验，并在 .tmp/ 生成中文报告。
 */
/* global process, console */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { ensureTempDir, tempPath } from '../src/lib/temp-paths.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const LOG_DIR = tempPath('comprehensive-suite');
const REPORT = tempPath('comprehensive-test-report.md');
ensureTempDir();
fs.mkdirSync(LOG_DIR, { recursive: true });

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const npmVersion = spawnSync(NPM, ['-v'], {
  cwd: ROOT,
  shell: true,
  encoding: 'utf8',
}).stdout.trim();

const SUITES = [
  { group: '静态检查', name: 'lint', bin: NPM, args: ['run', 'lint'], shell: true },
  { group: '静态检查', name: 'lint:length', bin: NPM, args: ['run', 'lint:length'], shell: true },
  { group: '静态检查', name: 'format:check', bin: NPM, args: ['run', 'format:check'], shell: true },
  { group: '静态检查', name: 'typecheck', bin: NPM, args: ['run', 'typecheck'], shell: true },
  { group: '词典数据', name: 'lint:dict', bin: NPM, args: ['run', 'lint:dict'], shell: true },
  { group: '词典数据', name: 'lint:i18n', bin: NPM, args: ['run', 'lint:i18n'], shell: true },
  {
    group: '版本一致性',
    name: 'version:check',
    bin: process.execPath,
    args: ['scripts/check-version-consistency.cjs'],
    shell: false,
  },
  {
    group: '产物构建',
    name: 'build:userscript',
    bin: NPM,
    args: ['run', 'build:userscript'],
    shell: true,
  },
  { group: '产物校验', name: 'validate', bin: NPM, args: ['run', 'validate'], shell: true },
  { group: '工作台构建', name: 'build', bin: NPM, args: ['run', 'build'], shell: true },
  { group: '单元测试', name: 'test:unit', bin: NPM, args: ['run', 'test:unit'], shell: true },
  {
    group: '集成测试',
    name: 'test:integration',
    bin: NPM,
    args: ['run', 'test:integration'],
    shell: true,
  },
];

function relative(target) {
  return path.relative(ROOT, target).replace(/\\/g, '/');
}

function summarize(output) {
  const lines = output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const focused = lines.filter((line) =>
    /^(ℹ|# |✔|✖)|tests |pass |fail |skipped |版本一致|Code style|problems|error|Error/i.test(line),
  );
  const picked = (focused.length > 0 ? focused : lines).slice(-8);
  return picked.join(' / ').replace(/\|/g, '\\|') || '(无输出)';
}

const results = [];
for (const suite of SUITES) {
  const started = Date.now();
  const result = spawnSync(suite.bin, suite.args, {
    cwd: ROOT,
    shell: suite.shell,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, FORCE_COLOR: '0' },
  });
  const elapsed = Date.now() - started;
  const output = `${result.stdout || ''}${result.stderr || ''}${result.error?.message || ''}`;
  const logPath = path.join(LOG_DIR, `${suite.name}.log`);
  fs.writeFileSync(logPath, output, 'utf8');
  results.push({
    ...suite,
    pass: result.status === 0,
    code: result.status ?? -1,
    elapsed,
    summary: summarize(output),
    log: relative(logPath),
    tail: output.split(/\r?\n/).filter(Boolean).slice(-40).join('\n'),
  });
}

const passed = results.filter((result) => result.pass).length;
const failed = results.filter((result) => !result.pass);
const lines = [
  '# 全功能测试报告',
  '',
  `- 生成时间：${new Date().toISOString()}`,
  `- 版本：${pkg.version}`,
  `- 运行环境：Node ${process.version} / npm ${npmVersion}`,
  `- 总览：${passed}/${results.length} 项通过，${failed.length} 项失败`,
  '',
  '## 1. 分项结果',
  '',
  '| 功能组 | 检查项 | 结果 | 耗时 | 关键摘要 | 日志 |',
  '| --- | --- | --- | ---: | --- | --- |',
  ...results.map(
    (result) =>
      `| ${result.group} | ${result.name} | ${result.pass ? '通过' : '失败'} | ${result.elapsed}ms | ${result.summary} | \`${result.log}\` |`,
  ),
  '',
  '## 2. 失败详情',
  '',
];

if (failed.length === 0) {
  lines.push('无失败项。');
} else {
  for (const result of failed) {
    lines.push(
      `### ${result.name}（退出码 ${result.code}）`,
      '',
      '```text',
      result.tail,
      '```',
      '',
    );
  }
}

lines.push(
  '## 3. 说明',
  '',
  '- 日志与本报告均为会话级产物，统一写入 `.tmp/`。',
  '- `format:check` 若失败，表示当前工作区存在预存 Prettier 格式告警，不等同于单测失败。',
  '',
);
fs.writeFileSync(REPORT, lines.join('\n'), 'utf8');

console.log(`报告：${relative(REPORT)}`);
console.log(`结果：${passed}/${results.length} 通过，${failed.length} 失败`);
if (failed.length > 0) process.exitCode = 1;
