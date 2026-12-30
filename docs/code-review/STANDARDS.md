# 代码审查标准 (Code Review Standards)

> 版本：**v2.6.1** ｜ 版本权威源：`package.json`（发布 / 门禁）、`src/userscript/version.js`（构建内联）
> 7 个版本槽位由 `node scripts/check-version-consistency.cjs` 统一校验（清单见 [development.md §8.2](../development.md#82-版本同步清单)）

本文是**审查判定语义的唯一权威**（问题优先级、检查清单、项目特定规范、审查意见示例）。流程 / 角色 / SLA / 指标见 [PROCESS.md](./PROCESS.md)，快速清单见 [CHECKLIST.md](./CHECKLIST.md)；编码规范本身以 [coding-style.md](../coding-style.md) 为准，本文不复制其正文。

## 目录

- [1. 概述](#1-概述)
- [2. 审查原则](#2-审查原则)
- [3. 问题优先级定义](#3-问题优先级定义)
  - [3.1 🔴 Blocker（必须修复）](#31--blocker必须修复)
  - [3.2 🟡 Suggestion（应该修复）](#32--suggestion应该修复)
  - [3.3 💭 Nit（锦上添花）](#33--nit锦上添花)
- [4. 详细检查清单](#4-详细检查清单)
  - [4.1 正确性](#41-正确性)
  - [4.2 安全性](#42-安全性)
  - [4.3 可维护性](#43-可维护性)
  - [4.4 性能](#44-性能)
  - [4.5 测试](#45-测试)
  - [4.6 架构与设计](#46-架构与设计)
  - [4.7 代码风格](#47-代码风格)
- [5. 项目特定规范](#5-项目特定规范)
  - [5.1 用户脚本（Userscript）特殊检查点](#51-用户脚本userscript特殊检查点)
  - [5.2 采集工作台与自托管采集服务检查点](#52-采集工作台与自托管采集服务检查点)
- [6. 审查意见示例](#6-审查意见示例)
- [7. 职责划分](#7-职责划分)
- [8. 参考资料](#8-参考资料)
- [9. 更新日志](#9-更新日志)

---

## 1. 概述

代码审查的目标：

- 提高代码质量 — 及早发现缺陷与设计问题
- 知识共享 — 团队成员了解不同模块的改动
- 保持一致性 — 统一的代码风格与架构决策
- 降低维护成本 — 可读性好的代码更容易维护
- 团队成长 — 通过审查互相学习最佳实践

适用范围：所有提交到 `main` 分支的 PR（新功能、Bug 修复、重构、性能优化、代码相关文档更新）。

---

## 2. 审查原则

1. **建设性而非批判性** — 针对代码而非作者；示例：不说「这代码写得什么鬼」，而说「这个函数逻辑较复杂，建议拆分为单一职责的小函数」。
2. **解释「为什么」** — 只说「这里要改」不合格；应说明风险与理由（如「直接 innerHTML 存在 XSS 风险，建议 textContent 或转义」）。
3. **区分必须修改与建议改进** — 使用下文定义的三级优先级标记。
4. **认可好的代码** — 只指出问题不表扬，会打击协作积极性；好的实践值得明确肯定。
5. **及时响应** — SLA 见 [PROCESS.md](./PROCESS.md)「角色与职责」（作者 24 小时内回应意见；审查者首次回应 1 个工作日、完成 2 个工作日、紧急 4 小时）。

---

## 3. 问题优先级定义

### 3.1 🔴 Blocker（必须修复）

定义：必须修复后才能合并，通常涉及：

- 安全漏洞（XSS、SSRF / DNS rebinding、Cookie 越界、注入、敏感信息泄露）
- 功能缺陷、数据丢失风险（如导入覆盖已有译文）
- 未处理的 Promise rejection、内存泄漏
- 破坏公共 API、缺少关键错误处理
- 破坏版本一致性或用户脚本产物与源码一致性

处理：必须修改并重新审查后才能合并。

### 3.2 🟡 Suggestion（应该修复）

定义：建议修复，可由作者与审查者协商后合并。处理方式：立即修复 / 记录为 Tech Debt 先合并 / 证明当前实现合理。

示例：可提取的重复代码、不清晰的命名、缺少单元测试、可优化但不影响正常使用的性能、不直观的逻辑。

### 3.3 💭 Nit（锦上添花）

定义：可选改进，多为个人风格偏好；作者可自行决定是否接受，不阻塞合并。

---

## 4. 详细检查清单

### 4.1 正确性

Blocker：

- 逻辑正确实现了预期功能
- 边缘情况（`null` / `undefined` / 空数组 / 畸形 JSON / 非法数组元素）已处理
- 异步（Promise / async-await）错误被捕获并处理
- 边界条件正确（off-by-one）
- 输入做了必要类型校验

```javascript
// ❌ 未处理异步错误
async function fetchData() {
  const data = await fetch('/api/data');
  return data.json();
}

// ✅ 处理了异步错误与非 2xx 状态
async function fetchData() {
  try {
    const data = await fetch('/api/data');
    if (!data.ok) throw new Error(`HTTP ${data.status}`);
    return await data.json();
  } catch (error) {
    console.error('Failed to fetch data:', error);
    throw error;
  }
}
```

Suggestion：冗余逻辑 / 死代码；算法选择；过度设计。

### 4.2 安全性

Blocker（与 [coding-style.md §17 安全红线](../coding-style.md#17-安全红线) 一致）：

- XSS：用户输入不进 `innerHTML` / `eval()`（原型内插值用 `esc()` 助手）
- 请求体必须校验后使用（1 MiB 上限、`cookies` / `data` 字段校验）与必要转义
- 不提交 API Key、密码、Token、Cookie；令牌仅经环境变量注入且日志脱敏
- **SSRF 与 DNS rebinding 纵深防御**：用户可控 URL 经 `url-guard.js` 字面量校验、`url-guard-resolve.js` 出网前解析全部 A/AAAA 并拒绝私网 / 回环 / 元数据 / 保留地址；Node fetch 由 `fetch-pinned.js` 通过 `lookup` 回调钉扎公网 IP（缺 pin fail-closed），Chromium 由 `--host-resolver-rules="MAP <host> <ip>, MAP * ~NOTFOUND"` 限制解析；逐跳重定向重校验
- **Cookie 边界**：`buildCookieHeader(target, cookies, originHost)` 按当前 URL 重算，host-only cookie 绑定初始主机，域限定 cookie 落在点边界，跨域跳转清空 Cookie
- **鉴权、限流与来源控制**：公网部署 `COLLECT_SERVICE_TOKEN` 两端同值；非回环监听无令牌拒绝启动；`COLLECT_SERVICE_ALLOW_IPS` 来源白名单、每 IP 限流（桶满拒绝新桶）、Express 未启用 `trust proxy`；`api-guard.ts` 仅接受可信单值 IP 头
- 保留响应 CSP 与 `upgrade-insecure-requests`，不放宽 `object-src 'none'` / `base-uri 'self'` / `form-action 'self'`

```javascript
// ❌ XSS 漏洞
element.innerHTML = userInput;

// ✅ 使用 textContent
element.textContent = userInput;

// ❌ eval 执行用户输入
eval(userInput);

// ✅ JSON.parse 并捕获异常
try {
  const data = JSON.parse(userInput);
} catch (error) {
  console.error('Invalid JSON');
}
```

Suggestion：错误信息是否泄露敏感信息；过时加密算法。

### 4.3 可维护性

Blocker：可读性（6 个月后还能看懂）；魔法数字未提取为具名常量。

```javascript
// ❌ 魔法数字
if (user.age > 18) { /* … */ }

// ✅ 具名常量
const MIN_ADULT_AGE = 18;
if (user.age > MIN_ADULT_AGE) { /* … */ }
```

Suggestion（数值约束以 `eslint/rules/*.js` 与行数门禁实际配置为准）：

- 函数 ≤ 150 有效行（`max-lines-per-function`）
- 单文件 ≤ 200 行（`npm run lint:length` 强制；仅代码文件，文档不拆分）
- 命名清晰；复杂逻辑有注释；重复代码可提取

```javascript
// ❌ 含义不明
const d = Date.now();
function proc(data) { /* … */ }

// ✅ 清晰明了
const currentTime = Date.now();
function processTranslationData(data) { /* … */ }
```

Nit：注释格式一致性；解释显而易见行为的多余注释。

### 4.4 性能

Blocker：内存泄漏（事件监听器 / 定时器 / SSE reader 锁 / 浏览器槽位未清理）；无限循环 / 递归风险；加载不必要的大资源。

```javascript
// ❌ 泄漏：添加后从不移除
element.addEventListener('click', handleClick);

// ✅ 成对添加 / 移除（组件卸载、元素销毁时）
element.addEventListener('click', handleClick);
element.removeEventListener('click', handleClick);
```

Suggestion：N+1 请求 / 重复计算；O(n²) 及以上复杂度；缓存机会；频繁 DOM 操作引发重排。

```javascript
// ❌ 循环内逐个 append 触发多次重排
items.forEach((item) => {
  const div = document.createElement('div');
  div.textContent = item;
  container.appendChild(div);
});

// ✅ DocumentFragment 一次性挂载
const fragment = document.createDocumentFragment();
items.forEach((item) => {
  const div = document.createElement('div');
  div.textContent = item;
  fragment.appendChild(div);
});
container.appendChild(fragment);
```

### 4.5 测试

Blocker：核心路径有测试覆盖；Bug 修复与安全修复附带回归测试；采集核心新增行为补充 `scripts/collect-tests/*.test.cjs`（Node 内置 `node:test`，当前 27 个用例）；改动用户脚本产物后通过 `npm run check:artifact`。

Suggestion：覆盖充分性；测试可靠性（误报 / 漏报）；边界输入断言。当前**未设置覆盖率门禁**，不得在评审中要求或声称覆盖率达标。

### 4.6 架构与设计

Blocker：单一职责；破坏现有公共 API；新增用户脚本模块未接入依赖图（或未经 `ALLOWED_ORPHANS` 白名单）、引入循环引用。

Suggestion：设计模式选择；模块化与扩展性。

### 4.7 代码风格

Suggestion：与项目规范一致；通过 ESLint 与 Prettier（`npm run lint`、`npm run format:check`）。

Nit：工具未覆盖的个人偏好。

注意：项目已配置 ESLint + Prettier，风格类问题应低优先级处理（工具自动修复），审查重心放在质量与安全上。

---

## 5. 项目特定规范

### 5.1 用户脚本（Userscript）特殊检查点

1. **浏览器兼容性**

   - 新 API 使用前确认目标浏览器基线（以仓库现有代码与用户脚本运行环境为准），避免引入需要 polyfill 的特性；
   - 确需新 API 时在 PR 中说明兼容性依据。

2. **性能影响**

   - 是否显著拖慢 GitHub 页面加载；
   - 长期驻留内存占用（缓存策略、监听器数量）；
   - DOM 操作是否高效（翻译热路径使用 Trie 部分匹配与缓存，避免全量扫描）。

3. **用户脚本元数据与产物**

   - `@match` 规则正确；
   - `@grant` 权限最小必要；
   - 产物 `@version` 与 `package.json`（发布 / 门禁权威源）、`src/userscript/version.js`（构建内联源）一致：7 个版本槽位由 `node scripts/check-version-consistency.cjs` 校验，`npm run check:artifact` 在内存按源码重建并与工作区及 HEAD 产物逐字节比对、执行 `node --check`，二者均由 `npm run validate` 与 CI 守护。

### 5.2 采集工作台与自托管采集服务检查点

- **SSE 状态机与资源释放**：`log` / `progress` / `term` / `done` / `error` 事件契约一致；消费者取消时 `reader.cancel()` / `releaseLock()` 与浏览器槽位释放正确，连发请求不污染新会话。
- **无浏览器回退**：服务端 fetch 保留超时、响应体上限、逐跳 SSRF 校验与 DNS 钉扎。
- **自托管采集服务**：默认仅绑定 `127.0.0.1`；非回环必须配 `COLLECT_SERVICE_TOKEN`；按需配置 `COLLECT_SERVICE_ALLOW_IPS`、`COLLECT_SERVICE_RATE_LIMIT` / `COLLECT_SERVICE_RATE_WINDOW_MS`、`COLLECT_PINNED_HOSTS`、`COLLECT_SERVICE_STRICT`；1 MiB body 与字段校验。详见 [collect-service.md §3](../collect-service.md#3-服务端部署servercollect-service)。
- **词典数据完整性**：采集导出 JSON 导入不得把未译词条当 `value=key` 覆盖已有中文译文。

---

## 6. 审查意见示例

好的审查意见：具体（位置明确）、有理由（解释风险）、可操作（给出建议）、尊重（假设善意）。

示例 1（安全）：

```markdown
🔴 **Security: XSS Vulnerability**
Line 42: User input is directly inserted into innerHTML.

**Why:** This allows attackers to inject malicious scripts.

**Suggestion:**
Replace with `textContent` or sanitize before insertion.
```

示例 2（可维护性）：

```markdown
🟡 **Maintainability: Function Too Long**
Lines 10-80: `processTranslation()` is 70 lines long and does multiple things.

**Why:** Long functions are harder to test, understand, and maintain.

**Suggestion:**
Consider extracting `validateInput()` / `fetchDictionary()` / `applyTranslation()`.
```

示例 3（性能）：

```markdown
🟡 **Performance: Potential N+1 Query**
Line 38: Fetching user details inside a loop.

**Why:** N sequential requests amplify latency.

**Suggestion:**
Batch with `fetchUsersBatch(userIds)`.
```

示例 4（Nit）：

```markdown
💭 **Nit: Naming**
Line 12: Consider renaming `temp` to `translatedText`.

**Note:** Minor suggestion, feel free to keep `temp` if you prefer.
```

示例 5（表扬）：

```markdown
👍 The error handling in `dictionaryManager.js` is very robust —
categorizing errors by severity will make debugging much easier.
```

---

## 7. 职责划分

**作者**：提交前自检（`npm test` = `lint` → `lint:length` → `lint:dict` → `lint:i18n` → `test:unit` → `build`，另按改动跑 `npm run validate` / `check-version-consistency.cjs`，无调试遗留、无敏感信息、文档已同步）；24 小时内响应审查意见；尊重审查者。

**审查者**：按本标准及时审查；建设性反馈；认可优点；决定批准与否。数量要求与 SLA 见 [PROCESS.md](./PROCESS.md)，逐项核对见 [CHECKLIST.md](./CHECKLIST.md)。

**团队 Lead**：争议仲裁；按季度回顾流程指标并更新标准；帮助新成员上手。

---

## 8. 参考资料

- [Google Code Review Guide](https://google.github.io/eng-practices/review/)
- [Effective Code Reviews Without the Pain](https://www.developer.com/design/effective-code-reviews/)
- [Best Practices for Code Review](https://smartbear.com/learn/code-review/best-practices-for-peer-code-review/)

---

## 9. 更新日志

| 版本 | 日期 | 变更内容 |
|------|------|----------|
| 1.0.0 | 2026-09-30 | 初始版本（阈值对齐 coding-style.md） |
| 1.13.32 | 2026-11-08 | SSOT 复核：SLA 改引用 PROCESS.md 并对齐数值；移除与正文重复的效率指标表；修正与代码现状不符的「可选链不兼容」示例；元数据检查项对齐 build 编号规范；去除装饰性 emoji，横幅格式对齐标准 |
| 2.6.1 | 2026-12-30 | 版本权威源统一为 `package.json`（发布 / 门禁）+ `src/userscript/version.js`（构建内联）与 7 槽位校验；补 SSRF DNS 钉扎、Cookie 边界、限流与来源白名单、CSP、采集单测与产物一致性评审要点；统一章节结构 |
