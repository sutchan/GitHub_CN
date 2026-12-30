/**
 * 浏览器并发信号量单测
 * @file scripts/collect-tests/browser-semaphore.test.cjs
 * @description 覆盖槽位获取/释放、取消等待者与释放时的直接交接。
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  acquireBrowserSlot,
  releaseBrowserSlot,
} = require('../../src/lib/collect/browser-semaphore.js');

test('acquireBrowserSlot 对已取消信号立即拒绝且不占用槽位', async () => {
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(acquireBrowserSlot(ac.signal), /取消/);
  await acquireBrowserSlot();
  await acquireBrowserSlot();
  releaseBrowserSlot();
  releaseBrowserSlot();
});

test('acquireBrowserSlot 等待中收到 abort 时 reject', async () => {
  await acquireBrowserSlot();
  await acquireBrowserSlot();

  const ac = new AbortController();
  const waiting = acquireBrowserSlot(ac.signal);
  ac.abort();
  await assert.rejects(waiting, /取消/);

  releaseBrowserSlot();
  releaseBrowserSlot();
  // 全部释放后应可再次占满两个槽位，证明计数未泄漏
  await acquireBrowserSlot();
  await acquireBrowserSlot();
  releaseBrowserSlot();
  releaseBrowserSlot();
});

test('releaseBrowserSlot 将槽位直接交接给排队等待者', async () => {
  await acquireBrowserSlot();
  await acquireBrowserSlot();
  const waiting = acquireBrowserSlot();
  releaseBrowserSlot();
  await waiting; // 交接后持有一个槽位
  releaseBrowserSlot();
  releaseBrowserSlot();
  // 再次占满两个槽位以确认无计数抖动
  await acquireBrowserSlot();
  await acquireBrowserSlot();
  releaseBrowserSlot();
  releaseBrowserSlot();
});
