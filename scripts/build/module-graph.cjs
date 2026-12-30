/**
 * 用户脚本模块依赖图
 * @file scripts/build/module-graph.cjs
 * @version 1.9.24
 * @author Sut
 * @description 从入口递归解析相对 import，产出拓扑序模块列表，替代易与源码脱节的手工文件清单
 */

const fs = require('fs');
const path = require('path');
const { readImportSpecs, resolveSpec, collectTopLevelNames } = require('./module-parse-utils.cjs');

/**
 * 允许进入用户脚本依赖图的 src 根级域（白名单）。
 * 新增用户脚本域必须在此登记；未登记目录一律不打包，并在构建时告警，避免误入产物。
 */
const USERSCRIPT_ROOT_SEGMENTS = ['userscript', 'dictionaries', 'utils'];

/** 已知的非用户脚本域（Next.js 工作台 / Node 服务端 / 类型声明），用于区分「有意排除」与「未知新增」 */
const NON_USERSCRIPT_SEGMENTS = ['app', 'components', 'lib', 'hooks', 'server', 'types'];

/**
 * 判断文件是否应排除（非 .js 源码，或不在用户脚本白名单域内）
 * @param {string} absPath - 文件绝对路径
 * @param {string} srcDir - src 目录绝对路径
 * @returns {boolean} 是否排除
 */
function isExcluded(absPath, srcDir) {
  if (!absPath.endsWith('.js')) {
    return true;
  }
  const rel = path.relative(srcDir, absPath).split(path.sep);
  return rel.length > 1 && !USERSCRIPT_ROOT_SEGMENTS.includes(rel[0]);
}

/**
 * 找出既不在白名单、也不在已知非用户脚本域中的根级目录（新增目录提醒）
 * @param {string} srcDir - src 目录绝对路径
 * @returns {string[]} 未登记目录名
 */
function findUnknownRootSegments(srcDir) {
  return fs
    .readdirSync(srcDir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        !USERSCRIPT_ROOT_SEGMENTS.includes(entry.name) &&
        !NON_USERSCRIPT_SEGMENTS.includes(entry.name),
    )
    .map((entry) => entry.name);
}

/**
 * 构建模块依赖图拓扑序（依赖先于使用者，循环引用仅保留首次进入顺序）
 * @param {string} entryFile - 入口文件绝对路径
 * @param {string} srcDir - src 目录绝对路径
 * @returns {{order: string[], cycles: string[][]}} 拓扑序与检测到的循环链
 */
function buildModuleOrder(entryFile, srcDir) {
  const order = [];
  const visited = new Set();
  const cycles = [];

  function visit(file, stack) {
    if (visited.has(file)) {
      return;
    }
    if (stack.includes(file)) {
      cycles.push([...stack.slice(stack.indexOf(file)), file]);
      return;
    }

    stack.push(file);
    for (const spec of readImportSpecs(file)) {
      const dep = resolveSpec(file, spec);
      if (dep && !isExcluded(dep, srcDir)) {
        visit(dep, stack);
      }
    }
    stack.pop();

    visited.add(file);
    order.push(file);
  }

  visit(entryFile, []);
  return { order, cycles };
}

/**
 * 递归收集 src 下全部可打包源码，用于识别未被入口引用的孤立模块
 * @param {string} dir - 起始目录绝对路径
 * @param {string} srcDir - src 目录绝对路径
 * @param {string[]} [acc] - 累积结果
 * @param {boolean} [isRoot] - 是否为 src 根层
 * @returns {string[]} 全部源码文件绝对路径
 */
function listAllSources(dir, srcDir, acc = [], isRoot = true) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (isRoot && !USERSCRIPT_ROOT_SEGMENTS.includes(entry.name)) {
        continue;
      }
      listAllSources(full, srcDir, acc, false);
    } else if (!isExcluded(full, srcDir)) {
      acc.push(full);
    }
  }
  return acc;
}

module.exports = {
  USERSCRIPT_ROOT_SEGMENTS,
  findUnknownRootSegments,
  isExcluded,
  readImportSpecs,
  resolveSpec,
  buildModuleOrder,
  listAllSources,
  collectTopLevelNames,
};
