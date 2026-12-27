/**
 * 翻译词典合并模块
 * @file src/dictionaries/index.js
 * @description 按 registry.js 的清单合并全部分册；扁平查询表供用户脚本与工作台共用。
 */
import { DICTIONARY_PARTS, mergeParts } from './registry.js';

/**
 * 合并所有词典为一个完整的词典对象（分册顺序取自 registry.js）
 * @returns {Record<string, string>} 合并后的词典
 */
export function mergeAllDictionaries() {
  return mergeParts(DICTIONARY_PARTS);
}
