# GitHub 中文用户脚本（离线词典·不动机翻）

GitHub 简体中文用户脚本（Userscript）：内置本地词典，将 `github.com` 与 `docs.github.com` 的界面文案翻译为简体中文。翻译过程离线、不上传页面内容、不改变页面布局，只做术语级替换而非整页机翻。

[![License: GPL-2.0](https://img.shields.io/github/license/sutchan/GitHub_CN?color=blue)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/sutchan/GitHub_CN?display_name=tag&color=green)](https://github.com/sutchan/GitHub_CN/releases)
[![Stars](https://img.shields.io/github/stars/sutchan/GitHub_CN?color=yellow)](https://github.com/sutchan/GitHub_CN/stargazers)

![GitHub 中文用户脚本：GitHub 全站界面一键汉化，离线词典不动机翻](docs/assets/social-preview.jpg)

> 当前版本：**v2.6.1**（版本单一来源：`src/userscript/version.js`）

## 目录

- [核心特性](#核心特性)
- [安装](#安装)
- [使用](#使用)
- [配置项](#配置项)
- [词典采集工作台](#词典采集工作台)
- [常见问题](#常见问题)
- [开发与验证](#开发与验证)
- [相关链接](#相关链接)
- [许可证](#许可证)

## 核心特性

| 特性 | 说明 |
|------|------|
| 离线词典汉化 | 内置 28 个分册、2295 条界面词条，本地查表翻译；仅「检查更新」访问 `raw.githubusercontent.com` |
| 中英文一键切换 | 悬浮胶囊左侧「中 / EN」分段、配置面板「页面语言」或脚本菜单即时切换中文译文与英文原文；切英文还原已翻文本/属性并暂停后续翻译，偏好持久化到本机 `localStorage` |
| 覆盖范围 | 仓库、Issues、Pull Request、Actions、Projects、设置、通知、Codespaces、Explore、Wiki；私有仓库可用，自建 GitHub Enterprise 不支持 |
| 正文术语补译 | 仅对 README / 文件页 / Wiki 的 `.markdown-body` 做词典命中词的替换，跳过代码块、行内代码与链接地址；可单独关闭 |
| 部分匹配 | 基于 Trie 的句内词汇替换，可关闭；超过 120 字符的长文本只做精确匹配，避免误伤 |
| 动态内容 | 单一 `MutationObserver` 跟随 SPA 路由与懒加载渲染；React 回写原文后，下一轮对账自动恢复中文 |
| 不破坏布局 | 只原地改写文本节点，不移动或摘除元素；注册表对账 + 时间片批处理 + 变更队列去重，避免拖慢页面 |
| 配置面板与焦点管理 | 右下角可拖动合并悬浮胶囊（左「中 / EN」语言切换、右齿轮打开配置面板，位置持久化到本机）；面板提供 `Esc` 关闭、Tab / Shift+Tab 焦点循环与关闭后焦点还原；「重置默认」同步恢复默认设置、复选框显示与语言模式（回中文并重译），胶囊位置作为布局偏好保留 |

## 安装

1. 安装脚本管理器（Tampermonkey / Violentmonkey / Greasemonkey 等）。
2. 点击 **[一键安装](https://github.com/sutchan/GitHub_CN/raw/refs/heads/main/build/GitHub_zh-cn.user.js)**，在管理器中确认「安装」；也可从 [GreasyFork](https://greasyfork.org/zh-CN/scripts/610968) 安装。安装地址指向仓库内构建产物 `build/GitHub_zh-cn.user.js`。
3. 打开或刷新任意 GitHub 页面即生效（`@run-at document-idle`，首次加载可能延迟 1–2 秒）。

## 使用

- 页面自动汉化；右下角为可拖动的合并悬浮胶囊：左侧「中 / EN」切换语言，右侧齿轮打开配置面板（位置会记忆并限制在视口内），脚本管理器菜单中也可使用「打开配置面板」「立即翻译页面」「切换中文 / English」。
- 点击「中 / EN」胶囊切换中文译文与英文原文：切到英文会还原已译内容并暂停后续翻译，切回中文立即重译；语言模式保存在本机 `localStorage` 并在页面刷新后恢复。
- 配置面板打开后焦点移入面板，按 `Esc` 关闭或点击「保存设置」后焦点还原到原控件；Tab / Shift+Tab 在面板内循环，遮罩阻断背景交互。
- 点击「重置默认」会清除已保存的用户配置、将各开关恢复默认并复位语言模式为中文（触发重译）；胶囊位置属界面布局偏好，保留不动。
- 从仓库页跳转到 Issues、PR、设置或个人 / 组织页时，新渲染的菜单、标签栏与懒加载内容会自动补译。
- 如只想翻译界面、不改 README 正文，在面板关闭「翻译页面内容（README / 文件正文）」。

## 配置项

### 用户脚本面板

| 选项 | 默认 | 说明 |
|------|------|------|
| 启用调试模式 | 关 | 在控制台输出调试日志 |
| 启用部分匹配 | 开 | 句内词典词汇替换（基于 Trie） |
| 翻译页面内容（README / 文件正文） | 开 | `.markdown-body` 内的术语级补译 |
| 自动检查更新 | 开 | 每 24 小时检查一次脚本更新 |
| 启用翻译缓存 | 开 | 缓存已查询的词条结果 |

### 工作台环境变量（可选）

| 变量 | 用途 | 默认 |
|------|------|------|
| `COLLECT_API_TOKEN` | 配置后 `/api/collect`、`/api/batch-collect`、`/api/dictionary/suggest` 要求 `Authorization: Bearer <token>` | 未配置→不鉴权 |
| `COLLECT_RATE_LIMIT` / `COLLECT_RATE_WINDOW_MS` | 采集 / 词典接口每 IP 限流次数与窗口 | `30` 次 / `60000` ms |
| `COLLECT_TRUSTED_IP_HEADER` | 位于 Cloudflare / EdgeOne / Nginx 之后时，指定边缘覆写的真实 IP 头（如 `cf-connecting-ip`） | 未配置→不信任代理头 |
| `COLLECT_SERVICE_URL` | 工作台将采集请求代理到独立采集服务并透传 SSE；代理不可用时回退本地采集 | 未配置→本地采集 |
| `COLLECT_SERVICE_HOST` | 独立采集服务监听地址；绑定非回环地址时必须配置 `COLLECT_SERVICE_TOKEN` | `127.0.0.1` |
| `COLLECT_SERVICE_PORT` | 独立采集服务监听端口 | `8787` |
| `COLLECT_SERVICE_TOKEN` | 独立采集服务鉴权密钥；绑定非回环地址必填，工作台与采集服务须配置同一值 | 未配置→仅回环监听时不鉴权 |
| `COLLECT_SERVICE_ALLOW_IPS` | 独立采集服务可选来源 IP / IPv4 CIDR 白名单（逗号分隔） | 未配置→不限制 |
| `COLLECT_SERVICE_STRICT` | 设为 `1` 时上游代理失败不回退本地采集，直接返回 `502` 或上游错误 | 未配置→自动回退本地采集 |
| `GHZH_LLM_KEY` | 词典建议的可选 LLM 增强（OpenAI 兼容接口）；失败时降级为仅翻译记忆。可用 `GHZH_LLM_ENDPOINT` / `GHZH_LLM_MODEL` / `GHZH_LLM_TIMEOUT_MS` 覆盖端点、模型与超时 | 未配置→仅翻译记忆 |

## 词典采集工作台

仓库附带基于 Next.js 16 的词典采集工作台，用于从 GitHub 原生界面抓取 UI 词条并沉淀为本地词典，不参与用户脚本运行。

```bash
npm ci
npm run dev              # http://localhost:3000
npm run collect-service  # 可选：启动独立采集服务（默认端口 8787）
```

- 能力：探针脚本复制 → 文本 / 批量 URL 采集 → SSE 实时日志与进度 → 词条预览与导出；分析在服务端进程内完成，与用户脚本共用同一份词典数据。
- 批量 URL 采集优先使用可选依赖 `puppeteer-core` 与本机 Chrome / Edge；无浏览器环境自动回退服务端 `fetch`（逐跳重定向与 SSRF 校验、轻量 HTML 文本提取）。
- 自托管采集服务适合需要真实浏览器渲染或集中分流的场景；配置 `COLLECT_SERVICE_URL` 后工作台代理其 SSE 接口，上游不可用时回退本地采集。公网部署请同时配置 `COLLECT_API_TOKEN` 与 `COLLECT_SERVICE_TOKEN`，详见 [deployment.md](docs/deployment.md)。

## 常见问题

**安装后仍显示英文？** 确认脚本已启用并硬刷新（`Ctrl+F5`）。仅 `github.com` 与 `docs.github.com` 生效，自建 GitHub Enterprise 域名不支持。

**会改写代码块、仓库名或提交信息吗？** 不会。仅替换界面文案与正文命中的词条，代码块、行内代码、链接地址、仓库名、分支名与提交信息保持原文；长英文句子不做整句机翻。

**和浏览器整页翻译有什么区别？** 整页机翻会连带改写代码、仓库名与分支名；本项目使用本地词典做术语级替换，结果稳定可预期。

**会拖慢 GitHub 吗？** 不做全页扫描，只处理可见的直接文本节点，容器节点不做文本快照；长文本不做部分匹配。压测中 6000+ 节点、4500 候选元素约 1.3 秒完成首轮翻译。

**如何更新？** 脚本每 24 小时自动检查一次，也可重新点击「一键安装」。若此前安装的是旧文件名 `GitHub_i18n.user.js` 或 2.2.0 之前指向旧仓库名的 `@namespace` 版本，可能无法自动更新，请通过一键安装链接或 GreasyFork 重新安装新脚本。

**如何补词条或反馈？** 词典按分册位于 `src/dictionaries/`（清单见 `registry.js`），键保持页面原文、值为简体中文；修改后执行 `npm run lint:dict` 与 `npm run lint:i18n`，按 [CONTRIBUTING.md](.github/CONTRIBUTING.md) 提交 PR，或到 [Issues](https://github.com/sutchan/GitHub_CN/issues) 反馈原文与期望译法。

**可以商用或二次分发吗？** 可以，但须遵守 [GPL-2.0](LICENSE)：分发衍生物需保留相同许可并公开源码。

## 开发与验证

```bash
git clone https://github.com/sutchan/GitHub_CN.git
cd GitHub_CN
npm ci
npm test
```

| 命令 | 说明 |
|------|------|
| `npm run build` / `build:web` | 构建 Next.js 工作台 |
| `npm run build:userscript` | 构建用户脚本 → `build/GitHub_zh-cn.user.js`（须纳入版本控制） |
| `npm run dev` | 启动工作台（`http://localhost:3000`） |
| `npm run lint` / `format:check` / `typecheck` | 代码检查 / 格式校验 / TypeScript 类型检查 |
| `npm run lint:length` | 单文件行数门禁（≤ 200 行） |
| `npm run lint:dict` / `lint:i18n` | 词典结构校验 / 翻译抽样回归 |
| `npm run validate` | 词典结构 + 翻译抽样 + 采集核心单测 + 构建产物完整性校验 |
| `npm test` | lint → 行数门禁 → 词典 / 翻译校验 → 采集核心单测 → 工作台构建 |
| `npm run dict:collect -- <文件>` | 从指定文本文件采集待翻译词条 |
| `npm run collect-service` | 启动独立采集服务（默认端口 8787） |

贡献流程与审查要求见 [CONTRIBUTING.md](.github/CONTRIBUTING.md)，行为规范见 [CODE_OF_CONDUCT.md](.github/CODE_OF_CONDUCT.md)，开发规范入口见 [docs/development.md](docs/development.md) 与 [docs/coding-style.md](docs/coding-style.md)。

## 相关链接

| 资源 | 链接 |
|------|------|
| 安装（最新产物） | [build/GitHub_zh-cn.user.js](https://github.com/sutchan/GitHub_CN/raw/refs/heads/main/build/GitHub_zh-cn.user.js) · [GreasyFork](https://greasyfork.org/zh-CN/scripts/610968) |
| 版本记录 | [CHANGELOG.md](CHANGELOG.md) · [Releases](https://github.com/sutchan/GitHub_CN/releases) |
| 问题与建议 | [Issues](https://github.com/sutchan/GitHub_CN/issues) · [SUPPORT.md](.github/SUPPORT.md) |
| 安全漏洞 | [SECURITY.md](.github/SECURITY.md)（请勿公开提交） |
| 文档与架构 | [docs/README.md](docs/README.md) · [docs/project.md](docs/project.md) · [docs/architecture.md](docs/architecture.md) |
| API 契约 | [docs/api.md](docs/api.md) · [docs/openapi.yaml](docs/openapi.yaml) |
| 原型与设计 | [docs/prototype.md](docs/prototype.md) |
| 部署与自托管服务 | [docs/deployment.md](docs/deployment.md) · [docs/collect-service.md](docs/collect-service.md) |
| 发布流程 | [docs/release-process.md](docs/release-process.md) |
| AI 可读摘要 | [llms.txt](llms.txt) |

## 许可证

[GNU General Public License v2.0](LICENSE)。分发衍生物需保留同一许可并公开源码。
