/**
 * 临时文件入库门禁
 * @file scripts/check-tracked-temps.cjs
 * @version 1.0.0
 * @date 2026-12-24
 * @description 扫描 git 已跟踪文件，禁止 Syncthing 同步临时文件（~syncthing~*）、
 *   sync-conflict 副本与 *.tmp / .tmp 目录产物入库，防止类似 3730b02 的临时文件污染再次发生。
 *   exit 0 = 通过；exit 1 = 发现临时文件已被跟踪。
 */
const { execFileSync } = require('child_process');

/** 判定路径是否属于临时产物（命中任一规则即违规） */
const RULES = [
  { name: 'Syncthing 同步临时文件', test: (p) => p.includes('~syncthing~') },
  { name: 'Syncthing 冲突副本', test: (p) => p.includes('.sync-conflict-') },
  { name: '临时目录 .tmp/', test: (p) => p.startsWith('.tmp/') || p.includes('/.tmp/') },
  { name: '*.tmp 临时文件', test: (p) => p.toLowerCase().endsWith('.tmp') },
];

/** 列出所有已跟踪文件（-z 避免中文路径被转义） */
function listTracked() {
  const out = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' });
  return out.split('\0').filter(Boolean);
}

const tracked = listTracked();
const offenders = [];
for (const file of tracked) {
  for (const rule of RULES) {
    if (rule.test(file)) {
      offenders.push({ file, reason: rule.name });
      break;
    }
  }
}

if (offenders.length > 0) {
  console.error(`✗ 发现 ${offenders.length} 个临时产物已被 Git 跟踪：`);
  for (const item of offenders) {
    console.error(`  - ${item.file}（${item.reason}）`);
  }
  console.error('处理：git rm --cached <文件>，并确认 .gitignore 已忽略对应模式。');
  process.exitCode = 1;
} else {
  console.log(`✓ 无临时文件被 Git 跟踪（已检查 ${tracked.length} 个文件）`);
}
