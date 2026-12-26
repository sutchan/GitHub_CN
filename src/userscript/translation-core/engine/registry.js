/**
 * 译文状态注册表（唯一状态源）
 * @file src/userscript/translation-core/engine/registry.js
 * @description 旧版把「这段已经翻过」拆成四份状态：元素快照、VirtualNode 指纹、
 *   `data-github-zh-translated` 属性、正文 WeakMap。React 回写英文时只要有一份
 *   状态没同步，节点就被判成「已翻过」而永远停在英文。v2 只保留文本节点注册表：
 *   每个节点记录「原文 / 译文 / 上次写入值」，是否要重翻完全由当前值与这三者比对得出，
 *   不再存在需要同步的旁路标记。
 */

/** 文本节点记录：{ source, target, applied, groupOwner? } */
let textRecords = new WeakMap();
/** 元素属性记录：Map<attrName, { source, target, applied }> */
let attrRecords = new WeakMap();
/** 多节点整句记录：{ kind: 'merged'|'pattern', nodes, sources, applied, target } */
let groupRecords = new WeakMap();
/** <relative-time> 原始 lang 记录：{ had: boolean, value: string|null } */
let originalLangRecords = new WeakMap();

/**
 * 读取文本节点记录
 * @param {Text} node - 文本节点
 * @returns {{source: string, target: string, applied: string, groupOwner?: Element}|null} 记录
 */
export function getTextRecord(node) {
  return textRecords.get(node) || null;
}

/**
 * 写入文本节点记录
 * @param {Text} node - 文本节点
 * @param {{source: string, target: string, applied: string, groupOwner?: Element}} record - 记录
 * @returns {object} 写入的记录
 */
export function setTextRecord(node, record) {
  textRecords.set(node, record);
  return record;
}

/**
 * 删除文本节点记录
 * @param {Text} node - 文本节点
 */
export function clearTextRecord(node) {
  textRecords.delete(node);
}

/**
 * 是否为整句组的成员节点（由元素级对账统一处理，禁止单节点改写）
 * @param {Text} node - 文本节点
 * @returns {boolean} 是否属于整句组
 */
export function isGroupNode(node) {
  const record = textRecords.get(node);
  return Boolean(record?.groupOwner);
}

/**
 * 读取元素上的整句记录
 * @param {Element} element - 宿主元素
 * @returns {{kind: string, nodes: Text[], sources: string[], applied: string[], target: string}|null} 记录
 */
export function getGroupRecord(element) {
  return groupRecords.get(element) || null;
}

/**
 * 写入整句记录
 * @param {Element} element - 宿主元素
 * @param {object} record - 整句记录
 * @returns {object} 写入的记录
 */
export function setGroupRecord(element, record) {
  groupRecords.set(element, record);
  return record;
}

/**
 * 删除整句记录
 * @param {Element} element - 宿主元素
 */
export function clearGroupRecord(element) {
  groupRecords.delete(element);
}

/**
 * 读取元素属性记录
 * @param {Element} element - 目标元素
 * @param {string} name - 属性名
 * @returns {{source: string, target: string, applied: string}|null} 记录
 */
export function getAttrRecord(element, name) {
  return attrRecords.get(element)?.get(name) || null;
}

/**
 * 写入元素属性记录
 * @param {Element} element - 目标元素
 * @param {string} name - 属性名
 * @param {{source: string, target: string, applied: string}} record - 记录
 */
export function setAttrRecord(element, name, record) {
  let map = attrRecords.get(element);
  if (!map) {
    map = new Map();
    attrRecords.set(element, map);
  }
  map.set(name, record);
}

/**
 * 读取 <relative-time> 元素的原始 lang 记录
 * @param {Element} element - 目标元素
 * @returns {{had: boolean, value: string|null}|null} 记录
 */
export function getOriginalLangRecord(element) {
  return originalLangRecords.get(element) || null;
}

/**
 * 写入 <relative-time> 元素的原始 lang 记录
 * @param {Element} element - 目标元素
 * @param {{had: boolean, value: string|null}} record - 记录
 */
export function setOriginalLangRecord(element, record) {
  originalLangRecords.set(element, record);
}

/**
 * 清除 <relative-time> 元素的原始 lang 记录
 * @param {Element} element - 目标元素
 */
export function clearOriginalLangRecord(element) {
  originalLangRecords.delete(element);
}

/**
 * 清空注册表（仅清理内存索引，不回滚已写入的译文）
 * @description 译文是幂等的：即使记录被清空，节点当前值仍是中文，
 *   后续对账不会把中文再翻一次；React 回写英文时会重新走词典查询。
 */
export function clearRegistry() {
  textRecords = new WeakMap();
  attrRecords = new WeakMap();
  groupRecords = new WeakMap();
  originalLangRecords = new WeakMap();
}
