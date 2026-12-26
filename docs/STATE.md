# 项目接力状态（Handoff State）

> 版本：**v2.4.4** ｜ 更新日期：2026-12-26 ｜ 配套：[tasks.md](./tasks.md)（唯一活动任务清单）、[tasks-done.md](./tasks-done.md)（已交付归档）

> 本文件仅记录**当前状态**：上轮做了什么、下一步、已知坑。禁止在此维护任务清单、已完成项或历史进度日志；历史日志归入 `tasks-done.md`。接力执行规则见根目录 [`PROMPT.md`](../PROMPT.md)。

## 上轮完成

- 2026-12-26：补齐安全公告 / Pulse / 拉取请求页面与子页面残余英文（词典 1851 → 1867，23 分册）：`skipIdsTechnical.js` 哈希 id 规则锚定整串（修复安全公告侧栏标题不翻）、`hasSkipId` 豁免 `-label` 语义 id（修复搜索框读屏标签）、`policy.js` 放行 Highcharts 坐标轴标题、`selectors.js` 增加 `ActionListItem-label` / `.Subhead-description` / `svg text.highcharts-axis-title`，`groupPlan.js` 跨元素模板节点上限提至 24 以覆盖 Pulse 17 节点汇总句并新增日期区间模板；`patternRules*` 补 `date-range` / `tasks-count` / `was-state` / `by-prefix` / `insights-heading` / `results-count` / `chart-point-label` / `releases-published-by` / `advisories-filter` / `more-info-below-label`；`domObserver` + `mutationQueue` 监听 `data-overflowing` 子树补翻（窄屏 ActionBar 溢出按钮显现后补翻）；真实 Chrome 1366/800 宽度复验 `/security`、`/security/advisories`、`/security/policy`、`/pulse`、`/pulls` 及 `state:closed|open|author` 子页主内容 0 残余（仅保留 PR 标题、品牌名与搜索语法 token）；`/agents?author=sutchan` 与 `/settings` 实测为 GitHub 404 页（其可译标签已补）；基线刷新 1867；版本升至 `2.4.4`（7 槽位同步并重建产物 306.96 KB）；按用户选择仅本地提交，未推送。
- 2026-12-26：修复运行时误跳过并补齐 466 条词条（1385 → 1851，23 分册）：`skipIdsEntity.js` / `skipIdsTechnical.js` 收窄实体与技术 id 规则（`marketplace-search-filter-label`、`individual-plan-tab`、`faq-tab-*` 等恢复翻译），`policy.js` / `groupPlan.js` 豁免 `sr-only` 等读屏辅助文案与图标链接 `aria-label`，属性长度下限降为 2，新增 `lookupDictionaryHash` 折叠换行/多空白再查；新增 9 个分册（`repoUi` / `profileActivity` / `marketingFooter` / `marketplace` / `docsSite` / `marketingPages` / `pricingCopilot` / `pricingFeatures` / `copilotPage`）与 3 个模板规则模块（`patternRulesCounts` / `patternRulesPages` / `patternRulesExtra`）；真实 Chrome 复验首页、Explore、Trending、Marketplace、docs.github.com、Pricing、Copilot、仓库页、Issues 与个人页；版本升至 `2.4.3`（7 槽位同步并重建产物 302.75 KB），文档指标同步为 1851 / 23 分册，`npm run lint` 警告清零为 0 error / 0 warning；按用户选择仅本地提交、未推送。
- 2026-12-25：补齐设置页深层词条 207 条（1178 → 1385，14 分册）：`settingsProfile`（+10）、`settingsPreferences`（+16）、`settingsSecurity`（+38）、`settingsBilling`（+41）、`settingsWorkspace`（+77）、`settingsDeveloper`（+25）新增主题选择器、2FA/通行密钥、会话与 SSH、预算与用量、域名/组织企业/代码空间预构建/Copilot 策略、令牌确认与 GitHub App 安装等文案；`data/dictionary-baseline.json` 刷新为 1385；版本升至 `2.4.2`（7 槽位同步并重建产物 255.25 KB），文档指标同步为 1385 / 14 分册；仅本地提交，未推送。
- 2026-12-25：版本升至 `2.4.1`（7 槽位同步并重建 `build/GitHub_zh-cn.user.js`），同步 `README.md`、`docs/README.md`、`docs/tasks.md`、`PROMPT.md`、`docs/project.md`、`llms.txt` 的版本与指标；本次仅本地提交，未推送。
- 2026-12-25：补齐 GitHub Apps 页面（`/settings/apps`）翻译：`settingsDeveloper.js` 新增 41 条（1137 → 1178，14 分册），覆盖页面副标题（`GitHub Apps augment and extend your workflows on GitHub with commercial, open source, and homegrown tools.`）、空态引导（`Want to build something that integrates with and extends GitHub? Register a new GitHub App...` / `You have no GitHub Apps installed on this account.`）、应用/授权页说明与动作（`Configure` / `Configured` / `Advanced` / `Install App` / `Edit GitHub App` / `Delete GitHub App` / `Application settings` / `View and manage all the credentials generated or authorized by your personal account.` 等）及 GitHub App 注册/编辑表单字段（`GitHub App name` / `Description` / `Homepage URL` / `Callback URL` / `Webhook URL` / `Webhook secret` / `Subscribe to events` / `Enable Device Flow` / `Request user authorization (OAuth) during installation` / `Setup URL` / `Make public` / `Make private` 等）；合成 `/settings/apps` DOM 实测通过（无登录态，真实页面未复验）；词典基线与文档同步 1178 / 14 分册（v2.4.0 不变）。
- 2026-12-25：补齐 GitHub 个人设置（`/settings/profile` 及全部子页面）翻译：新增 6 个页面分册（`settingsProfile` / `settingsPreferences` / `settingsSecurity` / `settingsBilling` / `settingsWorkspace` / `settingsDeveloper`，已登记 `registry.js`），词典新增 359 条（778 → 1137，14 分册），覆盖设置侧栏、公开资料、账户、外观、无障碍、邮箱、通知、密码与双因素验证、会话、SSH/GPG 密钥、互动与审查限制、已保存回复、账单套餐、仓库默认值、代码空间、Copilot、开发者设置与应用，并补充令牌创建/权限范围（Token name / Expiration / Repository access / Repository permissions / Select scopes 等）、Copilot 策略与代码空间高级设置等深层词条；`isHiddenElement` 豁免 `OPTION`/`OPTGROUP` 修复折叠下拉项不翻，`selectors.js` 新增 `dt, dd, legend, summary` 宿主；合成设置页 DOM 实测通过（无登录态，真实 `/settings/*` 未复验）；按用户选择保持 v2.4.0、仅本地提交未推送；词典基线与 README/llms/project/STATE/coding-style/wiki 文档同步 1137 / 14 分册。
- 2026-12-25：补齐 GitHub「功能预览（Feature preview）」对话框翻译：`miscOrganization.js` 新增 29 条词条（749 → 778），覆盖对话框说明、功能列表、On/Off 状态、BETA、启用/禁用与色盲主题面板；`performance.js` 最小文本长度调为 2 以支持 `On` 等短词精确命中；`selectors.js` 新增 Modal 对话框宿主选择器；版本升至 `2.4.0`（7 槽位同步，重建用户脚本产物）。
- 2026-12-25：修复 `/size/` 类名误跳过（精确化正则，恢复按钮 `aria-label` 翻译）与 Highcharts 无障碍节点 id 误判（豁免 `hc-linkto-` / `highcharts-` 前缀），补齐 Pulse 图表无障碍文案模板（柱状图/坐标轴/数据表按钮/结束标记）；品牌版权文案保持原文。版本升至 `2.3.1`（7 槽位同步，重建用户脚本产物）。
- 2026-12-25：补齐 Issues / Pull requests / Actions / Projects / Wiki / Security / Pulse 7 个仓库页面界面翻译：词典新增 101 条词条（647 → 749，`data/dictionary-baseline.json` 同步 749）、新增 `patternRulesStats.js` 动态模板规则、扩展翻译宿主选择器、`hidden`（`hidden="until-found"`）显露补翻；版本升至 `2.3.0`（7 槽位同步，重建用户脚本产物），文档词条规模同步。
- 2026-12-25：`data-content` 属性翻译范围由 `span[data-component="text"]` 放宽为任意标签 `[data-component="text"]`，兼容 GitHub 未来更换导航文本容器标签；版本升至 `2.2.2`（7 槽位同步，重建用户脚本产物）。
- 2026-12-25：修复顶部导航（UnderlineNav / 子导航）翻译后间距不一致：`policy.js` 将 `data-content` 纳入属性白名单（仅 `span[data-component="text"]`），同步 CSS `[data-content]::before` 隐藏粗体占位宽度的中文译文，tab 宽度由英文占位恢复为中文实际宽度；版本升至 `2.2.1`（7 槽位同步，重建用户脚本产物）。
- 2026-12-25：用户脚本 `@namespace` 由 `https://github.com/sutchan/GitHub_Chinese` 更新为 `https://github.com/sutchan/GitHub_CN`（与仓库名 / `@homepage` 对齐），`scripts/check-repo-name.cjs` 移除 `@namespace` 旧名豁免；版本升至 `2.2.0`（7 槽位同步，重建用户脚本产物）。注意：已装旧版用户可能被视为新脚本，需要重新安装。
- 2026-12-24：首页页头新增「项目仓库」与「一键安装脚本」外链（`HomeQuickLinks.tsx` 经 `Shell.topbarActions` 仅首页渲染，`.home-links` 样式落在 `layout.css`，新窗口 + `noopener noreferrer`，触控目标与 AA 对比度达标）；新增 `tests/home-links.test.mjs`（4 例）与集成断言（共 11 例），版本升至 `2.1.0`（7 槽位同步并重建用户脚本产物，已随提交 7fee62c / 3bdc78c 推送 origin/main，CI 自动发布 Release v2.1.0）。
- 2026-12-24：P0 采集接口修复（`/api/collect` 进程内词典分析、`/api/batch-collect` 无浏览器 fetch 回退、错误文案脱敏）与 P1 SEO / 静态资源（页面级 canonical / Open Graph / Twitter、站点图标 `icon.svg`、`manifest.webmanifest`、关闭导航预取），版本升至 `2.0.3`；283 单测、10 集成测试、Next 构建与门禁通过，版本与文档同步由 `3299182` 发布并与 `origin/main` 一致。
- 2026-12-24：校准根目录 `PROMPT.md` 的实测基线并新建本状态文件，同步 `docs/README.md` 索引；清理 47 个历史文件使 `npm run format:check` 全量转绿；新增 `scripts/check-handoff-state.cjs` 并纳入 CI。
- 2026-12-24：修复 P1/P2 响应式溢出与无障碍（320–414px 探针代码块、历史控件、对比度、触控目标、landmark、水合 `#418`）以及 CSP nonce 拦截客户端脚本问题（首页改 `force-dynamic` + `proxy.ts` 移除 `strict-dynamic`）；浏览器实测 CSP / 水合 / axe 违规均为 0，客户端交互恢复。复核 T74：GF 经代理可达但仍为 1.17.2。
- 2026-12-24：取消跟踪 8 个误入库的 `~syncthing~*.tmp`（磁盘文件保留）并在 `.gitignore` 补忽略规则；推送 `main` 后 CI 自动发布 GitHub Release **v2.0.3**（含 `GitHub_zh-cn.user.js` 与 zip），raw 产物与 Release 版本已对齐 §4.3 前置条件。
- 2026-12-24：旧仓库名 `GitHub_Chinese` 收敛为 `GitHub_CN`（package.json、README、llms.txt、docs/wiki、openapi、tests 与产物头 `@homepage`；`@namespace` 经用户确认保留旧名以免脚本管理器把已装用户识别为新脚本），版本升至 `2.0.4` 并重建用户脚本产物。
- 2026-12-24：新增 `scripts/check-tracked-temps.cjs`（`npm run check:temps`）禁止临时产物被 Git 跟踪，纳入 CI lint 作业与 PROMPT 验收命令；`package.json` / `package-lock.json` 包名由 `github-chinese` 改为 `github-cn` 对齐仓库名。
- 2026-12-24：接力推进一轮：T74 剩余步骤需 GF 网页端配置源代码同步，尝试用 IDE 内置浏览器代配置时页面显示「登录」、无可用登录态，按停止条件停下；基线门禁复核全通过（v2.0.4：lint / format / length / typecheck / version / handoff / temps / build / build:userscript / validate / 283 单测 / 10 集成测试）。
- 2026-12-24：依赖审计修复：`npm audit fix` 升级传递依赖 parse5 8.1.0→8.1.1、postcss-selector-parser 6.1.5→6.1.6、semver 6.3.1→6.3.2，`npm audit --audit-level=high` 归零；仅 `package-lock.json` 变更，版本保持 2.0.4。
- 2026-12-24：任务文档同步：`docs/tasks.md` T74 标题与描述统一到 v2.0.4、迁出历史复核段；`docs/tasks-done.md` 版本头校准 v2.0.4 并补录进度日志；本文件记录最新阻塞与基线。
- 2026-12-24：新增 `scripts/check-prompt-alignment.cjs`（PROMPT 验收命令与 CI 作业命令对齐）与 `scripts/check-repo-name.cjs`（旧仓库名残留扫描，历史归档与 `@namespace` 豁免），纳入 CI `lint` 作业与 PROMPT 验收命令。
- 2026-12-25：按用户要求将 `tests/` 57 个测试类文件取消跟踪并写入 `.gitignore`（本地保留，本地提交 `d6cd44e` 未推送）；同步移除 `package.json`、CI（`integration` 作业与 `test:unit` 步骤）、`PROMPT.md` 与 `check-prompt-alignment` 中的测试门禁。
- 2026-12-25：词典基线迁至 `data/dictionary-baseline.json`（刷新为 647 词条，纳入版本控制）使 `check-dictionary` 词条减少校验不再依赖 `tests/`；按用户要求删除本地 `tests/` 目录；同步当前事实文档（README、docs/architecture、coding-style、collect-service、deployment、development、project、release-process、docs/README）。

