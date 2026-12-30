/**
 * 用户脚本模块解析工具（import 说明符提取、相对路径解析、顶层声明收集）
 * @file scripts/build/module-parse-utils.cjs
 * @description 从 module-graph.cjs 拆分出的纯解析逻辑；外部导出契约保持不变
 */
const fs = require('fs');
const path = require('path');

/** 模块语句起始行：import / export {..} / export * */
const MODULE_STATEMENT_RE = /^\s*(?:import|export\s*(?:\{|\*))/;

/**
 * 判断模块语句是否已结束
 * @param {string} statement - 已累积的语句文本
 * @returns {boolean} 是否结束
 */
function isStatementComplete(statement) {
  return /;\s*$/.test(statement) || /['"][^'"]+['"]\s*;?\s*$/.test(statement);
}

/**
 * 读取文件的模块依赖说明符（支持多行 import/export、副作用 import 与再导出）
 * @param {string} filePath - 文件绝对路径
 * @returns {string[]} 依赖说明符列表
 */
function readImportSpecs(filePath) {
  const lines = fs.readFileSync(filePath, 'utf-8').split('\n');
  const specs = [];

  for (let i = 0; i < lines.length; i++) {
    if (!MODULE_STATEMENT_RE.test(lines[i])) {
      continue;
    }

    let statement = lines[i];
    let end = i;
    while (!isStatementComplete(statement) && end + 1 < lines.length) {
      end++;
      statement += ` ${lines[end].trim()}`;
    }
    i = end;

    const match =
      statement.match(/from\s*['"]([^'"]+)['"]/) || statement.match(/import\s*['"]([^'"]+)['"]/);
    if (match) {
      specs.push(match[1]);
    }
  }

  return specs;
}

/**
 * 将相对导入说明符解析为磁盘文件
 * @param {string} fromFile - 发起导入的文件绝对路径
 * @param {string} spec - 导入说明符
 * @returns {string|null} 解析到的文件绝对路径，非相对导入返回 null
 */
function resolveSpec(fromFile, spec) {
  if (!spec.startsWith('.')) {
    return null;
  }

  const base = path.resolve(path.dirname(fromFile), spec);
  const candidates = [base, `${base}.js`, path.join(base, 'index.js')];
  return (
    candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()) ||
    null
  );
}

/**
 * 收集文件的顶层声明名，用于打包前的重名冲突检测
 * @param {string} content - 文件内容
 * @returns {string[]} 顶层声明的标识符
 */
function collectTopLevelNames(content) {
  const declRe = /^(?:export\s+)?(?:async\s+)?(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/;
  const names = [];

  for (const line of content.split('\n')) {
    if (!line || /^\s/.test(line)) {
      continue;
    }
    const match = line.match(declRe);
    if (match) {
      names.push(match[1]);
    }
  }

  return names;
}

module.exports = {
  isStatementComplete,
  readImportSpecs,
  resolveSpec,
  collectTopLevelNames,
};
