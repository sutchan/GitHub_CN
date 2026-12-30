/**
 * 独立采集服务来源 IP 白名单解析与匹配
 * @file server/collect-service/ip-allow.js
 * @description 支持精确 IP、IPv4 CIDR 与 IPv6 CIDR（BigInt 128 位比较）；
 *   IPv4 与 IPv4-mapped IPv6 归一化到同一 IPv4 语义，无法解析的条目交由调用方 fail-closed。
 */
/* eslint-disable no-bitwise, no-magic-numbers -- IP 位运算与协议常量 */
import { isIP } from 'node:net';

const IPV4_MAPPED_PREFIX = 0xffff00000000n;
const IPV4_MASK = 0xffffffffn;
const IPV4_BITS = 32n;
const IPV6_BITS = 128n;
const MAX_PREFIX = { 4: 32, 6: 128 };

/** IPv4 点分十进制 -> 32 位 BigInt；非法返回 null */
function parseIpv4Value(ip) {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let value = 0n;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    value = (value << 8n) | BigInt(octet);
  }
  return value;
}

/** 冒号分段（含内嵌 IPv4）-> 16 位整数组；非法返回 null */
function toGroups(parts) {
  const groups = [];
  for (const part of parts) {
    if (part.includes('.')) {
      const v4 = parseIpv4Value(part);
      if (v4 === null) return null;
      groups.push(Number(v4 >> 16n), Number(v4 & 0xffffn));
    } else {
      if (!/^[0-9a-f]{1,4}$/i.test(part)) return null;
      groups.push(Number.parseInt(part, 16));
    }
  }
  return groups;
}

/** IPv6 文本 -> 128 位 BigInt（支持 :: 压缩与内嵌 IPv4）；非法返回 null */
function parseIpv6Value(ip) {
  const halves = ip.split('::');
  if (halves.length > 2) return null;
  const left = toGroups(halves[0] ? halves[0].split(':') : []);
  const right = toGroups(halves.length === 2 && halves[1] ? halves[1].split(':') : []);
  if (left === null || right === null) return null;
  const missing = halves.length === 2 ? 8 - left.length - right.length : 0;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return null;
  let value = 0n;
  for (const group of [...left, ...Array(missing).fill(0), ...right]) {
    value = (value << 16n) | BigInt(group);
  }
  return value;
}

/**
 * 归一化 IP：IPv4 与 ::ffff:0:0/96 映射地址统一为 v4 键
 * @param {string} ip - IP 文本
 * @returns {{ key: string, value: bigint, mapped: bigint }|null}
 */
function normalizeIp(ip) {
  const family = isIP(ip);
  if (family === 4) {
    const value = parseIpv4Value(ip);
    return value === null
      ? null
      : { key: `v4:${value}`, value, mapped: IPV4_MAPPED_PREFIX | value };
  }
  if (family === 6) {
    const value = parseIpv6Value(ip);
    if (value === null) return null;
    if (value >> IPV4_BITS === 0xffffn) {
      const v4 = value & IPV4_MASK;
      return { key: `v4:${v4}`, value: v4, mapped: IPV4_MAPPED_PREFIX | v4 };
    }
    return { key: `v6:${value}`, value, mapped: value };
  }
  return null;
}

/**
 * 解析来源白名单（精确 IP / IPv4 CIDR / IPv6 CIDR）；非法条目归入 invalid，不静默忽略
 * @param {string|undefined} raw - 逗号分隔的白名单
 * @returns {{ exact: Set<string>, cidrs: Array<{family: number, network: bigint, prefix: number}>, invalid: string[] }}
 */
export function parseAllowIps(raw) {
  const exact = new Set();
  const cidrs = [];
  const invalid = [];
  for (const item of (raw ?? '').split(',')) {
    const entry = item.trim().toLowerCase();
    if (!entry) continue;
    if (entry.includes('/')) {
      const [ip, prefixRaw] = entry.split('/');
      const family = isIP(ip);
      const maxPrefix = MAX_PREFIX[family] ?? 0;
      const prefix = Number(prefixRaw);
      const ok =
        family !== 0 &&
        /^\d{1,3}$/.test(prefixRaw) &&
        Number.isInteger(prefix) &&
        prefix <= maxPrefix;
      const norm = ok ? normalizeIp(ip) : null;
      if (!norm) {
        invalid.push(entry);
        continue;
      }
      const bits = family === 4 ? IPV4_BITS : IPV6_BITS;
      const full = family === 4 ? norm.value : norm.mapped;
      const shift = bits - BigInt(prefix);
      cidrs.push({ family, network: (full >> shift) << shift, prefix });
    } else {
      const norm = normalizeIp(entry);
      if (norm) exact.add(norm.key);
      else invalid.push(entry);
    }
  }
  return { exact, cidrs, invalid };
}

/**
 * 判断来源 IP 是否命中白名单
 * @param {unknown} ip - req.ip
 * @param {ReturnType<typeof parseAllowIps>} allow - 已解析白名单
 * @returns {boolean}
 */
export function isIpAllowed(ip, allow) {
  const norm = normalizeIp(String(ip ?? '').toLowerCase());
  if (!norm) return false;
  if (allow.exact.has(norm.key)) return true;
  for (const rule of allow.cidrs) {
    if (rule.family === 4) {
      if (!norm.key.startsWith('v4:')) continue;
      const shift = IPV4_BITS - BigInt(rule.prefix);
      if (norm.value >> shift === rule.network >> shift) return true;
    } else {
      const shift = IPV6_BITS - BigInt(rule.prefix);
      if (norm.mapped >> shift === rule.network >> shift) return true;
    }
  }
  return false;
}
