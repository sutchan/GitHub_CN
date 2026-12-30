/**
 * 用户脚本产物完整性门禁
 * @file scripts/check-artifact-integrity.cjs
 * @description 在内存中按当前源码重建用户脚本，与已提交产物及工作区产物逐字节比对，
 *   并执行 node --check 语法校验与 @version 版本核对；任一不一致即硬失败。
 *   本脚本只读，不写 build/ 目录。
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const {
  assembleUserScript,
  readCurrentVersion,
  resolveModules,
  OUTPUT_FILE,
  PROJECT_ROOT,
} = require('./build/build.cjs');

/**
 * 读取 Git HEAD 中已提交的产物字节
 * @returns {Buffer}
 */
function readCommittedArtifact() {
  return execFileSync('git', ['show', 'HEAD:build/GitHub_zh-cn.user.js'], {
    cwd: PROJECT_ROOT,
    maxBuffer: 16 * 1024 * 1024,
  });
}

function main() {
  const version = readCurrentVersion();
  const pkgVersion = require(path.join(PROJECT_ROOT, 'package.json')).version;
  const { files } = resolveModules();
  const expected = Buffer.from(assembleUserScript(version, files), 'utf8');

  const errors = [];
  if (version !== pkgVersion) {
    errors.push(`src/userscript/version.js (${version}) 与 package.json (${pkgVersion}) 不一致`);
  }

  if (!fs.existsSync(OUTPUT_FILE)) {
    errors.push('缺少 build/GitHub_zh-cn.user.js，请先运行 npm run build:userscript');
  } else {
    const actual = fs.readFileSync(OUTPUT_FILE);
    if (!actual.equals(expected)) {
      errors.push('工作区产物与当前源码重建结果不一致（需重建 build/GitHub_zh-cn.user.js）');
    }
    const headerMatch = /^\/\/ @version\s+(\S+)/m.exec(actual.toString('utf8'));
    if (!headerMatch) errors.push('产物缺少 // @version 元数据');
    else if (headerMatch[1] !== pkgVersion) {
      errors.push(`产物 @version ${headerMatch[1]} 与 package.json ${pkgVersion} 不一致`);
    }
    try {
      execFileSync(process.execPath, ['--check', OUTPUT_FILE], { stdio: 'pipe' });
    } catch (error) {
      errors.push(
        `产物语法检查失败: ${error.stderr ? error.stderr.toString().trim() : error.message}`,
      );
    }
  }

  let committed;
  try {
    committed = readCommittedArtifact();
  } catch {
    errors.push('无法读取 HEAD:build/GitHub_zh-cn.user.js（已提交产物缺失或 Git 不可用）');
  }
  if (committed && !committed.equals(expected)) {
    errors.push('已提交产物与当前源码重建结果不一致（请重建并提交产物）');
  }

  if (errors.length > 0) {
    console.error('❌ 用户脚本产物完整性校验失败：');
    for (const item of errors) console.error(`  - ${item}`);
    process.exit(1);
  }
  console.log(
    `✅ 产物完整性校验通过：${files.length} 模块，${expected.length} 字节，@version ${version}，语法与提交版本一致`,
  );
}

main();
