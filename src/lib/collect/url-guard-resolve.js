/**
 * 出网目标 DNS 解析与公网 IP 校验（SSRF 二次防线）
 * @file src/lib/collect/url-guard-resolve.js
 * @version 2.6.0
 * @description 在 guardUrl 字面量校验之外解析 A/AAAA，拒绝任何解析到本机 / 内网 /
 *   链路本地 / 云元数据 / 保留网段的地址，并返回已校验的 IP 供连接层钉扎，
 *   杜绝先校验后解析的 DNS rebinding（TOCTOU）。仅服务端使用。
 */
/* eslint-disable no-bitwise, no-magic-numbers -- IP 网段掩码与协议号判定必须使用位运算与常量 */
import { isIP } from 'node:net';
import { guardUrl } from './url-guard.js';

/** IPv4 私网 / 保留网段判定（点分十进制前三个八位组） */
function isBlockedIpv4([a, b, c]) {
  if (a === 0 || a === 10 || a === 127) return true; // 0/8、10/8、127/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64/10 CGNAT
  if (a === 169 && b === 254) return true; // 169.254/16 链路本地 / 云元数据
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16/12
  if (a === 192 && (b === 168 || b === 0)) return true; // 192.168/16、192.0/24
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  return a >= 224; // 组播 224/4 + 保留 240/4
}

/** 把 IPv4-嵌入形式的高 16 位 + 低 16 位还原成点分十进制八位组 */
function ipv4PartsFromHextets(hi, lo) {
  return [hi >> 8, hi & 0xff, lo >> 8, lo & 0xff];
}

/**
 * 展开 IPv6 为 8 个 16 位整数；非法形式返回 null
 * @param {string} ip - IPv6 文本（可含方括号与 zone id）
 * @returns {number[]|null}
 */
function expandIpv6(ip) {
  const clean = ip
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .split('%')[0];
  const halves = clean.split('::');
  if (halves.length > 2) return null;

  /** 把单段（可能尾含 IPv4 字面量）展开为十六进制分组 */
  const parseHalf = (half) => {
    if (!half) return [];
    const items = half.split(':');
    const out = [];
    for (const item of items) {
      if (item.includes('.')) {
        const octets = item.split('.').map(Number);
        if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
          return null;
        }
        out.push(((octets[0] << 8) | octets[1]).toString(16));
        out.push(((octets[2] << 8) | octets[3]).toString(16));
      } else if (/^[0-9a-f]{1,4}$/.test(item)) {
        out.push(item);
      } else {
        return null;
      }
    }
    return out;
  };

  const left = parseHalf(halves[0]);
  const right = halves.length === 2 ? parseHalf(halves[1]) : [];
  if (!left || !right) return null;
  const missing = 8 - left.length - right.length;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return null;
  const groups = [...left, ...Array(missing).fill('0'), ...right];
  return groups.map((g) => Number.parseInt(g, 16));
}

/** 展开后的 IPv6（8 个 16 位整数）是否为私网 / 保留地址 */
function isBlockedIpv6(h) {
  const [a, b, c, d, e, f, g, i] = h;
  const allZeroPrefix = a === 0 && b === 0 && c === 0 && d === 0;
  if (allZeroPrefix && e === 0 && f === 0) {
    // ::、::1 与 IPv4-compatible ::a.b.c.d（::/96）
    if (g === 0 && (i === 0 || i === 1)) return true;
    return isBlockedIpv4(ipv4PartsFromHextets(g, i));
  }
  // ::ffff:0:0/96 IPv4-mapped 与 ::ffff:0:0:0/96 IPv4-translated
  if (allZeroPrefix && ((e === 0 && f === 0xffff) || (e === 0xffff && f === 0))) {
    return isBlockedIpv4(ipv4PartsFromHextets(g, i));
  }
  if ((a & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
  if ((a & 0xffc0) === 0xfe80 || (a & 0xffc0) === 0xfec0) return true; // fe80::/10、fec0::/10
  if ((a & 0xff00) === 0xff00) return true; // ff00::/8 组播
  if (a === 0x2001 && b === 0x0db8) return true; // 2001:db8::/32 文档网段
  if (a === 0x2001 && b === 0) {
    // 2001:0000::/32 Teredo：尾部 32 位按位取反后得到嵌入 IPv4
    return isBlockedIpv4(ipv4PartsFromHextets(~g & 0xffff, ~i & 0xffff));
  }
  if (a === 0x2002) return isBlockedIpv4([b >> 8, b & 0xff, c >> 8, c & 0xff]); // 2002::/16 6to4
  if (a === 0x0064 && b === 0xff9b) {
    // 64:ff9b::/96 与 64:ff9b:1::/48 NAT64
    return isBlockedIpv4(ipv4PartsFromHextets(g, i));
  }
  return false;
}

/**
 * 判断解析出的 IP 是否属于允许出网的公网地址
 * @param {string} ip - IP 字面量（IPv4 或 IPv6）
 * @returns {boolean} 公网地址返回 true；私网 / 回环 / 元数据 / 保留 / 非法返回 false
 */
export function assertPublicResolvedIp(ip) {
  if (typeof ip !== 'string') return false;
  const version = isIP(ip.replace(/^\[|\]$/g, '').split('%')[0]);
  if (version === 4) {
    const octets = ip.split('.').map(Number);
    return octets.length === 4 && !isBlockedIpv4(octets);
  }
  if (version !== 6) return false;
  const h = expandIpv6(ip);
  return h ? !isBlockedIpv6(h) : false;
}

/**
 * 出网前解析并校验目标 URL 的全部 A/AAAA 记录，返回可钉扎的公网 IP 列表
 * @param {unknown} input - 目标 URL
 * @param {{ lookup?: Function }} [options] - 可注入的解析器（便于单测）
 * @returns {Promise<{ok: true, url: string, addresses: string[]}|{ok: false, reason: string}>}
 */
export async function resolveAndGuardUrl(input, options = {}) {
  const guarded = guardUrl(input);
  if (!guarded.ok) return guarded;
  const host = new URL(guarded.url).hostname.replace(/^\[|\]$/g, '');
  if (isIP(host)) {
    return assertPublicResolvedIp(host)
      ? { ...guarded, addresses: [host] }
      : { ok: false, reason: '禁止访问本机 / 内网 / 保留地址' };
  }
  const lookup = options.lookup ?? (await import('node:dns/promises')).lookup;
  let records;
  try {
    records = await lookup(host, { all: true, verbatim: true });
  } catch {
    return { ok: false, reason: '域名解析失败' };
  }
  if (!Array.isArray(records) || records.length === 0) {
    return { ok: false, reason: '域名无可用解析记录' };
  }
  const addresses = records.map((r) => (typeof r === 'string' ? r : r?.address));
  if (!addresses.every((addr) => typeof addr === 'string' && assertPublicResolvedIp(addr))) {
    return { ok: false, reason: '域名解析到本机 / 内网 / 保留地址' };
  }
  return { ...guarded, addresses };
}
