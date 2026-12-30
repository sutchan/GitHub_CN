# 代码审查快速检查清单 (Quick Checklist)

> 版本：**v2.6.1** ｜ 版本权威源：`package.json`（发布 / 门禁）、`src/userscript/version.js`（构建内联）
> 7 个版本槽位由 `node scripts/check-version-consistency.cjs` 统一校验（清单见 [development.md §8.2](../development.md#82-版本同步清单)）
>
> 本清单由 [STANDARDS.md](./STANDARDS.md) 派生，供审查时快速逐项核对；判定语义以标准为唯一权威，门禁命令以 [development.md §2](../development.md#2-命令速查) 与 `package.json` 的 `scripts` 为准。打印或在第二屏保持打开均可。

## 目录

- [1. 作者自检](#1-作者自检)
  - [1.1 本地门禁](#11-本地门禁)
  - [1.2 提交前核对](#12-提交前核对)
- [2. 🔴 Blockers (必须修复)](#2--blockers-必须修复)
  - [2.1 正确性](#21-正确性)
  - [2.2 安全性](#22-安全性)
  - [2.3 可靠性](#23-可靠性)
- [3. 🟡 Suggestions (建议修复)](#3--suggestions-建议修复)
  - [3.1 可维护性](#31-可维护性)
  - [3.2 性能](#32-性能)
  - [3.3 测试](#33-测试)
- [4. 💭 Nits (锦上添花)](#4--nits-锦上添花)
- [5. 项目特定检查点](#5-项目特定检查点)
  - [5.1 用户脚本特殊检查](#51-用户脚本特殊检查)
  - [5.2 采集工作台与服务端链路检查](#52-采集工作台与服务端链路检查)
  - [5.3 构建、门禁与产物](#53-构建门禁与产物)
- [6. 审查意见模板](#6-审查意见模板)
- [7. 快速审查技巧](#7-快速审查技巧)
- [8. 不要做的事项](#8-不要做的事项)
- [9. 最终检查](#9-最终检查)

---

## 1. 作者自检

### 1.1 本地门禁

- [ ] `npm test`（`lint` → `lint:length` → `lint:dict` → `lint:i18n` → `test:unit` → `build`）
- [ ] `npm run format:check` 与 `npm run typecheck`
- [ ] `npm run validate`（词典完整性 + 翻译抽样 + 27 个采集核心单测 + `npm run check:artifact`）
- [ ] 涉及版本改动：`node scripts/check-version-consistency.cjs`（7 槽位含产物 `@version`）
- [ ] 涉及产物改动：`npm run build:userscript` 重建后重跑 `npm run check:artifact`（源码内存重建 + 工作区 / HEAD 逐字节比对 + `node --check`）
- [ ] CI 对齐类改动：`node scripts/check-handoff-state.cjs`、`npm run check:temps`、`node scripts/check-prompt-alignment.cjs`、`node scripts/check-repo-name.cjs`

### 1.2 提交前核对

- [ ] 无遗留 `console.log` 调试输出与 `debugger`
- [ ] 无硬编码敏感信息（令牌、Cookie、内网地址）
- [ ] 涉及公开行为 / 命令 / 目录 / API / 环境变量的改动已同步对应 SSOT 文档

---

## 2. 🔴 Blockers (必须修复)

### 2.1 正确性

- [ ] 逻辑是否正确实现了预期功能？
- [ ] 是否处理了边缘情况（null、undefined、空数组）？
- [ ] 异步代码（Promise/async-await）是否正确处理错误？
- [ ] 是否有明显的 off-by-one 错误？

### 2.2 安全性

- [ ] 是否避免了 XSS 风险（innerHTML、eval；原型内插值用 `esc()`）？
- [ ] 是否验证了用户输入（含请求体 1 MiB 上限与字段结构校验）？
- [ ] 是否意外提交了敏感信息（API Key、令牌、Cookie、密码）？
- [ ] 是否进行了适当的权限检查（Bearer 恒定时间比对、来源白名单、限流）？
- [ ] 用户可控 URL 是否经 SSRF 纵深防御：`url-guard.js` 字面量校验 + `url-guard-resolve.js` A/AAAA 解析与公网 IP 校验 + `fetch-pinned.js` `lookup` IP 钉扎或 Chromium `--host-resolver-rules`（fail-closed）？
- [ ] 逐跳重定向是否重新校验 URL，且 `buildCookieHeader` 域边界与跨域 Cookie 剥离正确？
- [ ] 限流是否仅在配置可信单值 IP 头后信任代理来源，桶满时拒绝新桶而非淘汰活动桶？
- [ ] 是否保留 CSP 与 HTTPS 要求，不移除 `upgrade-insecure-requests` 或放宽 `object-src` / `base-uri` / `form-action`？

### 2.3 可靠性

- [ ] 是否有未捕获的异常？
- [ ] 是否有内存泄漏风险（未清理的事件监听器、定时器、SSE reader 锁 / 浏览器槽位）？
- [ ] 是否有无限循环/递归风险？

---

## 3. 🟡 Suggestions (建议修复)

### 3.1 可维护性

- [ ] 函数是否过长（建议 ≤ 150 有效行，与 `eslint/rules/core.js` 的 `max-lines-per-function` 一致）？
- [ ] 文件是否过大（≤ 200 行，由 `npm run lint:length` 强制；仅代码文件）？
- [ ] 变量/函数命名是否清晰？
- [ ] 是否有适当的注释（复杂逻辑）？
- [ ] 是否有重复代码可以提取？

### 3.2 性能

- [ ] 是否有不必要的重复计算？
- [ ] 是否有 N+1 查询问题？
- [ ] DOM 操作是否高效（使用 DocumentFragment）？
- [ ] 是否可以适当使用缓存？

### 3.3 测试

- [ ] 核心功能是否有测试覆盖（采集核心变更同步 `scripts/collect-tests/` 的 `node:test` 用例）？
- [ ] Bug 修复是否有回归测试？
- [ ] 安全修复（SSRF / Cookie 边界 / 鉴权限流）是否补充了对应断言？
- [ ] 测试是否可靠（用例独立、无真实网络与浏览器、无覆盖率达标宣称）？

---

## 4. 💭 Nits (锦上添花)

- [ ] 代码风格是否一致？
- [ ] 是否有多余的注释？
- [ ] 是否有可以改进的命名（个人偏好）？

---

## 5. 项目特定检查点

### 5.1 用户脚本特殊检查

- [ ] 是否兼容目标浏览器版本？
- [ ] 是否会显著拖慢页面加载？
- [ ] 长期运行是否会占用过多内存？
- [ ] `@match` 规则是否正确，`@grant` 权限是否必要？
- [ ] 产物 `@version` 与 `package.json` / `src/userscript/version.js` 一致（7 槽位由 `check-version-consistency.cjs` 校验，`npm run check:artifact` 守护产物与源码一致）？

### 5.2 采集工作台与服务端链路检查

- [ ] SSE 帧（`log` / `progress` / `term` / `done` / `error`）契约与前端消费状态机一致；消费者中断时释放 reader 与浏览器槽位？
- [ ] 无浏览器回退（服务端 fetch）是否保留超时、响应体上限、逐跳重定向与 Cookie 边界防护？
- [ ] 自托管采集服务非回环绑定是否强制 `COLLECT_SERVICE_TOKEN`，并配置 `COLLECT_SERVICE_ALLOW_IPS` / 限流 / 1 MiB body / `COLLECT_PINNED_HOSTS`？
- [ ] 采集导出 JSON 导入是否避免把未译词条当作 `value=key` 覆盖已有中文译文？

### 5.3 构建、门禁与产物

- [ ] `npm run lint`、`npm run format:check`、`npm run lint:length`、`npm run typecheck` 通过？
- [ ] `npm run test:unit`、`npm run check:artifact`、`npm run validate`、`npm test` 通过？
- [ ] `node scripts/check-version-consistency.cjs` 通过（7 槽位一致，产物缺失即失败）？
- [ ] `scripts/build/build.cjs` 无循环引用，新增模块已接入依赖图或列入 `ALLOWED_ORPHANS` 白名单？

---

## 6. 审查意见模板

### 6.1 Blocker 问题

```markdown
🔴 **[类别]: [问题标题]**
Line X: [具体描述问题]

**Why:** [解释为什么这是问题]

**Suggestion:**
[提供具体的修复建议和代码示例]
```

### 6.2 Suggestion 问题

```markdown
🟡 **[类别]: [问题标题]**
Line X: [具体描述问题]

**Why:** [解释为什么建议修改]

**Suggestion:**
[提供改进建议]
```

### 6.3 Nit 问题

```markdown
💭 **Nit: [问题标题]**
Line X: [描述]

**Note:** This is a minor suggestion, feel free to ignore.
```

### 6.4 表扬

```markdown
👍 **Great job!**
[具体说明哪里写得好]
```

---

## 7. 快速审查技巧

1. **先看整体** — 理解 PR 的目的和实现思路
2. **再看细节** — 逐行检查代码质量
3. **运行测试** — 确保功能正常（如果可能）
4. **保持友善** — 假设作者善意，友好地提出建议
5. **及时响应** — 不要拖延审查

---

## 8. 不要做的事项

- ❌ 不要只说"这不对"，要解释为什么
- ❌ 不要进行人身攻击或贬低
- ❌ 不要纠结于个人风格偏好（如果项目有统一规范）
- ❌ 不要 Block 只有 Nit 级别问题的 PR
- ❌ 不要在不理解的情况下随意批准

---

## 9. 最终检查

在批准 PR 前，确认：

- [ ] 所有 🔴 Blocker 问题已修复
- [ ] 所有 🟡 Suggestion 问题已讨论
- [ ] PR 描述清晰，理解了改动目的
- [ ] 代码质量符合要求
- [ ] 没有影响其他功能

---

**记住**: 代码审查是为了提高代码质量和帮助团队成长，不是批评或指责。
