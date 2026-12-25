/**
 * 旧仓库名残留扫描门禁
 * @file scripts/check-repo-name.cjs
 * @version 1.0.1
 * @date 2026-12-25
 * @description 扫描已跟踪文件，禁止当前事实文档/代码/产物残留旧仓库名 GitHub_Chinese，
 *   历史归档按白名单豁免；@namespace 已更新为新仓库名，不再保留旧名豁免。
 *   exit 0 = 无违规残留；exit 1 = 发现残留并列出 文件:行号。
 */
const fs = require('fs');
const { execFileSync } = require('child_process');

const OLD_NAME = 'GitHub_Chinese';

/** 历史归档/审计快照与说明性文档（按「历史不追溯篡改」豁免），以及本脚本自身 */
const ALLOWLIST_FILES = new Set([
  'CHANGELOG.md',
  'docs/tasks-done.md',
  'docs/releases/history.md',
  'docs/releases/v1.13.35.md',
  'docs/seo-geo.md',
  'docs/refactor-plan.md',
  'docs/STATE.md',
  'scripts/check-repo-name.cjs',
]);

const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);

const violations = [];
let scanned = 0;

for (const file of tracked) {
  if (ALLOWLIST_FILES.has(file)) continue;
  let content;
  try {
    content = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (!content.includes(OLD_NAME)) continue;
  scanned += 1;
  const lines = content.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (line.includes(OLD_NAME)) {
      violations.push(`${file}:${index + 1}`);
    }
  });
}

if (violations.length > 0) {
  console.error(`✗ 发现 ${violations.length} 处旧仓库名 ${OLD_NAME} 残留：`);
  for (const loc of violations) {
    console.error(`  - ${loc}`);
  }
  console.error('处理：当前事实文档/代码统一使用 GitHub_CN；历史归档加入白名单，勿篡改历史。');
  process.exitCode = 1;
} else {
  console.log(
    `✓ 当前事实文档无旧仓库名残留（扫描 ${tracked.length} 个文件，命中待检查 ${scanned} 个）`,
  );
}