## 下一步

1. **T74 剩余人工步骤**：`origin/main` 与 Release 仍为 v2.4.2（v2.4.3 与 v2.4.4 均按用户选择仅本地提交未推送）；待你在 GreasyFork 网页端登录后「管理 → 源代码同步」填写 `https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js`（旧名 `GitHub_Chinese` 会重定向；2026-12-25 复核 curl 与内置浏览器均显示「登录」、无可用登录态，代配置已停止），配置后复核 GF 脚本页版本与安装直链生效。
2. 按 `docs/tasks.md` 取第一条「未完成且未被阻塞」的任务；只剩待拍板项时停下如实汇报，不自行造任务；需用户拍板时用弹窗选项给出 2~4 个互斥方案，等待明确选择。

## 已知坑

- `npm run format:check` 已全量转绿（2026-12-24 清理 47 个历史文件）；后续提交须保持通过，不要回退为局部格式化基线。
- 首页为 `force-dynamic` 以注入 CSP nonce（`x-nonce`）；`script-src` 为 `'self' 'nonce-…'`，不能恢复 `'strict-dynamic'`，否则静态资源/内联脚本会被拦截。
- `docs/tasks.md` 只保留未完成任务；完成项与进度日志须完整移入 `docs/tasks-done.md`，禁止两处并存。
- 本机无法直连 `github.com:443` 与 `greasyfork.org`，经本地代理可达（不改 git config）；GF 发布仍需账号登录态与 reCAPTCHA，缺凭据时停下报告，不绕过、不伪造。
- 会话间隙常有外部/并行会话提交或推送；每轮开始必须实查 `git log`、`git status` 与 `package.json` 版本，不依赖旧快照。
- 修改后须按需同步 7 个版本槽位（`node scripts/check-version-consistency.cjs`）并重建 `build/GitHub_zh-cn.user.js`；本文件自身由 `node scripts/check-handoff-state.cjs` 在 CI 校验版本行、小节、链接与「不重复任务清单」；未经用户明确要求不 commit、不 push。
- 远程仓库已更名为 `sutchan/GitHub_CN`（旧 `GitHub_Chinese` 会重定向，推送/raw 链接请用新名）；`~syncthing~*.tmp` 已加入 `.gitignore`，提交前留意 `git status` 不再混入同步临时文件。
- `npm run check:temps`（`scripts/check-tracked-temps.cjs`）已在 CI 拦截 `~syncthing~*`、`*.sync-conflict-*`、`.tmp/` 与 `*.tmp` 被跟踪；产物头 `@namespace` 已更新为 `https://github.com/sutchan/GitHub_CN`（2026-12-25 用户确认，勿改回旧名），已安装旧 `@namespace` 的用户需重新安装。
- `tests/` 自 2026-12-25 起已取消跟踪、写入 `.gitignore` 且本地目录已删除；`test:unit` / `test:integration` / `tests/smoke.test.mjs` 门禁已从脚本与 CI 移除。词典词条基线已迁至 `data/dictionary-baseline.json`（纳入版本控制，当前 `total=uniqueKeys=1867`），`check-dictionary` 的词条减少校验继续生效。
- GreasyFork 管理配置（源代码同步）需登录态；IDE 内置浏览器当前页面显示「登录」、无可用登录态，禁止绕过登录或伪造，需用户登录后手动配置，或由用户提供可用登录态后再尝试代配置。
- `npm audit --audit-level=high` 当前 0 漏洞；npmmirror 审计端点返回 404，审计需直连官方 registry（清空失效的本地 `HTTPS_PROXY`/`HTTP_PROXY` 环境变量）。
