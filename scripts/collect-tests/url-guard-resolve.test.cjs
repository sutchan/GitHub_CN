/**
 * 出网 DNS 解析与公网 IP 校验单测（SSRF / DNS rebinding 二次防线）
 * @file scripts/collect-tests/url-guard-resolve.test.cjs
 * @description 通过注入 mock lookup 覆盖 resolveAndGuardUrl 与 assertPublicResolvedIp，
 *   不发起真实 DNS 解析或网络请求；仅断言稳定 API（ok / addresses），不绑定具体拒绝文案。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  assertPublicResolvedIp,
  resolveAndGuardUrl,
} = require('../../src/lib/collect/url-guard-resolve.js');

/** 构造返回指定地址的 mock lookup */
function mockLookup(addresses) {
  return async () =>
    addresses.map((address) => ({ address, family: address.includes(':') ? 6 : 4 }));
}

/** 私网 / 回环 / 元数据 / 保留 IPv4 与 IPv6 隧道地址 */
const BLOCKED_IPS = [
  '127.0.0.1',
  '169.254.169.254',
  '10.0.0.1',
  '172.16.0.1',
  '192.168.1.1',
  '100.64.0.1',
  '0.0.0.0',
  '198.18.0.1',
  '203.0.113.1',
  '224.0.0.1',
  '::1',
  '::',
  'fc00::1',
  'fe80::1',
  '2001:db8::1',
  '::ffff:127.0.0.1',
  '::ffff:a9fe:a9fe',
  '2001::f5ff:fffe', // Teredo 嵌入 10.0.0.1
  '2002:0a00:1::', // 6to4 嵌入 10.0.0.1
  '64:ff9b::7f00:1', // NAT64 嵌入 127.0.0.1
];

/** 公网 A/AAAA 地址 */
const PUBLIC_IPS = ['1.1.1.1', '140.82.112.4', '2606:4700:4700::1111', '::ffff:1.1.1.1'];

test('assertPublicResolvedIp 拒绝私网、元数据、IPv6 隧道与保留地址', () => {
  for (const ip of BLOCKED_IPS) {
    assert.equal(assertPublicResolvedIp(ip), false, `应拒绝: ${ip}`);
  }
  for (const bad of [null, undefined, 42, '', 'not-an-ip', '999.1.1.1']) {
    assert.equal(assertPublicResolvedIp(bad), false, `应拒绝非法输入: ${String(bad)}`);
  }
});

test('assertPublicResolvedIp 放行公网 IPv4 / IPv6 与公网 IPv4-mapped IPv6', () => {
  for (const ip of PUBLIC_IPS) {
    assert.equal(assertPublicResolvedIp(ip), true, `应放行: ${ip}`);
  }
});

test('resolveAndGuardUrl 对解析到内网与 IPv6 隧道地址的域名 fail-closed', async () => {
  for (const ip of BLOCKED_IPS) {
    const result = await resolveAndGuardUrl('https://example.com/page', {
      lookup: mockLookup([ip]),
    });
    assert.equal(result.ok, false, `应拒绝解析结果: ${ip}`);
  }
});

test('resolveAndGuardUrl 混合公网与私网解析记录时整体拒绝', async () => {
  const result = await resolveAndGuardUrl('https://example.com/', {
    lookup: mockLookup(['140.82.112.4', '127.0.0.1']),
  });
  assert.equal(result.ok, false);
});

test('resolveAndGuardUrl 在解析失败或无记录时 fail-closed', async () => {
  const rejected = await resolveAndGuardUrl('https://example.com/', {
    lookup: async () => {
      throw new Error('ENOTFOUND');
    },
  });
  assert.equal(rejected.ok, false);

  for (const records of [[], null, undefined, '1.1.1.1']) {
    const result = await resolveAndGuardUrl('https://example.com/', {
      lookup: async () => records,
    });
    assert.equal(result.ok, false, `应拒绝异常解析结果: ${String(records)}`);
  }
});

test('resolveAndGuardUrl 放行公网 A/AAAA 记录并返回可钉扎地址', async () => {
  const result = await resolveAndGuardUrl('https://github.com/pulls', {
    lookup: mockLookup(['140.82.112.4', '2606:4700:4700::1111']),
  });
  assert.equal(result.ok, true);
  assert.equal(result.url, 'https://github.com/pulls');
  assert.deepEqual(result.addresses, ['140.82.112.4', '2606:4700:4700::1111']);
});

test('resolveAndGuardUrl 对公网 IP 字面量直接校验，不触发 DNS 解析', async () => {
  const lookup = async () => {
    throw new Error('不应调用 lookup');
  };
  const allowed = await resolveAndGuardUrl('https://1.1.1.1/', { lookup });
  assert.equal(allowed.ok, true);
  assert.deepEqual(allowed.addresses, ['1.1.1.1']);

  const blocked = await resolveAndGuardUrl('http://127.0.0.1/', { lookup });
  assert.equal(blocked.ok, false);
});
