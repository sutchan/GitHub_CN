/**
 * url-guard 字面量归一化与 SSRF 基础拦截单测
 * @file scripts/collect-tests/url-guard.test.cjs
 * @description 覆盖非常规 IPv4 字面量、IPv4-mapped IPv6 与本机/内网主机名；
 *   仅断言稳定 API（guardUrl().ok），不绑定具体拒绝原因文案。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const { guardUrl } = require('../../src/lib/collect/url-guard.js');

/** 应被拒绝的本机 / 内网 / 云元数据字面量 */
const BLOCKED_LITERALS = [
  'http://127.0.0.1/',
  'http://127.1/',
  'http://017700000001/',
  'http://2130706433/',
  'http://0x7f000001/',
  'http://2852039166/', // 169.254.169.254（十进制）
  'http://0xA9FEA9FE/', // 169.254.169.254（十六进制）
  'http://169.254.169.254/latest/meta-data/',
  'http://[::1]/',
  'http://[::]/',
  'http://[::ffff:127.0.0.1]/',
  'http://[::ffff:7f00:1]/',
  'http://[::ffff:a9fe:a9fe]/',
  'http://[fc00::1]/',
  'http://[fe80::1]/',
  'http://localhost/',
  'http://localhost./',
  'http://metadata.google.internal/',
  'http://10.0.0.1/',
  'http://192.168.1.1/',
  'http://100.64.0.1/',
];

/** 应放行的公网地址 */
const ALLOWED_LITERALS = ['https://github.com/', 'https://docs.github.com/en', 'https://1.1.1.1/'];

test('guardUrl 拒绝本机、内网与非常规 IP 字面量', () => {
  for (const input of BLOCKED_LITERALS) {
    assert.equal(guardUrl(input).ok, false, `应拒绝: ${input}`);
  }
});

test('guardUrl 放行公网 http(s) 地址并返回规范化 URL', () => {
  for (const input of ALLOWED_LITERALS) {
    const result = guardUrl(input);
    assert.equal(result.ok, true, `应放行: ${input}`);
    assert.equal(result.url, new URL(input).toString());
  }
});

test('guardUrl 拒绝非 http(s) 协议与空输入', () => {
  for (const input of ['', '   ', null, undefined, 42, 'file:///etc/passwd', 'ftp://github.com/']) {
    assert.equal(guardUrl(input).ok, false, `应拒绝: ${String(input)}`);
  }
});
