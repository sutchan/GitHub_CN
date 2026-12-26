# 词典与贡献

用户脚本的全部翻译来自仓库内词典（`src/dictionaries/`），没有远程翻译服务。词条质量就是产品体验。

## 一、词典结构

分册清单只有一处权威来源：`src/dictionaries/registry.js`（名称、分组、合并顺序）。

| 文件 | 负责范围 |
|------|----------|
| `common/nav.js` | 全局导航、搜索、菜单、页脚链接 |
| `common/repo.js` | 仓库页 |
| `common/pr.js` | Pull Request 页 |
| `common/issue.js` | Issues 页 |
| `common/miscOrganization.js` | 组织与团队信息 |
| `common/miscMarketing.js` | 营销文案与首页 |
| `common/miscActions.js` | 通用操作与状态（含保存 / 取消 / 加载中） |
| `common/repoUi.js` | 仓库操作、提交与目录文案 |
| `common/profileActivity.js` | 个人页贡献图与活动辅助文案 |
| `common/marketingFooter.js` | 全站页脚与社交链接 |
| `explore.js` | Explore 页专有文案 |
| `marketplace.js` | Marketplace 分类、筛选与搜索 |
| `docsSite.js` | docs.github.com 导航、语言与页脚 |
| `marketingPages.js` | 营销页通用区块、FAQ 与法务文案 |
| `pricingCopilot.js` | Pricing / Copilot 方案与功能对比 |
| `pricingFeatures.js` | Pricing 对比表与方案说明长句 |
| `copilotPage.js` | Copilot 产品页长文案与 FAQ |
| `settingsProfile.js` | 设置侧栏、公开资料、账户 |
| `settingsPreferences.js` | 外观、无障碍、邮箱 |
| `settingsSecurity.js` | 通知、密码与身份验证、会话、SSH/GPG 密钥、互动与审查限制、已保存的回复 |
| `settingsBilling.js` | 账单和套餐 |
| `settingsWorkspace.js` | 组织与企业、仓库、代码空间、Copilot |
| `settingsDeveloper.js` | 开发者设置与应用 |
| `securityPages.js` | 仓库安全页：安全概览、安全政策、私有漏洞报告、安全公告与警报 |
| `repoSettings.js` | 仓库设置：导航、常规、访问与审核 |
| `repoSettingsProtection.js` | 仓库设置：分支保护、规则集、标签保护、部署密钥 |
| `repoSettingsAutomation.js` | 仓库设置：Actions、运行器、Webhook、环境、代码空间 |
| `repoSettingsPages.js` | 仓库设置：Pages、密钥与变量、安全扩展、GitHub 应用 |

规模：28 个分册、2292 条词条，跨分册重复键为 0。

## 二、加一条词条

1. 按归属选分册：全局界面词进 `nav` / `miscActions`，页面专属词进对应分册
2. 键保持**页面原文原样**（大小写、空格、标点都不改），值为简体中文
3. 插在同一主题的已有词条旁，保持文件 ≤ 200 行
4. 本地校验：

```bash
npm run lint:dict   # 未登记分册 / 跨分册重复键 / 非法词条 / 词条基线
npm run lint:i18n   # 用真实词典跑 18 条抽样
```

## 三、翻译原则

- 与 GitHub 官方中文文档的术语保持一致，其次采用技术社区通用译法
- 简洁：按钮与菜单优先 2–4 个字，避免长句
- 专有名词保持原文：GitHub、Git、Codespaces、Pull Request（在需要精确指代时保留英文）
- 同一原文在不同上下文有不同含义时，按页面分册区分，不要复用同一条

常用对照：Repository 仓库 · Pull Request 拉取请求 · Issue 议题 · Commit 提交 · Branch 分支 · Fork 复刻 · Star 星标 · Watch 关注 · Wiki 维基 · Milestone 里程碑 · Label 标签。

## 四、提交

- 一个 PR 只做一类改动（新增词条 / 修正译法 / 结构调整），便于审查
- PR 描述里贴出：原文、旧译、新译、涉及页面
- 合并前须 `npm test` 全绿（lint → 行数门禁 → 构建 → 单测）

详见 [CONTRIBUTING.md](https://github.com/sutchan/GitHub_CN/blob/main/.github/CONTRIBUTING.md)。
