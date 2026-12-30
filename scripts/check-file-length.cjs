/**
 * 代码文件行数门禁
 * @file scripts/check-file-length.cjs
 * @version 1.13.23
 * @date 2026-12-25
 * @description 扫描代码文件（src / scripts / server），任何文件超过 200 行即失败；
 *   同时输出最大行数 TOP 5，便于随发版刷新「防回潮」基线。
 */
const fs = require('fs');
const path = require('path');

/** 单文件行数上限（项目硬约定） */
const MAX_LINES = 200;
/** 报告的最大文件数量 */
const TOP_COUNT = 5;
/** 扫描的目录 */
const ROOTS = ['src', 'scripts', 'server'];
/** 仓库根目录下的独立代码文件（build.cjs / server.js 已迁入 scripts/ / server/，无需单独登记） */
const ROOT_FILES = [];
/** 计入行数的代码扩展名（含样式文件，避免 CSS 超限漏检） */
const EXTENSIONS = new Set(['.js', '.cjs', '.mjs', '.ts', '.tsx', '.css']);
/** 跳过的目录名（不包含 build：仓库根 build/ 由绝对路径单独判定，避免漏扫 scripts/build/） */
const IGNORED_DIRS = new Set(['node_modules', '.next', 'dist', 'coverage']);
/** 仓库根的用户脚本产物目录（唯一允许忽略的 build/） */
const ROOT_BUILD_DIR = path.resolve(__dirname, '..', 'build');

/**
 * 按文本内容计算实际行数：无末尾换行时最后一行同样计入
 * @param {string} content - 文件文本
 * @returns {number} 行数
 */
function countLines(content) {
  if (content === '') return 0;
  return content.split('\n').length - (content.endsWith('\n') ? 1 : 0);
}

/**
 * 递归收集代码文件及其行数
 * @param {string} dir - 目录路径
 * @param {Array<{file: string, lines: number}>} [acc] - 累积结果
 * @returns {Array<{file: string, lines: number}>} 结果列表
 */
function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    // 仅忽略仓库根 build/，不按目录名误跳 scripts/build/
    if (path.resolve(full) === ROOT_BUILD_DIR) continue;
    if (entry.isDirectory()) {
      walk(full, acc);
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      acc.push({
        file: full.split(path.sep).join('/'),
        lines: countLines(fs.readFileSync(full, 'utf-8')),
      });
    }
  }
  return acc;
}

const all = [
  ...ROOTS.filter((root) => fs.existsSync(root)).flatMap((root) => walk(root)),
  ...ROOT_FILES.filter((file) => fs.existsSync(file)).map((file) => ({
    file,
    lines: countLines(fs.readFileSync(file, 'utf-8')),
  })),
];
all.sort((a, b) => b.lines - a.lines);

console.log(`[行数门禁] 扫描 ${all.length} 个代码文件，上限 ${MAX_LINES} 行`);
for (const item of all.slice(0, TOP_COUNT)) {
  console.log(`  ${String(item.lines).padStart(4)} 行  ${item.file}`);
}

const violations = all.filter((item) => item.lines > MAX_LINES);
if (violations.length > 0) {
  console.error(`\n❌ 以下 ${violations.length} 个文件超过 ${MAX_LINES} 行，请按职责拆分：`);
  for (const violation of violations) {
    console.error(`  ${violation.lines} 行  ${violation.file}`);
  }
  process.exit(1);
}

console.log(`✅ 全部代码文件 ≤ ${MAX_LINES} 行`);
