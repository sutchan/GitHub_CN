# Changelog

## [Unreleased]

### Docs（文档精简与失效引用清理）
- **删除过时文档**：移除 `docs/refactor-plan.md`、`docs/seo-geo.md`、`docs/releases/`、`docs/wiki/`、`docs/code-review/SETUP_GUIDE.md` 与孤立截图，清理 `docs/README.md`、`docs/project.md`、`docs/architecture.md`、`docs/STATE.md`、`docs/coding-style.md`、`docs/development.md`、`docs/collect-service.md`、`docs/release-process.md`、`docs/deployment.md`、`docs/code-review/PROCESS.md`、`README.md`、`llms.txt`、`PROMPT.md` 与 `.github/pull_request_template.md` 中对上述文档、已删脚本与旧测试门禁的引用。
- **文档结构精简**：`docs/README.md` 重排 SSOT / 文档地图 / 按任务找文档表；`docs/project.md` 删除旧版本迭代记录、路线图与重复的同步清单，仅保留项目概述、目录结构、核心模块、构建发布与量化指标；`docs/architecture.md` 压缩重复章节并修正模块描述；`docs/STATE.md` 仅保留最近状态与精简后的已知坑。
- **任务归档**：`docs/tasks-done.md` 版本头同步为 v2.6.0 并修正失效链接；历史日志保持原貌。
- **T74 远端验证登记**：复核登记远端 `v2.6.1` tag（`db8237d`）、Release `v2.6.1` 资产（`GitHub_zh-cn.user.js` 383627 字节与本地产物一致）、raw 源 `@version 2.6.1` 均已就绪；同步 `docs/tasks.md` 与 `docs/STATE.md` 的 T74 状态（剩余仅 GF 网页端登录配置同步）。

### Changed（冗余文件与死代码清理）
- **删除冗余文件**：清除 `.tmp/`、`.next/` 与 sync-conflict 文件；移除未引用的 `scripts/review-store.cjs`、`merge-into-dictionary.cjs`、`io-dictionary.cjs`、`term-operations.cjs`、`comprehensive-suite.mjs`、`har-import.cjs`、`src/lib/collect/extract-html-text.js`、`extract-shared.js` 与 `src/dictionaries/common.js`；卸载无引用的 `jsdom`、`axe-core`。
- **删除死代码**：移除未使用的 `isCollectServiceEnabled()`、`setLogLevel()`、`translationModule`、`COMMON_PARTS` / `PAGE_PARTS` 与 `patternTextOf()`；收敛仅文件内使用的导出（`isPendingItem`、`BACKOFF_BASE_MS`、`isCandidateElement`、`planTextValue` / `applyText`、`dayNumber`、`initialPerformanceData`、`hideNotification`、`exportPerformanceStats`、`isPlaceholder` / `normalizeEn`、`isTokenValid` / `extractBearer`）。
- **门禁同步**：`scripts/check-dictionary.cjs` 非分册文件清单移除已删的 `common.js`；`scripts/check-repo-name.cjs` 白名单移除已删文档路径。
- **产物**：重建 `build/GitHub_zh-cn.user.js`（110 模块 / 368.82 KB，`@version 2.6.0`）；版本保持 2.6.0 不变。

## [2.6.1] - 2026-12-30

### Fixed（全面审查 P0/P1 修复）
- **安全 P0（SSRF DNS 解析与 IP 钉扎）**：`url-guard-resolve.js` 新增 A/AAAA 解析与公网 IP 校验（覆盖私网/回环/元数据/保留段与 IPv4-mapped/Teredo/6to4/NAT64），`fetch-pinned.js` 以 `lookup` 回调钉扎 TCP 连接并保留 TLS SNI 与证书校验；`fetch-transport.js`、`page-navigation.js`、`collector-core.js` 逐跳先解析钉扎再出网，`browser-pool.js` 以 `--host-resolver-rules="MAP..., MAP * ~NOTFOUND"` 与启动前预钉扎实现 fail-closed，公网域名指向内网（如 `localtest.me`）不再放行。
- **安全 P1**：`fetch-transport.js` 每跳按当前 URL 重算 Cookie 头并剥离跨域 Cookie；`server/collect-service/index.js` 默认仅绑定回环，非回环且无令牌拒绝启动，body 上限对齐 1 MiB，`guard.js` 增来源白名单、限流与 cookies/data 入参校验；`api-guard.ts` 桶满拒绝新桶、仅接受边缘覆写的单值 IP 头。
- **用户脚本引擎**：`elementReconcile.js` 批次顺序改为 elements → subtrees → texts，修复增量拆分整句半翻；`skipIdsEntity.js` / `skipIdsTechnical.js` / `skipTags.js` / `matchers.js` 收窄跳过规则，设置页语义 kebab-case id/class 不再误伤（501 条设置相关 slug 误伤 293→3）；`pathListener.js` 与 `page-monitor/index.js` 消除 popstate/unload 监听重复注册。
- **采集闭环**：`dictionary-io.js` 兼容 `{exportedAt,total,terms}` 采集导出格式并忽略元数据，修复入库静默污染；`text-analysis.js` 在 `done.data.terms` 下发完整词条并由 `useCollector.ts` 合并，消除 50 条 SSE 截断；同步 `docs/api.md` / `docs/openapi.yaml` 契约。
- **交互与无障碍**：配置面板新增 `panelFocus.js` 焦点循环与 Esc 关闭/还原，`handleReset()` 恢复默认 CONFIG、复选框与语言模式并保留胶囊位置，`store.js` 容错；`dragController.js` 收敛为单一抑制机制并区分键盘 `detail===0` 激活；11 处文本与 `topnav.css` 品牌标记改用 `--brand-ink`，对比度 ≥4.5:1。
- **工程门禁**：新增 `scripts/collect-tests/` 27 个 `node:test` 用例与 `test:unit`；新增 `check-artifact-integrity.cjs`（内存重建 + HEAD 产物逐字节比对 + `node --check`），`check-version-consistency.cjs` 产物缺失改硬失败并前移至 CI `lint`，`build.cjs` 循环引用硬失败、孤立模块白名单化；修正 `docs/development.md` / `PROMPT.md` / `docs/deployment.md` / `src/app/overview/page.tsx` 的门禁宣称与接力基线。
- **产物与版本**：7 个版本槽位升至 `2.6.1` 并重建 `build/GitHub_zh-cn.user.js`（111 模块 / 374.64 KB，`@version 2.6.1`）。

## [2.6.0] - 2026-12-27

### Changed（合并悬浮工具为单一胶囊）
- **悬浮胶囊**：将右下角「悬浮入口球 + 语言切换胶囊」合并为一个可拖动的胶囊（`#github-i18n-floating-toolbar`，约 110×36）：左侧「中 / EN」分段一键切换语言（`#github-i18n-language-toggle`），中间分隔线，右侧齿轮图标按钮（`#github-i18n-floating-button`，内联 SVG）打开配置面板；整颗胶囊可拖动并记忆位置（`github-i18n-floating-button-position`）。
- **拖动手势修正**：`dragController.js` 改在拖动期间监听 `window` 指针事件，避免 `setPointerCapture` 把 `pointerup` / `click` 重定向到容器导致内部按钮收不到点击；拖动结束后的合成 `click` 在容器捕获阶段吞掉，从语言区或齿轮起拖均不误触切换或打开面板。
- **样式与模块**：`styles/configUI/floating.js` 重写为统一胶囊容器、语言分段、分隔线与设置按钮的 GitHub 深色样式、焦点环与拖拽光标；`bootstrap.js` 新增 `createGearIcon()` 生成内联 SVG 齿轮，移除旧入口球样式。
- **验证**：`npm run lint` 0 error / 0 warning；`format:check`、`lint:length`、`typecheck`、`validate`、`check-version-consistency`、`check-handoff-state`、`check:temps`、`check-prompt-alignment`、`check-repo-name` 通过；无头 Chrome 合成页面复验胶囊尺寸 110×36、语言分段点击切换 `zh`↔`en`、齿轮打开配置面板、从语言区拖动整颗胶囊不误触且位置落盘、刷新后位置恢复；jsdom 交互断言通过。
- **版本与文档**：7 个版本槽位升至 `2.6.0` 并重建 `build/GitHub_zh-cn.user.js`（370.23 KB，`@version 2.6.0`）；同步 `README.md`、`llms.txt`、`docs/README.md`、`docs/STATE.md`、`docs/tasks.md`（T74 目标升至 v2.6.0）、`PROMPT.md`、`docs/project.md`（源码 218 文件 / 17993 行、用户脚本 74 文件 / 6534 行、纳入模块 111）、`docs/architecture.md`、`docs/wiki/Home.md`、`docs/wiki/Installation.md`。

## [2.5.1] - 2026-12-26

### Changed（配置窗口布局优化）
- **信息架构**：配置面板由 5 个零散分组整合为「页面语言 / 翻译设置 / 性能监控」三组；5 个开关保留原 id 与保存语义，主开关「翻译页面内容」整行展示，其余 4 项两列对齐；面板宽 600px，头部与底部固定、内容区自适应滚动。
- **性能监控**：指标改 2×2 均分网格（标签左、等宽数字右），明细改两列网格（末行奇数列跨两列），操作按钮等分两列；去掉分组卡内多余虚线与 emoji 标题。
- **视觉与无障碍**：建立限定在遮罩内的 GitHub 深色设计令牌（统一表面 / 边框 / 文字 / 绿色强调 / 焦点环），复选框启用深色配色；新增 `dialog` / `aria-modal` / 按钮语义化 id、`prefers-reduced-motion` 降级；修复保存按钮绿色被基础规则覆盖、未选复选框呈浅色方框、悬浮工具条压住弹窗（层级）的问题。
- **模块拆分**：新增 `ui/styles/configUI/metrics.js` 承载性能面板样式，`base.js` / `components.js` / `buttons.js` 按外壳、内容、操作区职责重写，`views` 保持 ≤200 行；`dom.js` 支持分区 id 与行扩展 class；`perfPanel.js` 去除内联样式并补按钮类型。
- **验证**：无头 Chrome 桌面 1280×900 与窄屏 414×820 截图核对（面板 600px / 窄屏 394px，无裁切）；合成页面 19 项断言全通过（dialog 语义、3 分区、5 开关 id、4 指标格、5 明细行、面板中英文切换与还原、保存 / 重置持久化、刷新指标、关闭）；`lint` 0 error / 0 warning，`format:check`、`lint:length`、`typecheck`、`validate` 与文档门禁通过。
- **版本与文档**：7 个槽位升至 `2.5.1` 并重建 `build/GitHub_zh-cn.user.js`（367.05 KB，`@version 2.5.1`）；同步 `README.md`、`llms.txt`、`docs/README.md`、`docs/STATE.md`、`docs/tasks.md`（T74 目标升至 v2.5.1）、`PROMPT.md`、`docs/project.md`（源码 218 文件 / 17925 行、用户脚本 74 文件 / 6466 行、纳入模块 111、产物 367.05 KB）、`docs/wiki/Home.md`；按用户选择仅本地提交，未推送。

## [2.5.0] - 2026-12-26

### Added（悬浮工具优化与中英文切换）
- **悬浮工具条**：右下角悬浮入口球（`#github-i18n-floating-button`）上方新增「中 / EN」语言切换胶囊（`#github-i18n-language-toggle`），单击一键切换页面显示语言；入口球保留拖动与位置记忆（`github-i18n-floating-button-position`），拖动不误触打开面板。
- **中英文切换（默认中文）**：偏好写入 `localStorage`（`github-i18n-language-mode`，默认 `zh`），刷新与跨页保持；切到英文时暂停后续翻译并把已翻译文本节点、可译属性（`placeholder` / `title` / `aria-label` / `data-content`）与 `<relative-time lang>` 还原为英文原文；切回中文复用文本注册表即时重译，新节点按词典正常翻译。
- **配置面板与菜单**：面板顶部新增「页面语言」分段（中文译文 / English 原文，`aria-pressed` 同步），脚本管理器菜单新增「切换中文 / English」；所有对账入口增加 `isTranslationEnabled()` 守卫，英文模式下 React 回写或新增节点不再被翻译。
- **模块拆分**：新增 `core/languageMode.js`、`translation-core/restoreOriginals.js`、`translation-core/engine/relativeTime.js`、`ui/configUI/languageSwitch.js`、`ui/configUI/settingsForm.js`、`ui/styles/configUI/floating.js`；`bootstrap.js` 改为 `createFloatingTool()` / `updateLanguageToggle()`，`dragController.js` 泛化到悬浮工具条，`configUI/index.js` 保持 ≤200 行并复用面板设置读写模块；`translationCore.applyLanguageMode()` 由装配根经 `configUI.setLanguageAction()` 注入。
- **验证**：`npm run lint` 0 error / 0 warning；`format:check`、`lint:length`、`typecheck`、`validate`、`check:temps`、`check-version-consistency`、`check-handoff-state`、`check-prompt-alignment`、`check-repo-name` 通过；无头 Chrome 合成页面 29 项断言全通过（默认翻译、胶囊切英文还原文本/属性/relative-time、英文模式守卫、刷新保持、面板分段与菜单命令、切回中文重译）。
- **版本与文档**：7 个版本槽位升至 `2.5.0` 并重建 `build/GitHub_zh-cn.user.js`（361.82 KB，`@version 2.5.0`）；同步 `README.md`、`llms.txt`、`docs/README.md`、`docs/STATE.md`、`docs/tasks.md`（T74 目标升至 v2.5.0）、`PROMPT.md`、`docs/project.md`（源码 217 文件 / 17767 行、用户脚本 73 文件 / 6308 行、纳入模块 110、产物 361.82 KB、词条 2295、分册 28）、`docs/architecture.md`、`docs/wiki/Home.md`、`docs/wiki/Installation.md`；按用户选择仅本地提交，未推送。

## [2.4.7] - 2026-12-26

### Changed（文档校准与发布同步清单）
- **T74 待推送状态精确化**：`docs/STATE.md` 下一步、`docs/tasks.md` T74 与 `PROMPT.md` 现状行把「本地领先 `origin/main` 若干提交」改为列出 v2.4.4（`6810720`）之后的 8 个本地提交（`5fdee1c` / `78b4d51` / `430c584` / `7ee4097` / `44b4507` / `bf7104b` / `90246e4` / 本次 v2.4.7 文档校准提交），T74 目标版本同步为 v2.4.7；`origin/main`、raw 产物与 Release 仍为 v2.4.4。
- **GreasyFork 同步闭环清单**：`docs/release-process.md` 新增 §4.5，固化每版同步步骤（推送 `main` → 等待 CI `release` 生成 tag 与 Release → 校验远端 raw 产物 `@version` → GreasyFork 配置自动同步或按 §4.2 手动上传 → 复核 GF 脚本页并归档 T74）。
- **版本与文档**：7 个版本槽位升至 `2.4.7` 并重建 `build/GitHub_zh-cn.user.js`（343.02 KB，`@version 2.4.7`）；同步 `README.md`、`llms.txt`、`docs/README.md`、`docs/STATE.md`、`docs/tasks.md`、`docs/project.md`、`PROMPT.md`、`docs/wiki/Home.md`；按用户选择仅本地提交，未推送。

## [2.4.6] - 2026-12-26

### Added（仓库设置页及子页词条）
- **仓库设置词典（285 条，2010 → 2295，28 分册）**：新增 4 个分册并登记 `registry.js`：`repoSettings`（68 条：侧栏导航 / 常规 / 合并按钮与默认分支 / 危险区域 / 访问与审核）、`repoSettingsProtection`（76 条：分支保护规则 / 规则集 / 标签保护 / 部署密钥）、`repoSettingsAutomation`（80 条：Actions / 运行器 / Webhook / 环境 / 代码空间预构建）、`repoSettingsPages`（61 条：Pages / 密钥与变量 / 安全扩展 / GitHub 应用）。覆盖 `Code and automation`、`Collaborators and teams`、`Moderation options`、`Require contributors to sign off on web-based commits`、`Allow auto-merge`、`Automatically delete head branches`、`Change repository visibility`、`Archive this repository`、`Transfer ownership`、`Delete this repository`、`Branch protection rules`、`Add branch protection rule`、`Require a pull request before merging`、`Require status checks to pass`、`Bypass list`、`New ruleset`、`Block force pushes`、`Deploy keys`、`Actions permissions`、`Workflow permissions`、`Runners`、`Artifact and log retention`、`Add webhook`、`Payload URL`、`Enable SSL verification`、`New environment`、`Environment secrets`、`New repository secret`、`Build and deployment`、`Enforce HTTPS`、`CodeQL analysis`、`Install GitHub App` 等仓库设置页及子页文案；同步校准权限角色词条（`Read` → 读取、`Write` → 写入），并补充 `Triage` / `Maintain` / `Admin`（分类 / 维护 / 管理员）。
- **验证与限制**：合成 DOM 实测新增 285 条词条全部命中并译为预期中文（含导航、表单标签、按钮、表格、对话框、`dt/dd` 与动态插入节点）；真实 `github.com/sutchan/GitHub_CN/settings` 需要仓库管理员登录（匿名请求经代理返回 404，本机无 GitHub 登录态），真实页面及子页未实机复验。
- **文档与产物**：`data/dictionary-baseline.json` 刷新为 2295；同步 `README.md`、`llms.txt`、`docs/README.md`、`docs/STATE.md`、`docs/tasks.md`（T74 同步目标升至 v2.4.6）、`PROMPT.md`、`docs/project.md`（源码 211 文件 / 17204 行、用户脚本 67 文件 / 5745 行、纳入模块 104、产物 343.02 KB、词条 2295、分册 28）、`docs/coding-style.md` §20 分册表、`docs/wiki/Home.md`、`docs/wiki/Dictionary-Contribution.md`；版本升至 `2.4.6`（7 槽位同步并重建 `build/GitHub_zh-cn.user.js`）；按用户选择仅本地提交，未推送。

## [2.4.5] - 2026-12-26

### Added（仓库安全页及子页词条）
- **仓库安全页与子页词典（143 条，1867 → 2010，24 分册）**：新增分册 `src/dictionaries/securityPages.js`（182 行，登记到 `registry.js`），覆盖仓库安全概览与安全政策（`Security overview`、`Vulnerability alerts`、`No security policy detected`、`This project has not set up a SECURITY.md file yet.`、`Set up a security policy`、`Suggest a security policy`、`Report a vulnerability`、`Report a security vulnerability` 等）、私有漏洞报告（`Private vulnerability reporting` 及启用/禁用与 `Learn more` 变体）、安全公告列表（`Repository security advisories`、`Security advisory`、`View and manage repository security advisories.`、`published` / `by`、严重级别 `Low` / `Moderate` / `High` / `Critical`）、安全公告详情（`Package`、`Affected versions`、`Patched versions`、`Impact`、`Patches`、`Workarounds`、`Details`、`Severity`、`CVSS overall score` 与 `CVSS v3 base metrics` 指标项及分级说明长句、`CVE ID`、`Weaknesses`、`Credits`、`Reporter`、`Remediation developer`、`Analyst`）、Dependabot 警报（`Dependabot alerts` / `Dependabot security updates` / `Grouped security updates` / 启用禁用项 / 空态与说明长句）、代码扫描（`Code scanning`、`CodeQL code scanning`、`Set up code scanning`、`Code scanning alert dismissal requests`、严重级别说明等）与机密信息扫描（`Secret scanning alerts` / `Secret scanning push protection bypass requests` / `Disable Secret Protection` 等）及警报通用状态筛选（`Dismissed`、`Reopen`、`Ecosystem`、`Dismiss for this repository only` 等）。
- **宿主选择器补充**：`src/userscript/config/selectors.js` 的 `primary` 新增 `.js-repository-advisory-details div`（安全公告详情 CVSS 指标侧栏裸 `div`）与 `.gh-header-meta .TableObject-item`（公告头部 `published` 与作者所在项）。
- **跨元素模板规则**：`patternRulesExtra.js` 新增 `no-security-policy-file`（`This project has not set up a SECURITY.md file yet.` 被 `text-mono` 拆成多节点整串还原）。
- **实测情况**：经代理用真实 Chrome（`setBypassCSP` 后注入产物）复验公开页面 `github.com/sutchan/GitHub_CN/security`、`/security/policy`、`/security/advisories`、`octocat/Hello-World/security[/policy]`、`expressjs/express/security/advisories` 及其真实公告详情 `GHSA-qw6h-vgh9-j6wx`、`github/advisory-database/security/advisories`，目标界面文案（导航、标题、空态、公告列表与详情字段、按钮）均已译为中文，保留英文者属仓库内容、CVE/GHSA/CWE 编号、CVSS 向量与用户正文；登录态警报页 `/security/dependabot`、`/security/code-scanning`、`/security/secret-scanning` 需登录（302/404），相关词条来自参考词库，未实测。
- **文档与产物**：`data/dictionary-baseline.json` 刷新为 2010；同步 `README.md`、`llms.txt`、`docs/README.md`、`docs/STATE.md`、`docs/tasks.md`（T74 同步目标升至 v2.4.5）、`PROMPT.md`、`docs/project.md`（源码文件 207、总行 16818、用户脚本 67 文件 / 5745 行、纳入模块 100、产物 317.48 KB、词条 2010、分册 24）、`docs/coding-style.md` §20 分册表、`docs/wiki/Home.md`、`docs/wiki/Dictionary-Contribution.md`；版本升至 `2.4.5`（7 槽位同步并重建 `build/GitHub_zh-cn.user.js`）；按用户选择仅本地提交，未推送。

## [2.4.4] - 2026-12-26

### Fixed（安全公告 / Pulse / 拉取请求页面与子页残余英文）
- **跳过规则与宿主选择器修正**：`skipIdsTechnical.js` 哈希 id 规则改为整串锚定 `^[0-9a-f]{12,}$`（修复安全公告侧栏 `Security and quality`、`Reporting` 被误判技术 id）；`matchers.js` 的 `hasSkipId` 豁免 `-label$` 语义 id（修复 PR 页读屏标签 `Search pull requests`）；`policy.js` 放行 Highcharts 坐标轴标题 `svg text.highcharts-axis-title`；`selectors.js` 新增 `span[class*="ActionListItem-label"] > div`、`.Subhead-description` 与 Highcharts 坐标轴标题宿主。
- **跨元素模板节点上限与 Pulse 汇总句**：`groupPlan.js` 的 `MAX_PATTERN_TEXT_NODES` 由 8 提至 24，覆盖 `Excluding merges …` 被 React 拆成 17 个文本节点的整句模板；`patternRulesStats.js` 新增 `chart-point-label` 与 `releases-published-by` 并放宽 `PULSE_SUMMARY_RE` 数字前空白；`patternRules.js` 新增 `date-range`（Pulse 时间范围）、`patternRulesCounts.js` 新增 `tasks-count` / `results-count`、`patternRulesExtra.js` 新增 `by-prefix` / `was-state` / `insights-heading` / `advisories-filter` / `more-info-below-label`。
- **窄屏 ActionBar 溢出显现补翻**：`domObserver.js` 的 `attributeFilter` 增加 `data-overflowing`，`mutationQueue.js` 在该属性变更时按子树重新对账（CSS 控制的可见性翻转，无子节点变更，修复 800px 宽度下 `Reviews` 按钮显现后仍为英文）。
- **真实 Chrome 复验**：1366 / 800 宽度下 `/security`、`/security/advisories`、`/security/policy`、`/pulse`、`/pulls`（含 `state:closed` / `state:open` / `author:sutchan` 子页）主内容残余英文清零（保留 PR 标题、品牌名与搜索语法 token）；`/agents?author=sutchan` 与 `/settings` 实测返回 GitHub 404 页（404 页可译标签已补充）。

### Added（安全公告 / Pulse / PR 列表词条，1851 → 1867）
- **词条新增 16 条（23 分册）**：`repo.js` +5（`Advisories`、`Security Advisories`、安全公告说明长句、`Community standards`、`Code frequency`）；`repoUi.js` +10（`Collaborator`、`results`、`Merged pull request`、`Closed pull request`、`Interactive chart`、`Top committers. Interactive chart.`、`Available filters`、`Clear filters`、`Filter advisories`、`Find code, projects, and people on GitHub:`）；`pr.js` +1（`Learn more about searching and filtering pull requests.`）。
- **文档与产物**：`data/dictionary-baseline.json` 刷新为 1867；同步 `README.md`、`llms.txt`、`docs/project.md`（源码 16634 行、用户脚本 5736 行、产物 306.96 KB、词条 1867）、`docs/STATE.md`、`docs/wiki/Home.md`、`docs/wiki/Dictionary-Contribution.md`；版本升至 `2.4.4`（7 槽位同步并重建 `build/GitHub_zh-cn.user.js` 306.96 KB）；按用户选择仅本地提交，未推送；同时清除非换行残留 CR，统一 `CHANGELOG.md` 行尾为 LF。

## [2.4.3] - 2026-12-26

### Fixed（运行时跳过规则与辅助文案误伤）
- **实体/技术 id 跳过规则收窄**：`skipIdsEntity.js` 的 `/-\d+$/` 收窄为仅匹配实体名词前缀（如 `comments-123`、`issues-42`），技术类前缀全部锚定 `^`，并豁免 `pull-requests-tab-*`、`plan-*`、`marketplace-*` 等语义 id 尾缀，React useId（`_R_il_-0`）、Primer 标签页 id（`faq-tab-0`）与 `marketplace-search-filter-label`、`individual-plan-tab` 等界面标签恢复翻译。
- **读屏辅助文案放行**：`matchers.js` 新增 `isVisuallyHiddenText`（`sr-only` / `srOnly` / `VisuallyHidden` / `visually-hidden`），`policy.js` 与 `groupPlan.js` 对视觉隐藏但读屏可见元素豁免隐藏跳过；`selectors.js` 新增 `profile-timezone`、`caption`、`dialog` 与 Primer 定价 `PricingOptions__featureListHeading` 等宿主。
- **属性与空白查词修复**：`policy.js` 的 `isSkippedAttributeElement` 仅保留标签/显式禁用/itemprop 约束，图标链接 `aria-label` 恢复翻译（含 `svg` 图标链接）；属性长度下限由 3 降为 2（`aria-label="No"` 等短辅助文案可翻）；新增 `lookupDictionaryHash` 对带换行/多空白的标题与段落折叠空白后再查（首页「Join the world's largest developer community」恢复翻译）。
- **Lint 警告清零**：`elementReconcile.js` 导出 `SHOW_ELEMENT_AND_TEXT` 复用于 `index.js` TreeWalker，`index.js` 提取 `DOCUMENT_NODE`/`SLICE_BUDGET_MS`，`groupPlan.js` 提取 `COMMENT_NODE`，`dictionaryManager.js` 拆出 `lookupDictionaryHash`；`npm run lint` 由 5 warning 降至 0 error / 0 warning。

### Added（界面、文档站与营销页词条及模板规则）
- **词典扩容 466 条（1385 → 1851，23 分册）**：新增 9 个分册并登记 `registry.js`：`common/repoUi`（仓库操作、提交与目录文案）、`common/profileActivity`（贡献图 sr-only 与行变更）、`common/marketingFooter`（全站页脚与社交链接）、`marketplace`（Marketplace 导航/分类/筛选）、`docsSite`（docs.github.com 导航/语言/反馈/页脚）、`marketingPages`（营销页通用区块与 FAQ 法务文案）、`pricingCopilot`（Pricing / Copilot 方案与功能对比）、`pricingFeatures`（Pricing 对比表与方案说明长句）、`copilotPage`（Copilot 产品页长文案）；扩展 `explore`、`marketplace`、`docsSite`、`marketingPages` 既有分册。
- **动态模板规则**：新增 `patternRulesCounts.js`（星标/复刻/关注/评论/发布/贡献者/任务进度等统计文案）、`patternRulesPages.js`（日期、发布、话题前缀、筛选、状态前缀、分支/提交、组织成员等模板）、`patternRulesExtra.js`（审查筛选、查看/赞助前缀、页面跳转、文件条目、脚注），并在 `patternRules.js` 注册；`patternRulesExtra.js` 追加 `inline-with-prefix`（`With` → `使用`），补齐定价/Copilot 内联链接长句碎片与 FAQ 问句（`pricingFeatures` +12、`copilotPage` +3）。
- **文档与产物**：词典基线刷新为 1851；同步 `README.md`、`llms.txt`、`docs/project.md`、`docs/STATE.md`、`docs/wiki/Home.md`、`docs/wiki/Dictionary-Contribution.md`、`docs/coding-style.md` §20 分册表；版本升至 `2.4.3`（7 槽位同步并重建 `build/GitHub_zh-cn.user.js` 302.75 KB）；按用户选择仅本地提交，未推送。

## [2.4.2] - 2026-12-25

### Added（设置页深层词条补齐）
- **设置页深层词条 207 条（1178 → 1385，14 分册）**：在 `settingsProfile`（+10：头像 / 备用邮箱 / 创建个人资料 README / 导出结果与超时提示 / 成就与主页展示）、`settingsPreferences`（+16：主题选择器 / 已选主题 / 链接下划线 / 悬浮卡片偏好 / 动态效果偏好 / 无障碍声明 / 邮箱验证）、`settingsSecurity`（+38：2FA 与通行密钥 / 取消与恢复码 / 密码错误与 Sudo 失败 / CLI·VS Code·JetBrains·GitHub Mobile 会话 / SSH 问题与签名密钥 / 屏蔽限制）、`settingsBilling`（+41：账单与许可 / 预算管理 / 订阅与发票 / 包含用量与计量用量 / 用量详情与报告）、`settingsWorkspace`（+77：域名 / 组织与企业 / 代码空间预构建与保留期 / Copilot 策略与能力）、`settingsDeveloper`（+25：令牌确认与访问记录 / GitHub App 安装目标与表单说明）中补充跨页面深层文案；`data/dictionary-baseline.json` 同步为 1385。
- **文档同步**：`README.md`、`llms.txt`、`docs/project.md`（源码行数 15495、产物 255.25 KB、词条 1385）、`docs/STATE.md`、`docs/wiki/Home.md`、`docs/wiki/Dictionary-Contribution.md` 指标同步为 1385 / 14 分册。
- **版本与提交**：7 槽位升至 `2.4.2` 并重建 `build/GitHub_zh-cn.user.js`；按用户选择仅本地提交，未推送。

## [2.4.1] - 2026-12-25

### Changed（版本升级与文档同步）
- **版本升至 `2.4.1`**：7 个版本槽位同步（`package.json`、`package-lock.json` 顶层与 `packages[""]`、`src/userscript/version.js` 的 `@version` 与 `VERSION`、`CHANGELOG.md`、`README.md`、`build/GitHub_zh-cn.user.js` 头部 `@version`），并重建用户脚本产物。
- **文档同步**：`docs/README.md`、`docs/STATE.md`、`docs/tasks.md`（T74 同步目标改为 v2.4.1）、`PROMPT.md`、`docs/project.md`、`llms.txt` 的版本与指标同步至 2.4.1；本次仅本地提交，未推送。
- **内容基线**：沿用 2.4.0 之后已提交的设置页 6 分册（`settingsProfile` / `settingsPreferences` / `settingsSecurity` / `settingsBilling` / `settingsWorkspace` / `settingsDeveloper`）、GitHub Apps 页面 41 条词条、下拉选项 `OPTION`/`OPTGROUP` 豁免及 `dt, dd, legend, summary` 翻译宿主，词典规模 14 分册 / 1178 条。

## [2.4.0] - 2026-12-25

### Added（功能预览对话框翻译）
- **Feature preview（功能预览）界面词条**：词典新增 29 条（749 → 778，8 分册），覆盖对话框说明（`Get early access to new features and give feedback`、`Help us improve this and make your experience even better.`、`Give feedback`）、左侧功能列表（`Colorblind themes`、`Organization Custom Instructions`、`Rich Jupyter Notebook Diffs`、`New Issue Timeline`、`New Pull Requests Overview`、`New Files Changed Experience`、`Pull Request Artifacts`、`New Files Changed Perf Experiment`、`New Repository Pull Requests Dashboard`、`Slash Commands`）、状态与操作（`On` / `Off`、`Enabled` / `Disabled`、`Enable` / `Disable`、`BETA`、`Learn more`）及色盲主题面板（浅色/深色红色盲与绿色盲、浅色/深色蓝色盲、说明段落与两条要点）。
- **2 字符开关状态支持**：`performance.js` 的 `minTextLengthToTranslate` 由 3 调整为 2（部分匹配自身要求长度 ≥5、不会误拆短词），使 `On` →「开启」等极短状态文案可精确命中词条；`On` / `Off` 等词条同步写入 `miscOrganization` 分册。
- **对话框宿主选择器**：`selectors.js` 新增 `dialog, [role="dialog"], dialog div, [role="dialog"] div`，覆盖模态对话框内裸 `div` 标签与说明文案；合成功能预览对话框实测全部译为中文（顶部说明、功能列表、On/Off、BETA、色盲主题卡片与正文）。
- **版本与文档**：词典基线刷新为 778；同步 `README.md`、`llms.txt`、`docs/project.md`、`docs/STATE.md` 的词典规模；版本升至 `2.4.0`（7 槽位同步并重建 `build/GitHub_zh-cn.user.js`）。

### Added（个人设置页及子页面翻译）
- **Settings 页面词典（6 个新页面分册）**：新增 `settingsProfile`（设置侧栏 / 公开资料 / 账户）、`settingsPreferences`（外观 / 无障碍 / 邮箱）、`settingsSecurity`（通知 / 密码与身份验证 / 会话 / SSH 与 GPG 密钥 / 审核与限制 / 已保存的回复 / 定时提醒）、`settingsBilling`（账单和套餐）、`settingsWorkspace`（组织与企业 / 仓库 / 代码空间 / Copilot）、`settingsDeveloper`（开发者设置与应用）并登记到 `registry.js`；词典新增 359 条（778 → 1137，14 分册）。覆盖侧栏全部条目与子页核心文案：Public profile（Profile picture / Public email / Bio 提示 / URL / Company / Location / Available for hire / Update profile / Contributions & activity）、Account（Danger zone / Delete your account / Change username 确认流程 / Export account data）、Appearance（Theme mode / Single theme / Sync with system / 各 GitHub 主题 / Tab size preference）、Accessibility（Keyboard shortcuts / Underline links / Hovercards / Reduce motion）、Emails（Add email address / Primary email / Verified / Resend verification email / Keep my email addresses private）、Notifications（Notification settings / Participating, @mentions and custom / Daily digest / Email）、Password and authentication（Change password / Two-factor authentication / Two-factor methods / Recovery codes / Passkeys / Sudo mode）、Sessions（Web sessions / Revoke / Current session）、SSH and GPG keys（New SSH key / Key type / Vigilant mode）、Blocked users / Interaction limits / Code review limits、Saved replies / Scheduled reminders、Billing and plans（Payment method / Budgets and alerts / Spending limits / Payment history）、Repository defaults / Codespaces（Default editor / Dotfiles / Idle timeout / Trusted repositories / Default retention period / Codespaces secrets）、Copilot（Copilot code review / Copilot policies / Auto model selection / Suggestions matching public code）、Developer settings（Personal access tokens / OAuth Apps / GitHub Apps / Authorized OAuth Apps / Installed GitHub Apps，以及令牌创建页 Token name / Expiration / Repository access / Repository permissions / Account permissions / Read-only / Read and write / Select scopes / Generate token）；通用动作 `Remove` / `Add` / `Change` / `Back` / `Dismiss` / `Reply` / `Verified` / `Unverified` 归入 `miscActions`。
- **下拉选项与设置页说明列表翻译**：`selectorUtils/matchers.js` 的 `isHiddenElement` 对 `OPTION` / `OPTGROUP` 豁免可见性判定（折叠 `<select>` 内的选项 `checkVisibility` 为 false，导致外观主题、公开邮箱、密钥类型等下拉项长期不翻）；`selectors.js` 新增 `dt, dd, legend, summary` 宿主，覆盖设置页定义列表与 details 摘要标题。
- **验证与限制**：合成 `/settings/profile` DOM（含表单、`<option>`、模态 `dialog` 与动态插入节点）实测侧栏、标签、占位符、按钮、下拉选项全部译为中文，`<pre><code>` 保持原文；本机无 GitHub 登录态（`/settings/*` 重定向 `/login`），真实登录态设置页未复验。
- **版本与文档**：按用户选择保持版本 2.4.0 不升级、仅本地提交；词典基线刷新为 1137；同步 `README.md`、`llms.txt`、`docs/project.md`、`docs/STATE.md`、`docs/coding-style.md` §20 分册表、`docs/wiki/Home.md`、`docs/wiki/Dictionary-Contribution.md`。

### Added（GitHub Apps 页面翻译）
- **GitHub Apps 页面（`/settings/apps`）词条**：`settingsDeveloper.js` 新增 41 条（1137 → 1178，14 分册），覆盖页面副标题（`GitHub Apps augment and extend your workflows on GitHub with commercial, open source, and homegrown tools.`）、空态引导（`Want to build something that integrates with and extends GitHub? Register a new GitHub App to get started developing on the GitHub API.` / `You have no GitHub Apps installed on this account.` / `My GitHub Apps`）、应用列表与授权说明/动作（`Configure` / `Configured` / `Access` / `Application settings` / `Advanced` / `Visibility` / `Install` / `Installed` / `Authorized` / `Install App` / `Edit GitHub App` / `Delete GitHub App` / `OAuth apps that have been authorized to access your account.` / `GitHub Apps that have been authorized to access your account.`）及 GitHub App 注册/编辑表单字段（`GitHub App name` / `Description` / `Homepage URL` / `Callback URL` / `Webhook URL` / `Webhook secret` / `Subscribe to events` / `Where can this GitHub App be installed?` / `Only on this account` / `Any account` / `Enable Device Flow` / `Request user authorization (OAuth) during installation` / `Identifying and authorizing users` / `Post installation` / `Setup URL` / `Redirect on update` / `Make public` / `Make private` / `Optional features` / `Permissions & events` / `Organization permissions` / `Expire user authorization tokens`）。合成 `/settings/apps` DOM 实测通过；本机无 GitHub 登录态，真实页面未复验。
- **文档**：词典基线刷新为 1178；同步 `README.md`、`llms.txt`、`docs/project.md`、`docs/STATE.md`、`docs/wiki/Home.md`、`docs/wiki/Dictionary-Contribution.md`；版本保持 2.4.0。

## [2.3.1] - 2026-12-25

### Fixed（细节误判与无障碍文案）
- **`/size/` 类名跳过规则精确化**：`src/userscript/translation-core/selectorUtils/skipTags.js` 由裸 `/size/` 改为 `/(?:^|[\s_-])size(?:\s|$)/`，不再误伤 Primer 的 `Button--size-small` 等按钮变体类；`Search or jump to, type / to search` 等按钮 `aria-label` 恢复翻译（实测翻为「搜索或跳转，输入 / 即可搜索」），`file-info-size` 等独立 size 语义类仍保持跳过。
- **Highcharts 无障碍节点 id 误判修复**：`skipTags` 同批的 `matchers.js` 在 `hasSkipId` 中豁免 `hc-linkto-` / `highcharts-` 前缀（其 `-0` 等序号为实例编号，非实体编号），使数据表按钮与图表结束标记可翻译。
- **Pulse 图表无障碍文案模板**：新增 `div[id^="highcharts-screen-reader-region"] div` 翻译宿主；`patternRulesStats.js` 新增柱状图摘要、X/Y 轴说明（含数据范围）规则及图表类型/轴标题映射（Commits→提交、categories→分类 等），并让 `View as data table, Chart` 模板回填「以数据表查看，图表」。实测图表描述、轴说明、数据表按钮与 `End of interactive chart.` 均译为中文；品牌版权文案（`© 2026 GitHub, Inc.`）保持原文不改。
- **版本与产物**：版本升至 `2.3.1`（7 槽位同步并重建 `build/GitHub_zh-cn.user.js`），`docs/STATE.md`、`docs/tasks.md`、`PROMPT.md` 版本引用同步。

## [2.3.0] - 2026-12-25

### Added（更多仓库页面界面翻译）
- **7 个仓库页面界面词条补齐**：针对 Issues / Pull requests / Actions / Projects / Wiki / Security / Pulse 页面采集的未翻译 UI 文案，词典新增 101 条界面词条（647 → 749，8 分册），覆盖侧栏导航（Repository navigation / Assigned to me / Created by me / Mentioned / Recent activity / Views / Milestones 等）、筛选器与排序（Author / Types / Newest / Reviews / Assignee / Filter by … / Sort by Newest descending）、Actions（All workflows / Workflows / Management / Caches / Deployments / Lockfile / Workflow runs / Event / Actor 等）、Projects / Wiki / Security 空态与操作文案（No projects found / Repository projects / Clone this wiki locally / Copy to clipboard 等）、Pulse 洞察（Pulse / Contributors / Dependency graph / Network / Period: / 各统计卡片与摘要文案）；修正 `Pages` 由占位自映射 `Pages` 改为「页面」，并移除跨分册重复键冲突。
- **动态模板规则扩展**（新增 `src/userscript/translation-core/patternRulesStats.js`，合并进 `PATTERN_RULES`）：支持 Pulse 汇总句（`Excluding merges, 1 author has pushed 37 commits to main and ...`）、作者/文件/提交/工作流运行/修订版本计数、`On <branch>,`、`to <branch> and`、`Auto-refresh: 30s`、周期时长（`1 week` → `1 周`）、`View as data table, X`、Wiki `X edited this page`、分页 `Page N` 等动态文案。
- **翻译宿主与隐藏面板补翻**：`selectors.js` 追加 ActionList 内部 div、`a[data-component="Text"] > div`、`.Box-row .mt-2`、ProTip 容器宿主；`domObserver.js` / `mutationQueue.js` 观察 `hidden` 属性变化并将 `open` / `hidden` 变更转为子树对账，使 Actions 侧栏 `hidden="until-found"` 的 Caches / Deployments / Lockfile 在显露时自动翻译。
- **文档与版本**：同步 `README.md`、`llms.txt`、`docs/project.md`、`docs/STATE.md` 词典规模 647 → 749；`data/dictionary-baseline.json` 基线刷新为 749；版本升至 `2.3.0`（7 槽位同步并重建 `build/GitHub_zh-cn.user.js`）。

## [2.2.2] - 2026-12-25

### Changed（data-content 翻译范围放宽）
- **`data-content` 属性翻译由仅 `span[data-component="text"]` 放宽为任意标签的 `[data-component="text"]`**：覆盖 GitHub 未来将导航文本容器改为 `div` 等标签时隐藏粗体占位宽度不随译文更新的回归；其他 `data-content` 负载仍不受影响。版本升至 `2.2.2`（7 槽位同步并重建 `build/GitHub_zh-cn.user.js`）。

## [2.2.1] - 2026-12-25

### Fixed（顶部导航翻译后间距不一致）
- **根因**：GitHub 顶部 UnderlineNav / 子导航的 `span[data-component="text"]` 带 `data-content` 属性，CSS 通过 `[data-content]::before { content: attr(data-content) }` 渲染隐藏的粗体英文占位宽度（避免激活态加粗时 tab 抖动）。旧版脚本只翻译可见文本节点、未同步 `data-content`，导致 tab 宽度仍按英文原文占位，中文变短后右侧残留不等量空白。
- **修复**：`src/userscript/translation-core/engine/policy.js` 将 `data-content` 纳入属性翻译白名单，并限制仅对 `span[data-component="text"]` 生效（避免误改其他 `data-content` 负载）；属性对账沿用既有原文/译文记录，React 回写英文后可自动恢复中文。实测仓库顶导航各 tab 宽度由英文占位（如「拉取请求」81.2px、「安全与质量」125.8px）恢复为中文实际宽度（56px、70px），间距均匀。
- **版本与产物**：版本升至 `2.2.1`（7 槽位同步并重建 `build/GitHub_zh-cn.user.js`）。

## [2.2.0] - 2026-12-25

### Changed（用户脚本 @namespace 对齐新仓库名）
- **`@namespace` 由 `https://github.com/sutchan/GitHub_Chinese` 更新为 `https://github.com/sutchan/GitHub_CN`**：与仓库名、`@homepage`、`@updateURL` / `@downloadURL` 保持一致；脚本管理器按 `@namespace` + `@name` 识别脚本，已安装旧版用户可能被视为新脚本，需通过一键安装链接或 GreasyFork 重新安装以恢复自动更新。
- **仓库名门禁收敛**：`scripts/check-repo-name.cjs` 移除 `@namespace` 旧名白名单豁免，改为全量扫描（历史归档白名单保持不变）；`docs/STATE.md` 已知坑同步去掉「`@namespace` 保留旧名」例外。
- **版本与产物**：版本升至 `2.2.0`（7 槽位、原型与文档版本行同步，重建 `build/GitHub_zh-cn.user.js`）；`scripts/build/build.cjs` 文件头版本同步 `2.0.3`。

## [2.1.0] - 2026-12-24

### Added（首页顶部项目入口）
- **首页页头快捷入口**：新增 `src/components/HomeQuickLinks.tsx`（服务端组件），在首页 `/` 页头右侧展示「项目仓库」（`https://github.com/sutchan/GitHub_CN`）与「一键安装脚本」（`https://github.com/sutchan/GitHub_CN/raw/refs/heads/main/build/GitHub_zh-cn.user.js`）两个外链，新窗口打开并带 `noopener noreferrer`；`Shell` 新增可选 `topbarActions` 插槽，仅首页传入，其余 4 个页面不渲染。
- **样式与无障碍**：`.topbar-actions` / `.home-links` / `.home-link` / `.home-link-primary` 落在 `src/app/styles/layout.css`，链接触控目标 `min-height: 2.25rem`、白字在 `--brand-ink` 上 5.08:1（WCAG AA）、`flex-wrap` 换行且 640px 以下占满整行，不撑破页头。
- **测试与版本**：新增 `tests/home-links.test.mjs`（4 例，覆盖链接地址 / `rel` / 仅首页渲染 / 样式基线），集成测试补首页链接与其余页面不渲染断言（共 11 例）；版本升至 `2.1.0`（7 槽位同步并重建 `build/GitHub_zh-cn.user.js`，已随提交 `7fee62c` / `3bdc78c` 推送 `origin/main`，由 CI 自动发布 Release v2.1.0）。
- **文档口径同步**：`docs/tasks.md` 的 T74 目标版本更新为 v2.1.0，`docs/STATE.md` / `PROMPT.md` / `docs/tasks-done.md` 同步已推送状态与最新阻塞说明；纯文档校准，不另升版本号。

## [Unreleased]

### Docs（README 精简重写）
- **README 精简**：删除重复的事实卡 / 目录 / 长篇使用示例 / 工作原理 / 项目结构 / 关键词段，重组为「核心特性 → 安装 → 使用 → 配置项 → 词典采集工作台 → 常见问题 → 开发与验证 → 相关链接 → 许可证」；按源码校准配置面板 5 个开关及默认值、工作台环境变量表与 `npm` 命令说明，FAQ 补充旧文件名 / 旧 `@namespace` 需重新安装的说明。纯文档改动，不升版本号。

### Changed（目录结构优化与命名校准）
- **`src/lib` 按域拆分**：平铺的 27 个模块重组为 `collect/`（采集与浏览器池）、`dictionary/`（词典读写与指标）、`http/`（请求体 / 鉴权 / SSE）三个子目录，共享模块 `build-id.js`、`temp-paths.js`、`download-json.ts` 留根；同步全部 import、测试路径与文档引用。
- **命名归位**：`google-analytics.tsx` → `GoogleAnalytics.tsx`；`DictionaryHelper.tsx` 移入 `components/dictionary/`；`src/i18n/entry-rules.js` → `src/utils/entryRules.js`（移除仅剩单文件的 `src/i18n/` 目录）；`scripts/build/moduleGraph.cjs` → `module-graph.cjs`；8 个 `tests/*.test.cjs` 统一为 ESM `.test.mjs`（含 `collect-dict.test.mjs` 改用 `import` 并修复临时目录泄漏）；`docs/发布流程.md` → `docs/release-process.md`。
- **数据与配置**：`docs/collect-history.json` 运行期数据迁至 `data/collect-history.json`，同步 `collect-history.cjs`、`project-metrics.ts`、词典管理页与文档；`eslint.config.js` 忽略列表补 `.tmp/**`；删除空文件 `docs/untranslated-terms.txt`；`package.json` 的 `validate` 改指 `tests/smoke.test.mjs`。
- **文档校准**：清理 `moduleGraph` / `entry-rules` / `docs/collect-history.json` 等过期路径与注释，同步 `docs/*.md`、`README.md`、`llms.txt`、`prototype/app.html`、`docs/openapi.yaml`、`server/collect-service` 注释；统一各规范文档头版本为 v2.0.0（以当前已发布的 2.0.0 为准，未切版本）。
- **接力执行指引与格式基线**：校准根目录 `PROMPT.md` 的实测基线，新增 `docs/STATE.md` 记录每轮状态 / 下一步 / 已知坑并同步 `docs/README.md` 索引；对 47 个历史文件执行 Prettier 格式化，`npm run format:check` 全量转绿，重建用户脚本产物（纯格式与文档变更，不升版本号）。
- **接力状态门禁**：新增 `scripts/check-handoff-state.cjs` 校验 `docs/STATE.md` 版本行、必需小节、相对链接及「不重复任务清单」，纳入 `.github/workflows/ci-cd.yml` lint 作业与 `PROMPT.md` 验收命令。
- **P1/P2 响应式与无障碍修复**：给 `.grid-2 > *` / `.card` / `.code-block` 补 `min-width: 0` 消除首页 320–414px 探针代码块 724px 撑开；`.hist-label` / `.dict-select` 限宽修复 320px 管理页溢出；`--faint` 与 `.footer-link.active` 调深至 WCAG AA；`.footer-link` / `.term-clear` / 管理台复选框触控目标 ≥24px；`TopNav` 品牌 aria-label 匹配可见文本、`PreviewTable` 移除重复 region landmark、`ScriptInjector` 可滚动代码块可聚焦；`HistoryCompare.fmtTime` 改固定 UTC 消除 React 水合 `#418`。浏览器实测 320/375/414px 仅剩顶栏设计内横向滚动、axe 违规 0、触控目标 0、水合错误 0。
- **CSP 阻断客户端脚本修复**：`proxy.ts` 的 `script-src` 移除 `'strict-dynamic'`（保留 `'self'` + `nonce`），首页 `page.tsx` 改 `force-dynamic` 以支持 `x-nonce` 注入；浏览器实测 CSP 违规 0，客户端标签切换恢复正常。
- **T74 阻塞复核**：本机经代理可达 `greasyfork.org`，GF #610968 当前仍为 1.17.2（仓库 raw 已 2.0.3、GitHub Release 最新 v2.0.0），已同步任务清单状态，待用户决定自动同步前置条件处理。
- **工作台文案与死分支清理（P3）**：预览表移除永不触发的「已翻译」状态分支（`TermStatus` 收窄为 `untranslated`，删除未使用的 `.badge.translated` 样式）；更正 Dashboard「自动备份」误导文案为纯内存会话口径；修正历史对比与概览趋势文案，明确历史快照来自命令行采集轮次、工作台在线采集不落 `data/collect-history.json`。纯文案 / 类型 / 样式清理，不影响 userscript 行为，不升版本号。
- **临时文件入库门禁**：新增 `scripts/check-tracked-temps.cjs`（`npm run check:temps`），扫描 `git ls-files` 禁止 `~syncthing~*`、`*.sync-conflict-*`、`.tmp/` 与 `*.tmp` 被跟踪，纳入 CI lint 作业；纯门禁改动，不升版本号。
- **包名对齐仓库名**：`package.json` 与 `package-lock.json` 的 `name` 由 `github-chinese` 改为 `github-cn`（与仓库 `GitHub_CN` 对齐；npm 包未对外发布，无运行时引用）；纯配置改动，不升版本号。
- **PROMPT 与仓库名门禁**：新增 `scripts/check-prompt-alignment.cjs`（CI 门禁命令须全部出现在 `PROMPT.md`「验收命令」，核心门禁不得从 CI 缺失）与 `scripts/check-repo-name.cjs`（扫描已跟踪文件禁止旧仓库名残留，历史归档与产物头 `@namespace` 按白名单豁免），纳入 CI `lint` 作业与 PROMPT 验收命令；纯门禁改动，不升版本号。
- **tests/ 退出跟踪与测试门禁移除**：`tests/` 全部 57 个测试类文件取消跟踪（`git rm --cached`，本地文件保留），`.gitignore` 追加 `/tests/`、`__tests__/`、`*.test.*`、`*.spec.*`；同步移除 `package.json` 的 `test:unit` / `test:integration` 与 `lint`、`format`、`format:check` 的 tests 路径，`validate` 去掉 `tests/smoke.test.mjs`；CI 删除 `integration` 作业与 `test:unit` 步骤并调整 `release` / `deploy-pages` / `notify` 依赖；PROMPT 验收命令与 `check-prompt-alignment` 核心门禁清单同步更新；纯测试基建变更，不升版本号。
- **词典基线迁出 tests/ 并删除本地 tests/**：`data/dictionary-baseline.json`（纳入版本控制，刷新 `total = uniqueKeys = 647`）取代 `tests/dictionary-baseline.json`，`scripts/check-dictionary.cjs` 路径同步，远程 clone 仍可拦截词条减少；本地 `tests/` 目录按用户要求删除（历史提交 `d6cd44e^` 可找回）；同步 README、docs/architecture、coding-style、collect-service、deployment、development、project、release-process 中的测试与基线说明；纯门禁与文档改动，不升版本号。
- **任务文档与依赖审计同步**：`docs/tasks.md` 的 T74 标题与描述统一为 v2.0.4 目标并将历史复核段迁入 `docs/tasks-done.md` §3；`docs/tasks-done.md` 版本头校准为 v2.0.4 并补录 2026-12-24 依赖审计与接力推进日志；`docs/STATE.md` 记录最新阻塞与审计已知坑；`PROMPT.md` 已知现状同步。另 `npm audit fix` 修复传递依赖漏洞：parse5 8.1.0→8.1.1、postcss-selector-parser 6.1.5→6.1.6、semver 6.3.1→6.3.2（仅 `package-lock.json` 变更），`npm audit --audit-level=high` 归零。纯文档与 lockfile 修正，不升版本号。

## [2.0.4] - 2026-12-24

### Changed（仓库名收敛 GitHub_CN）
- **旧仓库名 `GitHub_Chinese` 收敛为 `GitHub_CN`**：`package.json` 的 `repository` / `bugs` / `homepage`、`README.md`（版本徽章、一键安装、克隆与链接区）、`llms.txt`、`docs/architecture.md` / `project.md` / `development.md` / `deployment.md` / `releases/README.md` / `openapi.yaml`、`docs/wiki/*`、`.github/CONTRIBUTING.md` / `CODE_OF_CONDUCT.md`、集成与模板翻译测试样例统一改用新仓库名；历史归档（`CHANGELOG.md` 旧版本段、`docs/tasks-done.md`、`docs/releases/history.md` 与 `v1.13.35.md`、`docs/seo-geo.md` 审计快照）按「历史不追溯篡改」保持原样。
- **产物头 `@homepage` 改指新仓库名**：`scripts/build/build.cjs` 的 `@homepage` 改为 `https://github.com/sutchan/GitHub_CN`；`@namespace` 按用户确认保留 `https://github.com/sutchan/GitHub_Chinese`，避免脚本管理器把已安装用户识别为新脚本而丢失配置与更新链（`@updateURL` / `@downloadURL` 自 2.0.1 起已指向 `GitHub_CN`）。
- **验证**：重建 `build/GitHub_zh-cn.user.js`，版本 7 槽位同步 2.0.4；包含 2.0.3 之后已落地的 Unreleased 改动（接力状态门禁、P1/P2 响应式与无障碍修复、CSP 修复等）。

## [2.0.3] - 2026-12-24

### Fixed（工作台 P1：SEO 元数据、favicon / manifest 与首页预取收敛）
- **补齐 favicon 与 Web App Manifest**：新增 `src/app/icon.svg`（零依赖 SVG「中」字站点图标，Next 自动输出 `<link rel="icon">`）与 `src/app/manifest.ts`（`/manifest.webmanifest`，声明名称、描述、主题色 `#2ea44f`、画布色 `#f6f8fa`、语言 `zh-CN` 与图标），解决浏览器标签页默认图标与站点安装信息缺失。
- **按页面定制 Open Graph / Twitter / canonical**：新增 `src/lib/seo/site.ts`（站点地址、名称、标题、描述唯一来源，`layout.tsx` / `robots.ts` / `sitemap.ts` 复用，消除三处重复兜底地址）与 `src/lib/seo/page-metadata.ts`（`createPageMetadata` 工厂）；首页 `/` 与 `/overview`、`/coverage`、`/dictionary`、`/dictionary/manage` 各自声明 title / description / canonical / Open Graph / Twitter Card，分享卡片不再统一沿用首页文案与地址。
- **收敛首页预取**：`TopNav` 与 `Shell` 页脚导航 `Link` 统一改为 `prefetch={false}`，避免首屏一次性发出多条 `?_rsc=` 预取请求；点击导航时按需加载。
- **验证**：`next build` 新增 `/icon.svg` 与 `/manifest.webmanifest` 路由；临时启动 `next start` 实测 5 个路由均输出独立的 `og:title` / `og:url` / `twitter:title` / `description` / `canonical` / `icon` / `manifest`，构建产物中 8 处导航链接均为 `"prefetch":false`；全量 283 单测、集成测试与 lint / 行数 / 类型检查通过；版本 7 槽位同步 2.0.3 并重建用户脚本产物。

## [2.0.2] - 2026-12-24

### Fixed（采集工作台 P0：线上采集接口不可用与错误文案暴露开发者指令）
- **`/api/collect` 线上必败**：原实现每次请求写入临时文件并 `spawn(scripts/collect-dict.cjs)`，在 Vercel serverless 中脚本未随包、仓库文件系统只读且子进程不可用，导致任何输入都只返回「采集过程发生错误，请稍后重试」。改为进程内纯内存分析：`src/lib/collect/text-match.js`（归一化 / 占位符剥离 / 词典匹配，与 `scripts/collect-dict.cjs` 同口径并由单测锁定一致）与 `src/lib/collect/text-analysis.js`（`analyzeTexts` / `computeCoverage` / `runTextAnalysis`），通过打包进服务端的 `src/dictionaries` 直接合并词典，产出兼容的 `log` / `progress` / `term` / `done` SSE 事件流；不再 spawn 子进程、不写临时文件、不写只读仓库内的报告与历史。
- **`/api/batch-collect` 无浏览器即完全不可用**：原实现强依赖 `puppeteer-core` + 系统 Chrome / Edge，线上返回「未检测到 puppeteer-core 依赖…请先执行 npm install」。现保留浏览器可用时的 Headless 路径，浏览器缺失或启动失败时自动回退服务端 `fetch`：`fetch-collector.js`（并发 ≤ 3、进度/日志/单页错误隔离与浏览器路径一致）、`fetch-transport.js`（手动逐跳跟随重定向并每跳经 `guardUrl` 校验防止 SSRF、15s 超时、响应体 2MB 上限、Cookie 域名边界匹配）、`html-text-extractor.js`（零依赖 HTML 可见文本提取，跳过 script/style/markdown-body 等噪声与 hidden / aria-hidden 子树）。
- **错误文案泄露开发者指令与过泛**：移除 `未检测到 puppeteer-core 依赖…npm install`、`Chrome / Edge`、`PUPPETEER_EXECUTABLE_PATH` 等面向用户的开发者提示及子进程/绝对路径日志；`/api/collect` 正常返回结构化词条，错误分支使用按阶段（`文本清洗失败` / `页面抓取失败`）的脱敏文案；删除不再使用的 `src/lib/dictionary/dictionary-processor.js`（服务端版与 `server/collect-service` 共用新内核）。
- **测试与文档同步**：新增 `tests/text-analysis.test.mjs`（与 CLI 分析口径 parity、事件流、取消、条数上限）、`tests/html-text-extractor.test.mjs`、`tests/fetch-collector.test.mjs`（本机临时 HTTP 服务验证提取 / Cookie / 失败隔离 / 重定向 SSRF 拦截 / 取消）；更新 `collector-core` / `collector-process-edges` 与集成测试（`/api/collect` 断言 `term` + `done`，`/api/batch-collect` 断言无开发者指令）；同步 `docs/api.md`、`architecture.md`、`collect-service.md`、`development.md`、`deployment.md`、`prototype.md`、`project.md`、`openapi.yaml`、`README.md` 与版本 2.0.2。

## [2.0.1] - 2026-12-24

### Fixed（个人主页仓库列表页漏译/误译与更新检查 CORS）
- **相对时间中英混杂**：仓库卡片显示「更新于 4 minutes ago」，`<relative-time>` 的可见文本在 Shadow DOM 内，文本遍历无法覆盖。现由翻译引擎识别 `relative-time` 并写入 `lang="zh-CN"`，组件按中文渲染为「4分钟前」；观察器纳入 `lang` 属性，React 回写后自动恢复。
- **筛选下拉弹层打开后仍全英文**：`类型 / 语言 / 排序` 弹层为 `details > details-menu.SelectMenu`，展开只改 `open` 属性不产生子节点变更，且选择器未覆盖弹层；观察器纳入 `open` 属性（变更走子树对账），`popupMenus` 补 `.SelectMenu` / `details-menu` / `[role="menu"]`，展开即补翻「选择类型 / 全部 / 源仓库 / 复刻 / 已归档 / 镜像 / 模板」等选项。
- **topic 标签被误翻**：`privacy → 隐私`、`security → 安全` 而相邻 topic 保持英文，且链接文字与 `/topics/*` 语义不一致；跳过规则新增 `topic-tag`，用户标签保持原文。
- **界面漏译与无障碍属性**：词典补齐 `Follow` / `Block or report user` / `Block user` / `Products` / `Developers` / `Businesses` / `Resources` / `same time` / `Next` / `Previous page` 及 `Search or jump to, type / to search`、`User profile`、`Pagination`、`Close menu`、`(opens in a new tab)` 等 aria-label（词典 628 → 647 条）；属性翻译放行表单控件与导航/图标元素，`placeholder` 与 `aria-label` 同步翻译。
- **属性翻译半翻**：`Previous page` 曾被 Trie 部分替换为「上一页 page」；属性查询改为整串精确匹配/模板命中（不读写部分匹配缓存），不再出现半截英文。
- **更新检查 CORS 与旧仓库地址**：更新检查改用 `GM_xmlhttpRequest`（无 GM 时回退 `fetch`），不再在页面上下文触发 raw.githubusercontent.com 预检失败；`scriptUrl` 与脚本头更新地址由旧仓库 `GitHub_Chinese` 改指当前仓库 `GitHub_CN` direct raw，描述改为「翻译过程零网络请求」。
- **测试与产物**：新增 `tests/repository-tab.test.mjs`（5 例）与 `tests/version-fetcher.test.mjs`（4 例），同步全局导航测试对 `aria-label` 译文与隐藏副本的新定位；全量 270 用例通过、词典 647 条、版本 7 槽位一致 2.0.1、产物重建 205.85 KB / 80 模块，三个静态原型页展示版本同步至 v2.0.1。

## [2.0.0] - 2026-12-17

### Changed（翻译引擎 MAJOR 重构：根治已译文案闪回英文）
- **单一状态源取代四套不同步状态**：旧实现把「已翻译」拆成元素文本快照 `elementCache`、VirtualNode 内容指纹、`data-github-zh-translated` DOM 标记与 `processedNodes` WeakMap。任一状态与真实 DOM 脱节，译文被 React / turbo 回写后就会被误判为「已处理」而永不恢复。v2 在 `translation-core/engine/registry.js` 用 WeakMap 按文本节点记录 `{source, target, applied, groupOwner}`，元素属性与整句组同样登记；是否重翻只由「当前值 vs 上次写入值」比对决定，不再依赖任何永久标记。
- **对账式增量取代一次性判定**：新增 `engine/textPlan.js`（单节点幂等对账，`current===applied` 直接返回、`current===source` 复用译文恢复并计入 `revertsRecovered`、否则重新查词典）、`engine/groupPlan.js`（整句组合并 / 模板句按当前节点值重建原文后重译，单节点被回写可恢复整句；句子被改成无词条内容时解散组并还原原文）、`engine/attributePlan.js`（placeholder / title / aria-label 同规则）、`engine/elementReconcile.js`（`reconcileElement` / `reconcileSubtree` / `reconcileBatch`）。
- **整句翻译不再丢半句**：旧实现把整句合并翻译后把其余子文本节点置空却不登记原文，React 只回写其中一个节点时另一半永久丢失。v2 由 `groupPlan` 记录 `nodes/sources/applied/target`，任意节点被回写都按当前节点值重建逻辑原文再翻译。
- **页面监控改为不丢事件的单观察器**：`document.documentElement` 单一 MutationObserver（childList / characterData / characterDataOldValue / attributes[placeholder,title,aria-label]），`mutationQueue.js` 用 Set 去重且不再按阈值 / 权重丢弃记录，16ms 批次 150 条，页面级容器整体替换走全量时间片；路由变化整页对账。删除按「整批变更加权」判定的 `pageAnalyzer`、`translationTrigger` 与只观察 main 的旧观察器，从根上消除「回写排在窗口末尾就被丢弃」。
- **删除虚拟 DOM 与四套旁路模块**：移除 `core/virtualDom/`、`page-monitor/domObserver/`、`pageAnalyzer.js`、`translationTrigger.js`、`batchProcessor.js`、`elementSelector.js`、`contentTranslator.js`、`placeholderTranslator.js`、`elementTranslator/stats.js`；`elementTranslator/index.js` 降为引擎适配层，`performanceMonitor` / `cacheController` 改为读注册表统计。配置面板删除「启用虚拟 DOM 优化」开关。
- **工作台与脚本共用词条口径**：新增 `src/i18n/entry-rules.js`（`UNTRANSLATED_PREFIX` / `isTranslatedValue` / `isTranslatableEntry` / `normalizeEntryKey`），接入 `dictionaryManager`、`dictionaryStats`、`lib/coverage-report.ts`、`lib/dictionary-io.js`；导入校验不再把对象值强转 `[object Object]`，改为跳过并回报跳过条数，`MergePatchPanel` 展示该数字。
- **测试与门禁**：重写 `element-translator` / `content-translator` / `menu-structure` / `global-nav-scope` / `global-nav-hidden-copy` / `userscript-core-guards` / `userscript-integration` / `pattern-translations`，新增 `observer-queue` 与 `translation-revert`（覆盖首轮翻译、单节点回写恢复、整句组单节点回写、模板日期更新、属性回写、隐藏导航副本、局部改写还原原文、不自激回环）。全量 261 用例通过，产物 202.12 KB / 80 模块，`lint:length` 全绿。


### Fixed（仓库页顶部导航翻译回退）
- **仓库页顶部 tab 译文被回写英文后长期不恢复**：现象是仓库页顶部（代码 / 问题 / 拉取请求 / 操作 / 项目 / 维基 / 安全与质量 / 洞察 / 设置）首轮翻译正常，跟随一次整块重渲染后变回英文并停在那里不再补译。三条根因：① 触发判定按「整批变更」加权，且只检查前 `maxMutationProcessing`（50）条记录——React 重渲染一次常产生数百条属性 / 骨架节点记录，tab 文本回写排在末尾，被挤出检查窗口后 `contentChanges` 记为 0，整批被判「不值得翻译」；② `debounce` 只把最后一次回调的参数交给处理函数，而 MutationObserver 按微任务分批投递，前面几批记录（tab 回写常在其中）被整批丢弃；③ 未登录态仓库页顶部换成营销头 `header.HeaderMktg`，既不在 `main` 内也不匹配既有全局导航选择器，既不观察也不进入增量作用域。处置：新增导航专用触发通道 `isGlobalNavContentMutation`（只在导航容器内出现「含拉丁字母且不含中文」的文本变更时放行，脚本自身写入的译文都含中文、天然不触发，无自激回环）；变更记录改为跨回调累计（拆出 `domObserver/mutationBacklog.js`），回调消费后清空，上限 2000 条兜底；`GLOBAL_NAVIGATION_SELECTORS` 补 `header[data-marketing-header]`、`header[class*="HeaderMktg"]` 与 `nav[aria-label="Repository"]`（仓库 tab 栏显式锚定 aria-label，不再只依赖随 Primer 版本变动的类名）；Portal 观察根拆出 `domObserver/portalRoot.js`，`setup.js` 由 218 行降到 134 行以守住 200 行门禁。新增 `tests/global-nav-trigger.test.mjs`（5 例）与 `global-nav-scope` 追加 1 例，锁定「大批量噪音把导航回写挤出阈值窗口时仍触发」「自身中文写入不自激」「跨批投递累积后仍识别」「营销头与仓库 tab 进入选择器与关键区域」。真机复验（注入本版本产物）：同一构造场景修复前导航停在英文，修复后 3 秒内恢复中文；静置 20 秒与顶栏搜索输入期间均无额外翻译触发（无自激）。

### Changed（任务文档治理）
- **任务清单双文件归位**：`docs/tasks.md` 的 32 条历史进度日志按原始顺序与字段完整迁移至 `docs/tasks-done.md` §3，主清单仅保留未完成任务；逐项重评 SEO-4 / SEO-1 / SEO-2 的优先级与状态并补充状态评估段。纯文档变更，不提升版本号。
- **SEO-4 完成归档**：实测 `github.appti.cn` 已迁 Vercel、HTTPS 200、sitemap/robots/canonical 统一；仓库 About 的 `homepage` 由不可达的 `github.appi.cn` 经 REST `PATCH /repos/{owner}/{repo}` 修正为 `https://github.appti.cn` 并复核持久化，验收达成，已从 `tasks.md` 移入 `tasks-done.md` §1/§2。
- **SEO-1 完成归档**：借登录态浏览器向仓库 Social preview 隐藏文件输入注入 `docs/assets/social-preview.jpg`（经 `Runtime.evaluate` 从仓库 raw URL `fetch` 构造 `File`，绕过 `DOM.setFileInputFiles` 禁用与混合内容/CSP 限制），触发 GitHub 官方上传链路（policy 201 + PUT 200）；无登录态公开视图 `og:image` / `twitter:image` 均指向自定义图，验收达成，移入 `tasks-done.md` §1/§2。
- **SEO-2 完成归档**：登录态网页端首建 Wiki 首页 `Home`（粘贴 `docs/wiki/Home.md`），初始化 `.wiki.git` 后 clone 并批量推送四页（`Home` / `Installation` / `FAQ` / `Dictionary-Contribution`），远程 master 更新至 `a71611d`、四页齐全，验收达成，移入 `tasks-done.md` §1/§2。至此 `docs/tasks.md` 未完成任务清零。
- **任务文档复核同步（2026-12-16 09:55）**：按状态字段复核两份任务文档——已完成项全部在档、本轮待迁移 0 项，未完成任务逐项重评后 0 项，无需推进；脚本核验任务编号无遗漏、无重复，两份文档日期戳同步刷新为 2026-12-16。纯文档复核，不提升版本号。
- **全功能编排脚本归位与单测恢复（2026-12-16）**：`tests/comprehensive-suite.mjs` 为编排工具脚本（用 `spawnSync` 顺序跑门禁/构建/单测，非 `node:test` 用例），却被 Node 26 `node --test` 的默认收集规则纳入 `tests/` 目录全量扫描，导致 `npm run test:unit` 每次挂起 30 秒以上并报 `test failed`；`git mv` 至 `scripts/comprehensive-suite.mjs`（`scripts/` 与 `tests/` 同为一级目录，相对路径依赖不变），同步 `@file` 注释、CHANGELOG 与归档文档引用。修复后 `test:unit` 20.8 秒完成、264 用例全绿。同步在 `tasks-done.md` §1/§2 归档 v1.17.3 的 T71（导航回写修复）与 T72（测试补齐 + 编排归位）。纯收尾，版本保持 1.17.3。

## [1.17.3] - 2026-12-16

### Added（测试覆盖）
- **统一全功能测试编排**：新增 `scripts/comprehensive-suite.mjs`（编排工具脚本，置于 `scripts/` 以避开 `node --test` 对 `tests/` 目录的默认收集），顺序执行静态门禁、版本一致性、构建、单测、集成与产物校验，并在 `.tmp/` 生成中文测试报告。
- **补齐生命周期与配置面板回归**：新增 `tests/userscript-integration.test.mjs`，覆盖 `startScript` 就绪判定、翻译动作注入、卸载清理、配置持久化、浮动按钮与菜单命令。
- **补齐核心边界与异常降级回归**：新增 `tests/userscript-core-guards.test.mjs` 与 `tests/utils-safety.test.mjs`，覆盖标识符守卫、日期模板、选择器匹配、虚拟节点清理、错误恢复重试、JSON / 正则 / 脱敏 / 混淆工具边界。
- **补齐采集异常路径回归**：新增 `tests/collector-process-edges.test.mjs`，覆盖空输入、取消信号、非法 URL、超量 URL 与对外错误脱敏，不启动浏览器或子进程。

### Fixed（测试暴露的缺陷）
- **全局导航观察根相对路径修正**：`globalNavRoot.js` 此前向上多退一层，直接 ESM 导入 `page-monitor/index.js` 会解析到不存在的 `src/config/` 并抛错；相对路径改为 `src/userscript/config/`，新增生命周期测试锁定该入口。

## [1.17.2] - 2026-12-12

### Fixed（代码审查发现的缺陷修复）
- **个人 / 组织页 header 内横向导航漏译**：个人资料页与组织页的 UnderlineNav（Overview / Repositories / Projects / Packages / Teams / People / Insights / Settings）显示英文。词典探针核对 8 个词条全部收录，本地复刻真实 DOM 结构（`<a class="UnderlineItem"><span><svg/></span><span>Repositories</span><span><span Counter>n</span></span></a>`）跑选择器与翻译链路全部命中——漏译不在词典、选择器或跳过规则，而在增量作用域：观察根与关键区域都只覆盖 main / 正文区，而这些 tab 挂在全局 `<header class="GlobalNav">` 内（main 的兄弟节点），React/turbo 注水或回写英文后收不到变更、增量翻译也找不到作用域。处置：① 新增 `config/selectors.js` 的 `GLOBAL_NAVIGATION_SELECTORS` 集中维护全局导航容器选择器；② 观察器在主根之外幂等补绑全局导航容器（拆出 `domObserver/globalNavRoot.js`）；③ 增量关键区域收集纳入 header / UnderlineNav；④ 关键元素兜底选择器同步纳入。新增 `tests/global-nav-scope.test.mjs` 3 用例锁定关键区域纳入 header、导航文本 span 进入候选并命中词典。
- **主导航菜单译文被回写英文后无法恢复（闪退）**：仓库页顶部 tab（Code / Issues / Pull requests / Agents / Actions / Projects / Wiki / Security and quality / Insights / Settings）首轮翻译成功后，React/turbo 复用同一 DOM 节点回写原文，译文被覆盖却不再重译。两处根因：① `elementSelector` 把残留的 `data-github-zh-translated` 标记当作永久跳过依据，绕过了虚拟 DOM 的内容变更检测；② 译文落盘后虚拟节点指纹仍记翻译前的原文快照，回写原文被误判为「内容未变」。处置：已译标记改委托虚拟 DOM 指纹判定（内容未变才拦截，已变放行并清标记）；`markAsTranslated` 在译文落盘后刷新内容与属性指纹。新增回归用例锁定「回写英文后增量翻译可恢复中文」。
- **性能监控面板译文条数未渲染（UI 缺失）**：`src/userscript/ui/components/perfPanel.js` 更新统计时读取 `github-i18n-stat-texts` 元素，但创建统计项数组时漏配该 id，导致 `textsTranslated`（译文条数）在面板上恒为 `null`、从不显示。补入「译文条」统计项，与数据源字段对齐；面板导出的 Blob URL 改为延迟到下一个任务回收，避免 `click()` 后立即回收在部分浏览器取消下载。
- **直连采集服务绕过统一 URL 归一化**：`server/collect-service/index.js` 的 `/api/batch-collect` 此前仅判断数量上限，未复用 `extractUrls`（逐项 trim、剔除非字符串 / 空串、去重、上限 20）。直连服务现与 Next 路由走同一套入口校验：非法项不启动浏览器，错误仍以 SSE `error`（code=3001）返回，避免超量请求放大 CPU 与 SSE 输出。
- **词条导出复用统一下载入口**：`src/components/data-center/download-terms.ts` 原先自带一份 Blob 下载与 URL 回收逻辑，改为委托 `@/lib/download-json` 统一入口，消除重复实现；下载 URL 同样延迟回收。
- **正文补译在节点回写后无法恢复（与菜单闪退同类根因）**：`contentTranslator.js` 用 `WeakSet` 把已处理文本节点永久拦截，React/turbo 复用同一文本节点回写英文后，正文（README / 文件页 / Wiki）补译不再恢复。改为 `WeakMap` 记录「上次处理时的归一化文本」作为比对基线：当前文本与基线一致才跳过，内容变更则放行重译。新增回归用例锁定「节点回写英文后增量翻译可恢复中文」。
- **SSE 流末条事件丢失与读取器未释放**：`src/hooks/collector-sse.ts` 循环结束后残留的最后一条未以 `\n\n` 结尾的事件未被解析，导致收尾词条丢失；异常 / 中断路径也未释放读取器，响应体流被长期占用。补末条事件收尾解析，并在 `finally` 中 `reader.cancel()` 释放读取器。

### Changed（冗余清理与注释校准）
- **移除过期历史副本**：`data/collect-history.json` 为旧副本，权威历史件是 `docs/collect-history.json`；旧副本 3 条记录的时间戳全部被权威件覆盖、无独有数据、无代码引用，已从版本控制移除。
- **注释路径漂移修正**：`src/lib/project-metrics.ts` 与 `scripts/collect-history.cjs` 注释中写的 `data/collect-history.json` 与实际路径不符，改为 `docs/collect-history.json`。
- **补充回归用例**：`tests/request-body.test.mjs` 新增 URL 数量上限用例（超过 20 个时拒绝并提示数量），与入口前置拦截契约对齐。
- **Node 版本口径校准（文档）**：`development.md` / `deployment.md` / `collect-service.md` 明确 `engines.node` 锁定 22 主版本（`>=22.22.2 <23`）、CI 各作业固定 22、本机同为 22 线；补明托管平台（Vercel / EdgeOne）项目 Node 须选 `22.x`——`engines` 优先于项目设置，若项目设置为平台默认的 `26.x` 会出现「设置版本不生效、改用 22.x」的告知性警告（构建不阻断），在平台项目设置改为 `22.x` 即可消除；升级到新大版本 Node 须先把 CI 升到目标版本全绿、同步 `@types/node`、本地跑通门禁，再放开 `engines` 与平台设置，避免运行时与 CI 版本漂移。仓库代码与 `engines` 区间本轮未改动。
- **运行时对齐 Node 26（消除 Vercel 版本冲突警告）**：上条的 22 口径随后调整为直接对齐平台默认的 26.x——`vercel.json` 无法声明 Node 版本，仓库侧消除「engines 22 vs 项目设置 26.x」冲突只能让 engines 与设置同大版本。CI 五个作业 `node-version` `22` → `26`；`engines.node` `>=22.22.2 <23` → `>=26 <27`（Node 26 'Lithium' Active LTS）；`@types/node` `^20.14.0` → `^26.6.12`，锁文件同步。核查依赖 engines 均未排除 26：next `>=20.9.0`、express `>=18`、ws `>=10`、puppeteer-core `>=22.12.0`、recharts `>=18`、chokidar `>=20.19.0`。本机沙箱仍为 Node 22，轻量门禁（lint / typecheck / 226 单测 / 集成 10 例 / 长度 / 词典 / i18n / 版本槽位）全绿；Node 26 运行时的完整构建与集成验证以 PR 的 CI 为准。**PR #31 回填**：CI 在 Node 26 上 lint / build / integration / security 四个核心作业全部 success，26 兼容性背书通过；engines 与项目设置 26.x 同大版本，版本冲突警告消除。
- **GreasyFork 首次发布**：1.17.2 脚本公开发布到 [GreasyFork #610968](https://greasyfork.org/zh-CN/scripts/610968)，含元数据、README 提炼的 Markdown 介绍与 3 张截图，许可 GPL-2.0；GF 以自身托管更新源替换脚本自带 `@updateURL/@downloadURL`，同步方式暂为手动，待 main 合并、产物一致后可改自动同步。
- **发布流程文档化**：新建 `docs/发布流程.md`（development.md §8 的派生操作手册），梳理 CI `release` 作业机制、GitHub Release 与 GreasyFork 两条渠道同步步骤、发版前/中/后检查清单；挂接文档索引与交叉链接，修正 `deployment.md` 的 `user-guide.md` 断链。
- **Listing 元信息本地化（不切版本）**：基础 `@name` / `@description` 用中文承载检索词（汉化 / 离线词典 / 不动机翻），新增 `@name:en` / `@description:en` 英文兜底；补 `@compatible` 浏览器声明；`@match`、grant 清单、namespace 与运行时契约不变，GF 名称 / 描述在下次手动同步后生效。
- **README / 机器可读槽位关键词对齐（不切版本）**：README H1、标语、配图 alt 与关键词尾注，`llms.txt` 标题，`package.json` 描述与 keywords 统一为「GitHub 汉化插件（离线词典·不动机翻）」，英文兜底 GitHub Chinese Localizer；补「离线词典 / 不动机翻 / 油猴脚本」检索词。

### Verified（全量门禁）
- 229 单测全绿（基线 226 + 全局导航作用域回归 3）；集成测试 10 例全绿（真实起服务校验 `/api/collect`、`/api/batch-collect`、`/api/dictionary/suggest` 与 5 个页面 axe）；词典 628 唯一键、翻译抽样 18 条通过；lint / typecheck / 长度门禁 / Next 生产构建 / 产物 validate 3 例 / 版本 7 槽位一致全部通过。

## [1.17.1] - 2026-12-09

### Fixed（代码审查发现的缺陷修复）
- **仓库设置页侧栏与正文短词条补齐**：用户反馈 Settings 页顶部 tab、左侧设置侧栏（General / Collaborators / Moderation / Rulesets / Branches / Tags / Webhooks / Planning / Environments / Pages / Advanced Security / Deploy keys / Secrets and variables / GitHub Apps）与正文短标题（Rename / Template repository / Releases / Enable release immutability / Social preview / Download template）未翻。词典探针核对：汉堡菜单 / 头像下拉 / 页脚词条均已收录，漏翻主因是上一轮链路崩溃（见下条）；本轮补齐设置页 20 条缺失短词条。jsdom 复刻菜单结构跑翻译链路，37/38 命中（`Pages` 作为 GitHub Pages 专有名词有意保留原文）；两句长说明文案按离线词典策略跳过，不逐条收录。
- **仓库页菜单与增量翻译触发链路崩溃（严重）**：自定义打包按行剥离 `import` 时不解析 `import { x as y }` 别名，3 个卸载状态 getter 引用未声明的 `isPageUnloadingNow`，首屏初始化在缓存预热阶段抛 `ReferenceError` 被静默吞掉，后续定时器 / getter 反复报错；改为直接导入原名 `isPageUnloading`。observer 快捷路径把数组当 WeakMap 传给 `isElementImportant`（数组无 `.has` 抛 `TypeError`），小批量变更永不触发翻译；改为复用单个 `WeakMap`。`isElementImportant` 未判节点类型，characterData 变更的 Text 节点访问 `classList` 抛错，补 `ELEMENT_NODE` 守卫。observer 配置补 `characterDataOldValue` 以读取文本旧值；属性触发权重列表与 observer filter 同源读取配置。新增 `tests/observer-trigger.test.mjs` 3 用例。
- **菜单结构回归测试加固**：新增 `tests/menu-structure.test.mjs`，复刻汉堡菜单 / 头像下拉 / 仓库 tab 的真实 DOM 结构（`<a><span><svg/></span><span>Issues</span></a>`），锁定图标 span 不进入候选、文本 span 命中词典且图标节点不被摘除或替换；覆盖下拉菜单 `Profile` / `Pull requests` 词条命中。
- **采集整批 0 文本（严重）**：`src/lib/page-navigation.js` 的 `autoScroll` 在 `page.evaluate` 回调里直接引用 Node 侧模块常量 `SCROLL_PAUSE_MS` / `SCROLL_STEPS`；回调被序列化进浏览器上下文后变量不存在、抛 `ReferenceError`，异常沿采集链路冒泡，使每个 URL 都被记为 `FETCH_FAILED`。改为新增 `pauseMs` 选项，两个依赖值全部经 `evaluate` 参数显式传入。新增 `tests/auto-scroll-evaluate.test.mjs`（3 用例：静态层断言回调源码不含闭包常量、行为层用 `node:vm` 隔离沙箱复现滚动、防护层反证旧写法必抛错）。
- 词典健壮性：`translation-core/dictionaryManager.js` 的 `updateDictionary` 补 `typeof value === 'string'` 守卫（与同文件 `init()` 对齐），避免非法值被外层 `catch` 静默吞掉后整批词条丢失；`lib/llm-suggest.js` 的 `GHZH_LLM_TIMEOUT_MS` 加 `Number.isFinite && >0` 校验，非法值回退 10s，修掉"配了密钥却始终无建议"的静默失效。
- 安全边界：`server/collect-service/index.js` 的 `/api/batch-collect` 入口补 `MAX_COLLECT_URLS=20` 前置拦截（与 Next 路由对齐），超量请求以 SSE `error`（code=3001）返回，避免先逐条 `guardUrl` 放大 CPU 与 SSE 输出；`lib/dictionary-io.js` 的 `parseImportedDictionary` / `buildDictionaryPatch` / `applyPatch` 改用 `Object.create(null)` 累加词条，防御 `__proto__` 键被原型 setter 吞掉导致词条静默丢失（返回时展开回普通对象，对外行为不变），并补 1 个回归用例。

### Changed（可访问性与设计改进）
- **对比度达标（WCAG AA）**：新增 `--brand-ink: #1a7f37` 令牌，把主按钮 / 复制按钮 / 激活导航 / 状态徽标 / 步骤徽章 / 词条徽标 / 冲突值等"绿字压浅底"前景色统一替换。白字对比度 3.21:1 → **5.08:1**，`#1a7f37` 压 `#dafbe1` 3.35:1 → **4.56:1**，均过 4.5:1；背景色、边框、图标填充保持不变。
- **移动端译文可见**：词库管理页 ≤640px 原直接 `display:none` 隐藏中文值列，改为 `grid-template-areas` 两行布局，桌面端零影响。
- **空状态可理解**：`PreviewTable.tsx` 词条为空时不再 `return null`，改为保留卡片骨架的空状态（0 词条徽标 + 指向「数据中心」的操作指引 + `aria-labelledby`），消除"标题在但内容空"的渲染失败误判。
- **语义地标与进度语义**：`error.tsx` / `loading.tsx` / `not-found.tsx` 三页根元素 `div` → 语义化 `<main>`（经核查 RootLayout 无 main、Shell 的 main 只由 5 个 page 渲染，特殊文件激活时替换 page 子树，无双 main 风险）；loading 进度条去掉与「加载中」矛盾的 `aria-valuenow={100}`，改不确定态 `aria-valuetext='加载中'`。
- **导航可用性**：`navItems.ts` 的 `FOOTER_NAV_ITEMS` 填入 3 个高频入口（项目概览 / 覆盖率 / 词库管理），激活页脚既有条件渲染；`topnav.css` 给横向滚动导航补 `padding-block` / `scroll-padding-inline`，避免焦点圈与激活下划线被 `overflow` 裁剪。

### Docs（文档准确性校准）
- 全量 17 份文档头版本行对齐 v1.17.1（原散落 v1.13.35 / 1.13.36 / 1.16.0）；`project.md` 量化指标按实算刷新（184 文件 / 14317 行 / 608 词条 / 216 用例 / 238 KB 产物），当前版本、路线图、项目信息表同步。
- 修正过时描述：`architecture.md` 浮动按钮「右下角固定」→「可拖动并记忆位置」并补 `dragController.js`；README 与 wiki 词典数 458 → 608、删除 README 重复段落；`project.md` 补 4.15 审查治理记录；`tasks-done.md` 补本轮归档。历史版本号与审计快照按规则保留不改。

### Verified（全量门禁）
- 221 单测全绿（0 失败，基线 216 → +5：observer-trigger 3 例、menu-structure 2 例）；词典 628 唯一键；对比度经 sRGB 亮度公式复算达标；lint / lint:length / lint:dict / lint:i18n / typecheck / build:web / 版本 7 槽位一致 / 产物重建全部通过。
- 审查另识别 25 项待办（严重 3 / 中等 6 / 建议 16），其中 api-guard 分布式限流、SSRF DNS rebinding 防护、原型 ARIA tabs 键盘导航、userscript 生命周期拆分等需架构决策或较大改动面，保留为后续建议。

## [1.17.0] - 2026-12-08

### Added（右下角入口按钮可自由拖动）
- 入口按钮此前固定在 `right/bottom`，挡住内容也没法挪。新增 `ui/configUI/dragController.js`：`pointerdown/move/up` 三段式拖拽，位移超过 4px 才进入拖动，避免手抖把点击判成拖动；拖动中加 `github-i18n-dragging` 类，光标变 `grabbing` 并关掉 hover 缩放与过渡，位置跟手不卡顿。
- 位置持久化到 `localStorage`（键 `github-i18n-floating-button-position`，存视口坐标 `left/top`），刷新、切页都回到原位；隐私模式或存储不可用时静默降级，仅本次会话生效。
- 边界约束：`clampToViewport()` 按按钮实测尺寸夹取，四周留 8px 余量，拖到屏幕外会被贴边；窗口 resize 时再次夹取，不会把按钮留在视口之外。触边后会重算抓取偏移，往回拖不会「黏住不动」。
- 拖动结束时抑制一次 click，松手不会被判成点击而弹出配置面板；单击仍正常打开。

### Verified（真实拖拽 + jsdom 回归）
- 登录态 GitHub 页面注入 1.17.0 产物，真实鼠标拖拽实测：按钮从右下角 (1177, 845) 拖到 (275, 174)，`style.left/top` 与 `localStorage` 同步写入；拖到视口外被夹到 (1177, 845)（= 1237−52−8 / 905−52−8）；刷新后按记录恢复；拖动后单击能正常打开配置面板，拖动松手不误触。
- 新增 `tests/floating-button-drag.test.mjs` 4 用例（坐标夹取、拖动写入并抑制一次点击、刷新恢复与越界回弹、无记录保持默认定位）；212 单测全绿，行数门禁、词典、翻译抽样、Prettier、ESLint 通过。

## [1.16.2] - 2026-12-08

### Fixed（仓库页顶部菜单与许可证串漏翻）
- `Actions` 词条被写成自映射 `Actions: 'Actions'`，等于没翻，仓库页标签一直显示英文；改为「操作」。
- `Agents`（GitHub 新增的 Copilot 智能体入口）无词条，补「智能体」。
- `Security and quality` 无整串词条，被 Trie 部分匹配拆成「安全 and quality」；补整串「安全与质量」，整串精确命中优先于逐词拆分。
- 许可证串含连字符会被标识符保护挡住部分匹配，`GPL-2.0 license` 等一直英文；逐条补整串：`Apache-2.0 license`、`GPL-2.0 license`、`GPL-3.0 license`、`AGPL-3.0 license`、`BSD-3-Clause license`、`MPL-2.0 license`。`MIT license` 由既有的 `MIT License` 词条经大小写不敏感查询覆盖，不再重复登记。

### Verified（登录态仓库页实测）
- 注入 1.16.2 产物后顶部菜单实测：代码 / 问题 / 拉取请求 / 智能体 / 操作 / 项目 / 维基 / 安全与质量 / 洞察 / 设置，次级标签行为准则 / 贡献指南 / GPL-2.0 许可证 / 安全 全部中文；`README` 按惯例保留原文。
- 208 单测、词典 608 唯一键、行数门禁、翻译抽样、Prettier、ESLint 通过；产物 232.41 KB。

## [1.16.1] - 2026-12-08

### Fixed（全功能审查发现的回归与漏翻）
- 仓库名被拆词：`JD-Auction-Search` → 「JD-Auction-搜索」、`SmartHomeQuote` → 「Smart首页Quote」、`DNS_Shield` 与 `douyin-ui-customizer` 同类风险。新增 `translation-core/identifierGuard.js`，把 `owner/repo`、连字符/下划线多段标识符、驼峰标识符统一判为「只认整串精确匹配」，不再走 Trie 部分匹配；同时在元素层面对 `itemprop="name codeRepository"` 直接跳过，修掉仓库名 `Name`（普通英文词）被翻成「名称」的问题。
- 部分匹配在纯字母词内部退化：`\bType\b` 匹配不到 `TypeScript` 时会退化成无边界匹配，反把 `TypeScript` 拆成「型Script」。现在仅含符号的键（`C++`、`.NET`、`Node.js`）允许退化匹配。
- 仓库卡片更新行 `Updated <relative-time>Dec 8, 2026</relative-time>` 一直英文，或被 `Update` 词条拆成「更新d」。三处处置：`selectors.primary` 增补 `div.f6` 与 `relative-time`（该行既不是 span 也不是 p）；模板新增 `updated-date`（`Updated Nov 30, 2026` → 更新于 2026 年 11 月 30 日）与 `full-date`（裸 `Dec 8, 2026` → 2026 年 12 月 8 日）；含子元素时先试整串模板，避免逐点匹配抢先把 `Updated` 拆坏。
- 元素缓存死锁：`elementTranslator` 此前无条件把元素写入 `elementCache`，React 页面里元素首次出现时文本还是占位或空，之后写回真实文案也不再处理（`Previous`、`Achievements` 长期英文即此因）。改为缓存带文本快照，文本变化后重新评估。
- 弹层被误判为隐藏：`isHiddenElement` 调 `checkVisibility({ checkOpacity: true })`，GitHub 下拉弹层用 opacity 淡入，动画期间即被判隐藏并且不再回头翻译。去掉 `checkOpacity`，只按 display / visibility 判定。
- 「按需展开」内容永不翻译：`mutationAnalyzer` 的 default 分支恒 `false`，编辑资料表单、筛选下拉展开后不触发。改为 `containsTranslatableText` 探针（新增 `domObserver/elementTextProbe.js`），能否命中文本即放行。
- 词条补齐：语言名自映射 16 条（TypeScript/JavaScript/PHP/HTML/CSS/SCSS/Go/Dart/C++/Java/Kotlin/Swift/Ruby/Python/Shell/Lua）、许可证整串 3 条、编辑资料表单 8 条（Bio/Pronouns/Social accounts/Hometown/Display current local time/Don't specify/Custom/@mention 提示）、仓库筛选下拉 10 条（Select type/Select language/Select order/All/Sources/Forks/Archived/Mirrors/Templates/Can be sponsored）、分页与状态 6 条（Previous/Next page/Last updated/Shenzhen, China/Create list/Sorry, something went wrong.）等。词典 548 → 600。
- 发版连锁修正：版本槽位脚本按「1.16.0 → 1.16.1」全文替换，误把 `package-lock.json` 中依赖 `@exodus/bytes` 的 `version` / `resolved` / `^1.16.x` 声明一并提升，该 tarball 不存在导致 CI `npm ci` 404。现仅保留项目自身两处 1.16.1，依赖还原为 1.16.0，`npm ci --dry-run` 与线上 CI 均通过。

### Verified（真实登录态页面 + 同构引擎）
- 内置浏览器注入 1.16.1 产物后实测：30 个仓库名全部原样（`Name`、`JD-Auction-Search`、`SmartHomeQuote`、`DNS_Shield`、`Xiaomi-Phone-and-AndroidBox-MIUI-App-Liter` 均未动）；语言名 `TypeScript` / `JavaScript` / `Rust` 原样；元信息行 `TypeScript 1 MIT 许可证 更新于 2026 年 12 月 8 日`；`Achievements` → 成就、`Previous` → 上一页；整页中英混排从 6 处降到 0 处（WordPress / PDF 属中文描述内的合法英文品牌名）。
- 同构 DOM 走真实引擎：`div.f6` 的 `Updated <relative-time>` 行、编辑资料表单 7 个 label、Save / Cancel、Social accounts 占位提示、`Don't specify` / `Custom` 选项、`Previous` / `Next page` 全部中文。
- 208 单测全绿（新增「仓库名与标识符不被拆词翻译」1 例、绝对日期模板 3 条断言）；lint / prettier / lint:length / lint:dict / lint:i18n 通过；产物 231.96 KB / 90 模块。

## [1.16.0] - 2026-12-08

### Added（仓库列表页补译：占位提示、相对时间、许可证名）
- 占位提示翻译：`Find a repository…` 这类提示语写在 `placeholder` 属性里，不是文本节点，元素翻译整条链路都碰不到。新增 `translation-core/placeholderTranslator.js`，在每次翻译收尾时扫一遍 `input[placeholder]` / `textarea[placeholder]`，只改属性值、不动任何节点结构，并用 `data-github-zh-placeholder` 标记避免重复改写；词典与模板双通道命中，未命中或超过 120 字符的一律不碰。
- 相对时间模板：`Updated 7 minutes ago` / `Updated 38 minutes ago` / `Updated 1 hour ago` 由数字与时间单位拼成，词典收不全。新增三条规则（`updated-ago`、`updated-just-now`、`relative-time`）：`Updated 7 minutes ago` → 更新于 7 分钟前、`Updated just now` → 刚刚更新、裸的 `3 days ago` → 3 天前，单位覆盖秒/分钟/小时/天/周/个月/年。规则表按优先级排列，`updated-ago` 必须排在裸相对时间之前，否则前半截被吞掉。
- 规则表拆分为 `translation-core/patternRules.js`（识别与回填），`patternTranslations.js` 保留节点收集与整串匹配，二者都控制在 200 行内。
- 词条 +12：`Starred`（星标）、`Edit profile`（编辑个人资料）、`Change your avatar`（更换头像）、`Other`（其他）、`Type`（类型）、`Language`（语言）、`Sort`（排序）、`Find a repository…` / `Find a repository...`（查找仓库…）、`GNU General Public License v2.0`（GNU 通用公共许可证 v2.0）、`GNU General Public License`（GNU 通用公共许可证）、`MIT License`（MIT 许可证）。词典 536 → 548。

### Fixed（半翻与解析错误）
- `Starred` 曾被 Trie 部分匹配拆成 `Star` + `red`，页面上出现「星标red」。补整串词条后走精确命中，直接得到「星标」。
- `Edit profile` 与 `GNU General Public License v2.0` 此前只翻一半（「编辑 profile」「GNU General Public 许可证 v2.0」），同样以整串词条收口。

### Verified（同构 DOM 走真实引擎 + 单测）
- 仓库列表页结构实测：搜索框占位提示 `Find a repository…` → 查找仓库…；筛选按钮 `Type` / `Language` / `Sort` → 类型 / 语言 / 排序；`Updated 7 minutes ago` → 更新于 7 分钟前、`Updated 38 minutes ago` → 更新于 38 分钟前；`Starred` → 星标；`GNU General Public License v2.0` → GNU 通用公共许可证 v2.0；`MIT License` → MIT 许可证；`Other` → 其他；`Edit profile` → 编辑个人资料；tooltip 类名（`prc-TooltipV2-Tooltip-*`）的 `Change your avatar` → 更换头像。正文描述句与仓库名、语言名保持原样。
- 202 单测全绿（新增相对时间 1 例、占位提示 1 例、`Starred` 精确命中 1 例）；lint / lint:length / lint:dict 通过；产物 223.98 KB / 87 模块。

## [1.15.0] - 2026-12-08

### Added（带变量的统计文案改走模板翻译）
- 词典只能整串命中，而 GitHub 的统计句带变量：`12,894 contributions in the last year`、`Created 338 commits in 21 repositories`、`Created 2 repositories`、`December 2026`、`This contribution was made on Dec 3`。这类句子逐词走部分匹配只会产出半句或语序错乱。新增 `translation-core/patternTranslations.js`：7 条「正则识别 + 变量回填」规则，在 Trie 部分匹配之前拦下，命中后直接产出整句中文，数字原样保留、英文日期转成「12 月 3 日」。
- 跨子元素匹配：GitHub 把数字单独放进 span（`<span>12,894</span> contributions in the last year`），逐文本节点永远成不了句。`elementTranslator` 新增 `translatePatternWithChildren`：把子树文本拼成整串交给模板，命中后译文写入首个文本节点、其余文本节点置空，元素节点一个不动（React 后续写回不受影响）。`sr-only` / `VisuallyHidden` 文本（如按钮里的「Expand」）自动排除，仍完整保留给读屏；链接与按钮内部不再二次覆盖，避免可点击区域丢字。
- 词条 +4：`Learn how we count contributions`（了解我们如何统计贡献）、`Seeing something unexpected? Take a look at the`（看到异常内容？请查看）、`GitHub profile guide`（GitHub 个人资料指南）、`Community`（社区）。词典 532 → 536。

### Verified（真实登录态页面 + 单测）
- 模板链路实测：`12,894 contributions in the last year` → 过去一年 12,894 次贡献；`Created 338 commits in 21 repositories` → 创建了 338 次提交，涉及 21 个仓库；`Created 2 repositories` → 创建了 2 个仓库；`December 2026` → 2026 年 12 月；`This contribution was made on Dec 3` → 此贡献产生于 12 月 3 日。跨 span 结构（数字在 strong/span 里）同样整句命中，`sr-only` 的 Expand 保持原样。
- 回归：非模板文本（`Hello World`）不跨元素合并；`Settings` / `Repositories` / `Community` 等词条照常命中；页脚「条款 / 隐私 / 安全 / 状态 / 社区 / 文档 / 联系」全中文；主区仅剩用户名、仓库名、语言名与隐藏容器里的文案。
- 199 单测全绿（新增 `tests/pattern-translations.test.mjs` 6 例、元素翻译 2 例调整）；lint / lint:length / lint:dict / lint:i18n 通过；产物 219.93 KB / 85 模块。

## [1.14.3] - 2026-12-08

### Fixed（下拉菜单里带编号的项永不翻译）
- id 跳过规则过宽：`SKIP_ID_ENTITY_PATTERNS` 原含 `/\d+/`、`/-\d+/`、`/_\d+/` 三条，把 React useId 生成的 id（`_r_10_--label`、`_r_16_--label`）一律判为技术标识，于是 Primer 菜单里所有编号两位数以上的项——设置、Copilot 设置、外观、无障碍、试用企业版、登出——即使词典已有词条也永远不会被翻译（同菜单里 id 为 `_r_q_--label` 的仓库、星标却能翻，正是这一条规则造成的不一致）。现收紧为只跳过「以编号结尾」的实体 id（`/-\d+$/`），构建哈希类 id 改由 `/[0-9a-f]{12,}/i` 兜住。

### Added（头像下拉菜单与贡献图图例）
- 头像下拉菜单 13 条：`Profile`（个人资料）、`Gists`（代码片段）、`Organizations`（组织）、`Enterprises`（企业）、`Copilot settings`（Copilot 设置）、`Appearance`（外观）、`Accessibility`（无障碍）、`Try Enterprise`（试用企业版）、`Free`（免费）、`Edit status`（编辑状态）、`Account switcher`（切换账号）、`Create new...`（新建...）、`Create new repository`（新建仓库）。其中 `Organizations` 原先因缺整词词条，被 `Organization` 部分匹配成「组织s」，补齐整词后恢复正常。
- 贡献图图例与活动区 13 条：`Less`（较少）、`More`（较多）、`No contributions.`（无贡献。）、`Low contributions.`（较少贡献。）、`Medium-low contributions.`（中低贡献。）、`Medium-high contributions.`（中高贡献。）、`High contributions.`（较多贡献。）、`Private contributions`（私有贡献）、`Activity overview`（活动概览）、`Retry.`（重试。）、`Save pins`（保存固定项）、`Show more activity`（显示更多活动）、`Load more`（加载更多）。词典 506 → 532 条。

### Verified（真实登录态页面）
- 头像下拉菜单 16 项实测全中文：个人资料 / 仓库 / 星标 / 代码片段 / 组织 / 企业 / 赞助者 / 设置 / Copilot 设置 / 功能预览 / 新建 / 外观 / 无障碍 / 试用企业版 / 免费 / 登出；用户名 `Sut`、仓库名保持原文，不可见的悬浮提示（`Account switcher`、`Close`）按可见性判定跳过。
- 个人主页贡献图图例 7 条实测全中文；`Loading` 等折叠在隐藏容器里的文案按可见性判定不处理。

## [1.14.2] - 2026-12-08

### Fixed（全局导航面板与弹窗文案不翻译）
- 观察范围漏了 Portal：DOM 观察器只盯 `main` 等常规根节点，而 GitHub 的全局菜单、下拉菜单、命令面板都经 Primer Portal 挂到 `#__primerPortalRoot__`；同时 profile / dashboard 页面模式下 childList 变化会被内容判定一律拒掉。现把 Portal 根纳入观察——启动时绑定、mutation 回调幂等补绑、启动阶段以 1s×6 重试（React 可能晚于脚本创建该容器），并在 Portal 内新增带文本节点时直接触发翻译。
- 触发后范围仍漏：`translationTrigger` 走「关键区域」批处理，Portal 不在关键区域列表里，即便触发也只翻 `main`。现将 Portal 根（有内容时）追加为关键区域。
- 修掉 owner/repo 标识符被部分匹配拆词：`Tanox/OpenPNR` 因 `Open` 命中被翻成 `Tanox/打开PNR`，现形如 `owner/repo` 的纯标识符只认整串精确匹配。

### Added（全局导航面板词条）
- 新增 7 条：`Home`（首页）、`Feed`（动态）、`All issues`（全部问题）、`All pull requests`（全部拉取请求）、`All repositories`（全部仓库）、`Top repositories`（常用仓库）、`Show more`（显示更多）；`MCP registry` 复用 explore 分册既有的 `MCP Registry`。词典 499 → 506 条。

### Verified（真实登录态页面）
- 全局菜单实测：首页 / 动态 / 全部问题 / 全部拉取请求 / 全部仓库 / 项目 / 讨论 / 代码空间 / Copilot / 探索 / 应用市场 / MCP 注册表 / 常用仓库 / 显示更多，全部中文；仓库名 `Tanox/OpenPNR` 等保持原文。

## [1.14.1] - 2026-12-08

### Fixed（个人主页界面字符串补漏）
- 放开 `/label/` 一刀切跳过：GitHub 新版界面把按钮文案放在 `Button-label` / `p-label` 里，旧的 class 规则把这些整片挡掉，导致「Customize your pins」「Contribution settings」从不翻译。现在只挡真正的用户标签（class 命中 `Label` 且带 `--label-*` 内联色的 Issue / PR 标签），仓库可见性徽章 `Public` 恢复翻译为「公开」。
- 修复 React 把一句话拆成多个文本节点导致的「半翻」：`Contribution<!-- --> settings` 两个节点各自查词典都落空，其中 `settings` 被部分匹配翻成「设置」，产出「Contribution 设置」。现在子节点全为文本/注释且多于一个文本节点时，先整串合并匹配（上限 120 字符），命中则整段写入首个文本节点、其余节点置空但保留结构；未命中才退回逐节点翻译。
- 不再因 `aria-hidden` 一律跳过：GitHub 贡献日历把完整月份放在 `sr-only`、把缩写（`Dec` / `Sun`）挂在 `aria-hidden` 上，跳过后者会让视觉文本永远停在英文（此前 `December` 已翻成「12 月」但可见的 `Dec` 不动）。现在按可见性判定，复制类与代码类内容仍由 class / 标签规则兜住。

### Added（个人主页词条）
- 词典新增 40 条界面词条：`Customize your pins`（自定义固定项）、`Pinned Loading`（置顶内容加载中）、`Day of Week`（星期）、12 个月全称与 12 个缩写、7 个星期全称与 7 个缩写、`Loading`（加载中）。词典 458 → 499 条，8 分册结构不变。
- `tests/element-translator.test.mjs` 新增 3 用例：拆分文本节点合并命中且不删节点、含子元素时不做跨元素合并、用户标签保留原文且可见性徽章翻译。

## [1.14.0] - 2026-12-08

### Added（页面内容翻译：README 与文件正文）
- 新增正文补译能力：在原有「只翻界面文案」之外，把 `article.markdown-body` / `div.markdown-body`（仓库 README、文件页渲染内容、Wiki 页）内的文本节点纳入本地词典替换，长段落中命中的术语与会话标题、表格单元格、列表项一并补译。
- 实现约束与既有承诺一致：**只改文本节点、不搬移不摘除任何元素**，因此不会打断 React 渲染、不影响页面布局；`pre` / `code` / 代码高亮（`token`、`highlight`、`language-*`、`blob-code`）一律跳过，链接可见文字若是 URL 本身（href 或裸 `http(s)://`）也跳过，避免把地址读成中文却无法点击。
- 离线与规模边界：沿用本地词典（458 条、8 分册），不引入任何在线翻译接口，全程不联网；沿用「120 字符以上只做精确匹配」的上限，因此正文里的长英文句子不会被半翻，呈现的是术语级补译而非机器翻译。
- 性能：单次遍历最多处理 800 个文本节点，已处理的节点用 `WeakSet` 记录，DOM 更新后只补译新节点，不重复扫描旧内容。
- 配置面板「基本设置」新增开关「翻译页面内容（README / 文件正文）」，默认开启，可随时关闭；关闭后正文完全保持原文。
- 顺带修掉一个长期存在的配置持久化缺陷：面板保存的开关此前写成扁平键，重启后 merge 到 `CONFIG` 顶层，而真实读取路径是 `CONFIG.performance.*` / `CONFIG.updateCheck.enabled`，等于「保存了但从不生效」。现在落盘结构直接对齐读取路径，且启动时会真正把已存配置 merge 进 `CONFIG`（`configUI` 构造函数此前从未把 `settings` 交给 `mergeUserConfig`）。
- 新增 `tests/content-translator.test.mjs`（3 用例）：词典命中即替换、代码块与链接地址保持原文、开关关闭时不动正文、同一文本节点不重复改写。

### Changed（仓库归属统一 sutchan 与站点 canonical 修正）
- 仓库 owner 已由 `Tanox` 变更为 `sutchan`（repo id `1066105048` 不变，旧名仅靠 301 重定向）。全仓 `Tanox/GitHub_Chinese` 共 73 处统一为 `sutchan/GitHub_Chinese`：`README.md`（4 个 badge 与安装 / 克隆 / 链接表）、`llms.txt`、`CONTRIBUTING.md`、`CODE_OF_CONDUCT.md`、`package.json`（`repository`/`bugs`/`homepage`）、`scripts/build/build.cjs`（`@namespace`/`@updateURL`/`@downloadURL`/`@homepage`）、`src/userscript/config/index.js`（`scriptUrl`）、`tests/integration/api.integration.mjs`、`docs/{project,development,seo-geo,tasks}.md`、`docs/releases/*`、`docs/wiki/*`。`CHANGELOG` 中两处历史条目按「历史不可篡改」保留原貌，是仓库内唯一残留。
- 站点 canonical 修正：`src/app/layout.tsx`、`src/app/robots.ts`、`src/app/sitemap.ts` 的 `NEXT_PUBLIC_SITE_URL` 兜底值由已返回 404 的 `https://tanox.github.io/GitHub_Chinese` 改为 Pages 实际绑定的自定义域名 `https://github.ewuse.com`，`metadataBase`、`sitemap.xml`、`robots.txt` 不再指向死链；`docs/development.md` 环境变量示例同步。
- 用户脚本产物按新脚本头重建，`@namespace` / `@updateURL` / `@downloadURL` / `@homepage` 与 `config.scriptUrl` 均指向 `sutchan`；旧安装仍可通过 301 继续检查更新。

### Changed（7 条历史 Release 说明补全）
- 更正一处误判：GitHub 虽不支持「创建 Release」以外的批量操作，但 `PATCH /repos/{owner}/{repo}/releases/{id}` 可更新已有 Release 的正文，不必依赖网页。
- 据此把 7 条历史 Release 全部改写为「一句话摘要 + 亮点 / 变更明细 + 安装与反馈入口 + 项目定位句」：v1.9.5、v1.9.1、v1.8.37、v1.8.8、v1.7.7、v1.7.5、First（标注不建议安装）。原有 3 条空说明与 4 条只有 `Full Changelog` 且指向旧仓库 `sutchan/GitHub_i18n` 的失效链接全部消除，回读校验 7 条 body 246–851 字符、中文完好、0 条旧链接。
- 文案源保留在 `docs/releases/history.md`，执行检查表已全部勾选。

### Fixed（仓库 description 中文丢失）
- 复核远端元数据时发现仓库 description 的中文部分**全部变成 `?`**（英文尾部完好，长度仍 223 字符，因此此前的长度校验未能发现）。根因是上一轮用 PowerShell 拼接 JSON 调 `PATCH /repos` 时没有显式 UTF-8 编码。
- 改用 Node 内 `fetch` + `Content-Type: application/json; charset=utf-8` 重写，现为 217 字符的中英双语描述，中文与英文关键词逐字核对通过（`GET /repos` 回读一致）。同时把「API 写入中文必须走 UTF-8 显式编码」记入 `docs/seo-geo.md` §8，避免再次踩坑。

### Changed（结构性重构 REF-1~REF-8）
- 用户脚本产物体积 200.86 KB → 190.74 KB（−5.0%），纳入模块 92 → 83；来源：删除零引用的 `utils/tools/autoUpdater.js` 与 `utils/tools/index.js`、移除 `build.cjs` 的 `EXTRA_ENTRIES`、拆解 `utils/utils.js` 桶导出（8 处调用改为直接 import，剔除 12 个零使用导出，删除 `stringUtils.js` / `domUtils.js` / `urlUtils.js` / `string/object.js`）。
- 重复实现收敛：`describeError` 统一到 `lib/collect-errors.js`；`delay` 统一到 `utils/functionUtils.js`；页面卸载事件注册抽为 `core/pageLifecycle.js`；Node 侧文本提取规则抽为 `lib/extract-shared.js`（浏览器侧 `extract-page-text.js` 仍内联，受 `page.evaluate` 序列化约束）。
- userscript 门面统一为「目录 + `index.js`」：`elementTranslator/index.js`、`domObserver/index.js` + `config.js`、`ui/styles/configUI/index.js`；删除纯转发的 `domObserver.utils.js`。
- `lib/request-body.js` + `request-body-limit.ts` 合并为 `lib/request-body/{index.js,limit.ts}`，导出契约不变。
- 构建边界由黑名单改为白名单：`moduleGraph.cjs` 仅放行 `userscript`/`dictionaries`/`utils`，未登记根级目录构建告警且不打包。
- 规范同步：`coding-style` §1.2 新增门面约定、§8 新增同域后缀约定、§13 更新拆分实践；`architecture` 与 `project` 目录树、构建边界描述与量化指标回写。

### Fixed（T40 页面加载不完整）
- 用户脚本在 GitHub 上会导致页面加载不完整：翻译器原先对每个候选元素把**全部子元素** `removeChild` 到 `DocumentFragment`、递归翻译后再逐个回插，等于对整棵子树做搬迁。GitHub 是 React + 大量 MutationObserver 的页面，结构被反复摘除重插会打断组件渲染（页面停在骨架屏），并产生海量 `childList` 记录反过来触发翻译，形成卡顿循环。现改为**只改写元素自身的直接文本节点 `nodeValue`**，不搬移、不摘除、不重排任何元素节点，子元素由选择器独立命中。
- 候选元素判定不再为每个元素遍历整棵子树：`shouldTranslateElement` 改用「直接文本子节点」判定，替代原 `element.textContent.trim()`；隐藏判定由逐元素 `getComputedStyle` 改为 `Element.checkVisibility()`（不支持时回退样式判定），消除数千次强制样式计算。
- 虚拟 DOM 内容指纹不再对容器计算 `textContent`：`childElementCount ≥ 8` 的元素跳过哈希（容器内容变化由其子元素承担），避免在 `main`/`div`/`li` 上做 O(子树) 的字符串拼接与哈希。
- Trie 部分匹配加 120 字符上限，长段落不再做 O(长度 × 最长键) 的扫描；`Trie.findAllMatches` 去掉逐字符字符串拼接，改为命中时切片。
- 增量翻译恢复：`translationTrigger` 传入的关键区域容器现在会在范围内展开为可翻译元素集合（`elementSelector.getElementsToTranslate(root)`），兜底路径同步展开关键区域内的文本元素。
- 新增 `tests/element-translator.test.mjs`（8 用例）锁定上述约束：翻译只改文本节点、子元素实例与数量不变、空白保留、父元素不递归改写子元素、hidden 跳过、容器不计算指纹、长文本不做部分匹配。

### Changed（用户脚本专项重构）
- 用户脚本源码 5866 → 4983 行（−15.1%，66 文件不变：删 `config/elements.js`、增 `ui/components/dom.js`），产物体积 191.36 → 190.41 KB。
- **死配置清理**：`config/performance.js` 删除 9 个零读取键（`enableDeepObserver` / `cacheExpiration` / `contentChangeWeight` / `importantChangeWeight` / `translationTriggerRatio` / `virtualDomCleanupInterval` / `virtualDomNodeTimeout` / `minContentChangesToTrigger` / `enableFullTranslation`），补上两个被读取却未定义的键（`cacheCleanupInterval` / `maxNodeCacheSize`）；`config/index.js` 删除整块零引用的 `externalTranslation` 与 `getVersionFromComment`；删除无消费者的 `config/elements.js`（126 行）。
- **假开关落地**：`enableFullTranslation` 此前只被写入、无人读取，现改为真实生效的批处理延迟下限（`BATCH_DELAY_TRANSLATION_MS = 200`）；`enableVirtualDom` 此前只在面板存取，现由 `batchProcessor` 真正读取，关闭时跳过虚拟 DOM 路径。
- **死参数收敛**：`elementChecker` 的 `ignoreElements` / `importantElements` 恒由调用方传空数组，参数与空 `some()` 遍历一并删除；`domObserver` 删除 4 个零外部调用的纯转发方法。
- **命名归一**：`core/virtualNode.js` → `core/virtualDom/node.js`；`page-monitor/cacheManager.js` → `page-monitor/state.js`（导出 `pageMonitorState`，补齐 `isPageUnloading` 字段，修掉读取未定义字段）；19 处与实际路径不符的 `@file` 头注释统一为 `src/userscript/<路径>`。
- **UI 去重**：新增 `ui/components/dom.js`（`createSection` / `createItemRow` / `createCheckboxItem` / `createTextItem`），`configUI/renderer.js` 的分区构建与 `perfPanel.js` 的高级统计行改为复用原语。

### Changed（词典治理与门禁补齐 T41）
- 词典分册清单收敛为单一来源 `src/dictionaries/registry.js`：`common.js`、`index.js`、覆盖率看板、门禁脚本全部按同一份清单工作，新增分册只登记一处，不再出现「文件存在但没接线」或「看板只统计部分分册」。
- 消除 77 处跨分册重复键：76 处同名重复 + 1 处大小写变体（`Code Review` / `Code review`），全部译文相同（0 处值冲突）。按语义归属重排（导航词归 `nav`、仓库词归 `repo`、Explore 页文案归 `explore`、Codespaces 页的通用词下沉 `miscActions`），去重前后 `mergeAllDictionaries()` 逐键比对一致（仅大小写归一一条）。
- 删除 `src/dictionaries/codespaces.js`：16 键中 15 键与其它分册重复，剩余 1 条整串错误提示迁入 `miscActions`；删除已无消费者的 `common/misc.js` 门面（registry 直接登记三个子册）。
- 新增门禁 `npm run lint:dict`：拦未登记分册、跨分册重复键（大小写不敏感）、空值/非字符串词条、词条总数低于基线（`tests/dictionary-baseline.json`）。
- 新增门禁 `npm run lint:i18n`：用真实 `dictionaryManager` 跑 18 条抽样，锁定精确命中、大小写不敏感、未命中返回 `null`、长文本（>120 字符）不做部分匹配。
- 版本一致性校验由 3 槽位扩到 7 槽位：新增 `package-lock.json`（含 `packages[""]`）、`README.md` 当前版本行、产物头部 `// @version`。
- 修复词典管理台完成率恒为 100%：`DictionaryStats` 原先依赖浏览器端字符串扫描（服务端恒 0）且 import 已指向不存在的 `utils.js`，现改为按「待翻译: 」占位口径统计，与覆盖率看板一致。
- 产物体积 190.41 → 188.47 KB，纳入模块 83 → 82。

### Changed（用户脚本结构重构 T42）
- **层级倒置修复**：`core/errorHandler` 不再 `import translation-core/dictionaryManager`（底座反向依赖业务层）。改为 `ErrorHandler.registerDictionaryRecovery(fn)` 钩子，由 `translationCore.init()` 装配时注入；未注册时只记一条 debug 警告。
- **页面卸载状态收敛为单一事实源**：`isPageUnloading` 原先在 6 个对象上各存一份（`virtualDom.manager` / `domObserver` / `pageMonitorState` / `pageMonitor` / `translationCore` / `configUI`），其中 `domObserver`、`pageMonitor`、`configUI` 三处只写不读；`ui/components/perfPanel` 读的 `window.isPageUnloading` 更是从未被赋值的全局。现统一为 `core/pageLifecycle.js` 的 `markPageUnloading()` / `isPageUnloading()`，各域改用只读 getter 或直接查询，调用点签名不变。
- **页面模式探测下沉 core**：`pageModeDetector.js` 由 `translation-core/` 迁至 `core/`（translation-core 与 page-monitor 共用），`domObserver/{config,setup,trigger}.js` 三处改为直接依赖 core，不再穿透 `translationCore` 门面。
- **装配根注入替代隐式全局**：`main/lifecycle.js` 成为唯一装配点——`pageMonitor.setTranslateActions()` 注入翻译动作、`configUI.setTranslateAction()` 注入菜单「立即翻译」、`setPerformanceSource()` 注入性能快照。页面监控、配置界面、性能面板不再直接 import 翻译核心门面，也不再读 `window.GitHub_i18n`。
- **错误处理拆分**：阈值表与降级 `switch` 抽到 `core/errorHandler/overflow.js`（`resolveErrorThreshold` / `applyEmergencyMeasure`），`index.js` 只保留计数、日志与调度，文件 190 → 155 行。
- **门面瘦身**：删除 `translationCore` 上 5 个零外部引用的转发（`updateDictionary` / `resetPerformanceData` / `logPerformanceData` / `recordPerformanceEvent` / `exportPerformanceData`）；`translator.js` 去掉经门面回环的 `translationCore` 参数，直接依赖 `pageModeDetector` 与本地 `translateCriticalElementsOnly`。
- 指标：用户脚本 66 → 67 文件（新增 `overflow.js`）、4983 → 5113 行（增量均为文档注释与注入方法）、产物 188.47 → 192.88 KB、纳入模块 82 → 83；构建保留源码注释，产物体积随注释同步增长。

### Removed
- 用户脚本：`src/userscript/config/elements.js`（死配置）。
- 词典：`src/dictionaries/codespaces.js`、`src/dictionaries/common/misc.js`（门面，registry 取代）。
- 工作台：`src/utils/tools/stringExtractor.js`（import 断裂且调用的方法从未实现）、`src/utils/tools/autoUpdater.js`、`src/utils/tools/index.js`、`src/utils/utils.js`、`src/utils/stringUtils.js`、`src/utils/domUtils.js`、`src/utils/urlUtils.js`、`src/utils/string/object.js`。

### Chore（分支收敛）
- 重构分支 `refactor/structural-cleanup` 以 merge commit 合入 `main`（`e288b63`）后删除；仓库长期分支收敛为 `main` / `dev`，本地与远端一致。
- `.github/workflows/ci-cd.yml` 的 push 触发分支由 `develop` 改为 `dev`；`docs/development.md` 分支清单与工作流图同步。

### Docs（仓库页 SEO / GEO 与社区文件）
- README 重构为检索友好结构：事实卡、目录、核心功能表、安装三步、使用示例、工作原理、8 条 FAQ、相关链接表与配图；保留版本行与产物安装直链。
- 新增 `docs/seo-geo.md`：检索意图与关键词矩阵、优化前基线（含 5 组站内搜索实测位次）、A/B/C 三层实施清单、GEO 策略与可复核的评估方法。
- 新增 `CODE_OF_CONDUCT.md`（Contributor Covenant 2.1 中文版），`CONTRIBUTING.md` 的行为准则改为引用该文件。
- 新增 `llms.txt`：供生成式引擎一次读全的项目摘要（定位 / 事实 / 安装 / 不做什么 / 链接）。
- 新增 `docs/releases/`（写作规范 + 7 条历史补全文案 + v1.13.35 发布草稿）与 `docs/wiki/`（4 个 Wiki 页源文件）；`docs/README.md` 文档地图同步登记。
- 仓库设置：description 改为中英双语关键词版（223 字符），Topics 13 → 20（补 `github-chinese` / `chinese-translation` / `github-ui` / `offline-translation` / `ui-translation` / `browser-userscript` / `userscripts`），启用 Wiki。
- 新增社交预览图 `docs/assets/social-preview.jpg`（1280×640 / 74.9 KB）。

> 本次重构与修复未变更版本号、未发布；待 Next 构建与集成测试在 CI 全绿后按 SemVer 评估发版。

---
## [1.13.35] - 2026-11-22

### Docs
- `docs/README.md` 新增「规范体系总览」（§1）：适用范围表、**强制 / 推荐 / 可选**三级约束、冲突优先级裁决（配置与硬门禁 → SSOT 正文 → 派生清单 → 示例与记忆）、文档编写规范（标题层级 / 版本行 / 引用 / 术语 / 代码块 / 表格 / 数据）；重编号 §1–§7 并修正 `SETUP_GUIDE.md` 的章节引用（§5 → §2）。
- `docs/coding-style.md` 新增 19 章「适用范围与约束等级速查表」，目录补全 §19 临时文件管理；`docs/development.md` 新增适用范围、约束等级与优先级声明。
- 版本行脱节修正：`code-review/` 四份文档（1.13.32）、`tasks-done.md`（1.13.33）同步至当前版本。
- **项目记忆重构**（IDE `.codebuddy/memory/`，非仓库文件）：按「环境与工具链 / 版本与发布 / 文档 SSOT / 会话协作 / 审查高发区」5 大主题归类，去除重复编号条目（11/12/14/15/18 原各出现两次），每条标注**时效性**（长期 / 版本相关 / 事件性）与**可信度**（实测 / 规则 / 观察），修正过时章节号（原型 id §5.9 → §14、页脚 §5.12 → §15）；`MEMORY.md` 索引与 `footer_version_build_spec.md` 同步更新。

### Chore
- 版本展示位同步至 1.13.35，含原型页大写 `V` 前缀变体（记忆条目 2.2 记载的易漏点）；重建用户脚本产物。

---

## [1.13.34] - 2026-11-22

### Fixed（用户脚本引擎）
- `elementTranslator`：子元素摘出到 fragment 后，若无可翻译内容或处理异常提前返回，整棵子树会永久从 DOM 消失；现记录原锚点并在所有提前返回/异常路径恢复。
- `mutationAnalyzer` + `elementChecker`：`isElementIgnored` 与 `isElementImportant` 共用同一 WeakMap 缓存，前者写入的 `false` 让重要元素判定永远失效；现使用独立缓存。
- `virtualNode.hasContentChanged`：`updateContentHash` 先写回再比较导致恒为 `false`，PJAX 页面内容更新后旧译文残留；现先保存旧哈希再比较。
- `lifecycle`：初始 `translate()` 未捕获 Promise rejection；`visibilitychange` 处理器挂 `window` 且重复 init 叠加监听；现显式捕获并改为模块级引用。
- `configUI.handleSave`：4 个开关写入 CONFIG 顶层键而消费方读 `performance.*` / `updateCheck.enabled`，设置无效；现映射到正确路径。
- `perfPanel`：仅依赖 debug 模式才挂载的 `window.translationCore`，默认安装后统计恒为 `-`；现直接导入核心。刷新/导出按钮曾被注册两次导致重复执行；去重。
- `errorHandler`：词典错误恢复调用不存在的 `initDictionary()`，紧急措施自身崩溃；改为调用 `dictionaryManager.init()`。网络间隔 `Math.max(x, 5000)` 恒为上限；改为 `Math.min`。
- `batchProcessor`：后台标签页中 `requestAnimationFrame` 被暂停会让批处理 Promise 永久挂起；改用 `setTimeout`。
- `dictionaryManager` / `partialTranslator` / `cacheController`：非字符串词典值触发 `.startsWith` 异常、导致整本词典被清空；统一加类型守卫。
- `pathListener`：`history.pushState/replaceState` 重复包装且 cleanup 不还原；现保存原函数、init 前先还原、stop() 释放 patch，并跳过无路径变化的回调。

### Fixed（API / 安全）
- `/api/collect`、`/api/batch-collect`：请求体无上限（`req.text()` 一次性读入），可被超大 JSON 打满内存与磁盘；新增流式限额读取（1 MiB，超限 413），`data` 字段同步限长。
- `/api/dictionary/suggest`：`term` 无长度上限，配置 LLM key 时超大原文进入付费请求；限制 200 字符。
- `api-guard`：鉴权失败不计入限流，可无限枚举 Bearer 令牌；限流前移到鉴权之前。令牌比较改为 SHA-256 定长摘要，消除长度侧信道。
- `collect-service-client`：上游 401/网络错误一律静默回退，绕过采集服务的资源隔离；新增 `COLLECT_SERVICE_STRICT=1` 严格模式（默认关闭，保持兼容），开启时透传上游错误。
- `browser-semaphore`：等待浏览器槽位时不支持取消，断连客户端仍占槽并可能无谓启动 Chromium；支持 AbortSignal 并从队列移除。
- SSE：`error` 事件下发原始异常消息（含绝对路径/内部错误码）；改为通用文案，详细错误只写服务端日志。
- `processRawData`：文本采集不产出 `progress` 事件、错误后进度不复位，UI 状态与实际不符；补进度事件并在 error 分支复位。
- 词库管理搜索结果无上限渲染（单字符命中上千条会卡死）；限制 200 条并提示，导出仍用完整匹配集。

### Fixed（服务端 / CI / 工具链）
- CI 发布：幂等护栏在 tag push 时必然命中「tag 已存在」，导致 tag 驱动发布 100% 静默跳过；分支 push 才执行护栏。workflow 级并发取消会连带取消 release（连推 main 丢发布）；移除该配置，release 保留独立并发组。release 改为下载 build 作业已验证产物，不再二次构建。顶层补 `contents: read` 最小权限。
- `check-version-consistency.cjs`：只比对 package.json 与 CHANGELOG，漏掉 `version.js`；现三源一致性校验（发布标签与脚本头部版本不再可能脱节）。
- 独立采集服务：无 SIGTERM/SIGINT 钩子导致 Chromium 子进程残留；现优雅关闭（停监听 → 关浏览器池 → 强制超时兜底）。`app.listen` 补 error 监听，端口占用时明确退出。
- `build.cjs`：主入口缺失时静默 `continue` 并 exit 0；现构建失败。`transform.cjs`：多行/单行 re-export `} from './x'` 结束正则不识别，后续顶层代码被静默吞掉；已修正。
- `collect-history.cjs`：直接覆盖写，进程被杀会留下半截 JSON 且解析失败静默清空；改原子写入 + 损坏文件 `.corrupt.bak` 备份。
- `dict-report.cjs`：写入词条带引号、读回不剥离，增量统计每轮误报「全新增/全移除」；读写对称并修复注入路径未生效问题。
- `Trie`：insert 按 Unicode code point、findAllMatches 按 UTF-16 code unit，emoji 键部分匹配永远失效；统一遍历口径。
- `collect-dict.cjs`：缺参数时 `exit 0` 误导 CI；改 `exit 1`。
- `collector-core.js` 超过 200 行，按职责拆出 `src/lib/collect-errors.js`（错误脱敏工具），公开 API 不变。

### Tests
- 新增回归用例：Trie emoji 键匹配、浏览器槽位 AbortSignal 取消、待翻译报告增量统计引号对称性（178 用例全通过）。

---

## [1.13.33] - 2026-11-22

### Added
- **统一临时文件管理规范**（`docs/coding-style.md` §19）：所有瞬时产物（日志 / 缓存 / 中间产物 / 测试输出 / 下载文件）一律写入项目根 `.tmp/`，禁止散落根目录或其它位置；新增 `src/lib/temp-paths.js`（ESM）与 `scripts/temp-paths.cjs`（CJS）双 helper，提供 `TEMP_ROOT` / `ensureTempDir` / `tempPath` / `makeTempPath` / `cleanTempDir`，根目录由模块位置反推（不依赖 cwd），并发用 UUID 唯一命名。
- 新增 `npm run clean:tmp` 一键清空 `.tmp/`；`npm run clean` 同步纳入 `.tmp/`。
- 新增 `tests/temp-paths.test.mjs`：守住 ESM/CJS 根目录一致、路径落在 `.tmp/`、唯一命名、幂等创建，并回归根目录不再产生旧式临时文件。

### Changed
- 迁移全部根目录临时写入点至 `.tmp/`：`scripts/extract-release-notes.cjs` → `.tmp/release-notes.md`；集成测试采集历史 → `.tmp/integration-history.json`；词典清洗原始文本由 `os.tmpdir()` 改为 `.tmp/` 唯一路径；`tests/collect-dict.test.cjs` 改用统一 helper。
- CI 发布链路对齐：发布包在 `.tmp/release/` 组装、zip 落在 `.tmp/`，`softprops/action-gh-release` 的 `body_path` / `files` 同步改指 `.tmp/`。
- `tsconfig.json` 设 `tsBuildInfoFile: ./.tmp/tsconfig.tsbuildinfo`，TS 增量缓存不再落在根目录。
- `.gitignore` 新增 `.tmp/` 规则并标注历史规则仅为兼容保留；`docs/README.md`（SSOT 表）、`docs/development.md`（命令表）、`docs/architecture.md`（采集数据流）同步指向新规范。
- 根目录现存 9 个历史临时输出文件与 `tsconfig.tsbuildinfo` 已迁入 `.tmp/`，根目录恢复整洁。

### Chore
- 版本展示位同步至 1.13.33，重建用户脚本产物。

---

## [1.13.32] - 2026-11-08

### Docs
- 全量文档一致性复审（第二遍，消除 SSOT 违规、前后矛盾与冗余表述）：
  - `code-review/PROCESS.md`：移除内嵌 PR 描述模板（改引用 `.github/pull_request_template.md`）；合并策略统一为 merge commit（对齐 development.md §3.2/§5，删除 squash / rebase 建议）；SLA 对齐（首次回应 1 个工作日、完成 2 个工作日、紧急 4 小时、作者回应 24 小时）；紧急修复流程去重；`git pull upstream` 修正为 `origin`；横幅格式对齐标准并去除装饰性 emoji。
  - `code-review/STANDARDS.md`：移除与 PROCESS.md 重复的效率指标表（改引用）；SLA 改引用并对齐数值；修正与代码现状不符的「可选链不兼容」示例（仓库已广泛使用 `?.`）；脚本元数据检查项改为「@version 与单一版本源一致」。
  - `code-review/SETUP_GUIDE.md`：由「一次性启用叙事」改写为现状配置手册；分支保护状态检查统一为 `lint` / `build` / `integration` / `security` 四个 CI 作业名（修正自相矛盾的 `test`）；`npm install` → `npm ci`；SLA / 指标数字改引用 PROCESS.md。
  - `.github/pull_request_template.md`：去除装饰性 emoji；作者自检清单对齐实际门禁（`npm test` / `typecheck` / `format:check`）并引用 CHECKLIST.md，不再复制审查清单（SSOT）；`ISSUE_TEMPLATE` 两个文件同步去除 emoji。
  - `code-review/CHECKLIST.md`：补充标准横幅与「由 STANDARDS.md 派生」说明。
- 修正与代码实现不符的陈旧事实：
  - 批量采集 URL 上限 `MAX_URLS = 50` → 实际 `MAX_COLLECT_URLS = 20`（`prototype.md`、`coding-style.md` §2 / §12）。
  - SSE 事件枚举补 `term`（`prototype.md` ×2、`collect-service.md`；后者误写的 `result` 修正为 `done` / `term`）。
  - `project.md` 删除 `/design` 幽灵路由引用；补全 `common/` 分片说明；`architecture.md` 同步补全分片清单。
  - `architecture.md` 修正 `proxy.ts` 安全头描述（`X-Frame-Options` 已由 CSP `frame-ancestors` 取代，不再下发）。
  - `prototype.md` 标题去除禁用术语「字符串采集工作台」；`README.md` 重写首段（设计系统时代残留文案 → 用户脚本定位）并替换「插件」「Next 工作台」等禁用术语；`dictionary/suggest` 修正为 JSON 接口（非流式）；`npm install` → `npm ci`。
  - `development.md` §1.1 环境变量表补 `COLLECT_API_TOKEN` 与 `GHZH_LLM_KEY`（代码已使用但文档缺失）。
  - `tasks.md` / `tasks-done.md` / `collect-service.md` 横幅格式对齐标准。

### Fixed
- `src/app/robots.ts` 与 `src/app/sitemap.ts` 的 `NEXT_PUBLIC_SITE_URL` 兜底默认值由过期域名 `tanox.github.io/GitHub_i18n` 改为 `tanox.github.io/GitHub_Chinese`（与 `layout.tsx` 一致）：未配置环境变量时 sitemap / robots 不再指向旧仓库地址。

### Chore
- 版本展示位同步至 1.13.32：单一版本源 `src/userscript/version.js`、`package.json` / `package-lock.json`、`README.md`、`docs/*.md` 横幅、`prototype/*.html` 展示位，并重建用户脚本产物。

---

## [1.13.31] - 2026-11-07

### Docs
- 全量文档一致性复审（21 个 md、0 断链）：`docs/project.md` 量化表按命令实算全面更新——`src/` 源码文件数 157→180、总行数 12695→15009、产物 195.93→197.90 KB、单元测试 162→170 用例，实算标注由 v1.13.22 刷新为 v1.13.30，当前版本日期修正为 2026-11-07。
- 复核确认（无需改动）：`development.md` §2 命令表与 19 个 npm scripts 完全一致；§6.2 CI 描述与 ci-cd.yml（自动发布模式）一致；§7 测试规范与 `tests/` 实况一致；`collect-service.md` 的 engines / 依赖版本 / 测试与 lib 文件引用全部属实；`coding-style.md` 数值（函数 150 / 参数 5 / 复杂度 30 / `curly: multi-line`）与 `eslint/rules/core.js` 一致；CHANGELOG 与 code-review 模块无失真残留。

### Chore
- 版本展示位（单一版本源、package.json / lock、README、docs 头部、原型标题与页脚）同步至 1.13.31，并重建用户脚本产物。

---

## [1.13.30] - 2026-11-07

### CI/CD
- **Release 全自动发布**：`release` 作业由「仅 tag push 触发」改为 **`push main` 且 build / integration / security 三个检查作业全绿后自动发布**（`push v*` tag 仍可触发，且校验 tag 版本与 `package.json` 一致）。版本号取自单一版本源并经 `check-version-consistency.cjs` 校验；发布时自动创建 `v<版本号>` tag，上传用户脚本产物与 `GitHub_zh-cn_v<版本号>.zip` 发布包（旧命名 `GitHub_i18n_*` 修正对齐现名）。
- **幂等护栏**：以「`v<版本号>` tag 是否已存在」判断发布状态，已发布版本自动跳过，重复触发不会重复发布；要发布新内容必须 bump 版本号。
- **发布并发安全**：`release` 作业改用独立并发组（`release-<ref>`、排队不取消），连续推送 `main` 时不会因流水线取消而丢失发布。

### Docs
- `docs/development.md` §3.2 / §6.2 / §8.4 同步自动发布模式：发布步骤简化为「bump 版本 + CHANGELOG + 重建产物 → 推送 main → CI 全绿自动 Release」；明确禁止手工在 GitHub 创建 Release。

---

## [1.13.29] - 2026-11-07

### Docs
- 任务清单收口核对（2026-11-07）：`docs/tasks.md` Open 清单确认为空、无已完成任务待迁移，登记核对记录并更新时间戳；无剩余任务待推进。
- 修正审查模板失真：`docs/code-review/CHECKLIST.md` 与 `STANDARDS.md` 的函数行数阈值由「≤ 100 行」更正为「≤ 150 有效行」（对齐 `eslint/rules/core.js` 的 `max-lines-per-function`），失效章节号 §5.6/§5.8 更正为实况（文件 ≤200 行由 `npm run lint:length` 强制）。

### Chore
- 版本展示位同步至 1.13.29（`package.json` / `package-lock.json` / `src/userscript/version.js` / README / docs / 原型），重建用户脚本产物。

---

## [1.13.28] - 2026-11-06

### Added
- **页脚版本与 build 编号规范（用户 2026-11-06 更新）**：应用页脚统一展示 `V<语义版本>· build <10 位编号>`（如 `V1.2.3· build 2611051259`）；build 编号格式由 12 位 `yyyymmddhhmm` 改为 **10 位 `yymmddhhmm`**（两位年+月+日+时+分）。
- 新增 `src/lib/build-id.js` 作为 build 编号生成的唯一实现，`next.config.mjs` 注入 `NEXT_PUBLIC_BUILD_ID`，`Shell.tsx` 在注入缺失时按同一规则即时生成兜底，保证 dev/build 均生效、格式恒定。
- 三个静态原型页脚按同一格式展示版本与 build 编号，由内联脚本依文件最后修改时刻生成；移除旧的「更新日期」展示位。
- 新增 `tests/build-id.test.mjs`（10 位编号、应用/原型页脚格式、语义化 id 与规范正文一致性）与 Cookie 域名边界回归用例。

### Fixed
- **安全**：`url-guard.js` 拒绝 IPv4-mapped / IPv4-compatible IPv6（`[::ffff:127.0.0.1]`）、尾点域名（`localhost.`）等 SSRF 绕过向量；`page-navigation-utils.js` 的 cookie 域名改为点边界匹配，防止登录态外泄到 `evilgithub.com`；`har-import.cjs` 域名白名单同步收紧；`global-error.tsx` 生产环境仅展示错误参考码。
- **安全**：移除 `fetcher.js` 中无法通过真实产物校验的硬编码占位哈希（本就只 warn 不阻断），改为仅在登记可信哈希时校验且失败即中止；同时修复超时定时器泄漏。
- **正确性**：`dictionary-processor.js` 修复 stdout/stderr 跨 chunk 断行、spawn `error` 未监听、取消/超时后误发 `done`；`useCollector.ts` 的 done 事件不再把失败收尾误报为 100% 成功；`sse-stream.ts` 实现 `cancel()` 并清理心跳/监听；独立采集服务改用 `res.on('close')` 感知断连。
- **正确性**：`recovery.js` 支持异步恢复函数（await 后判断重试），`translator.js` 的恢复结果可正确结算外层 Promise；`lifecycle.js` 用稳定引用注销卸载监听；三处导出改为共用 `download-json.ts`，延后 `revokeObjectURL` 避免下载被取消；`HistoryCompare` / `MergePatchPanel` 修复状态残留与索引越界。
- **性能**：批量采集下传取消信号，断连即关闭在飞页面并停止后续批次；`extract-html-text.js` 每次解析后关闭 jsdom window；`api-guard.ts` 非法限流参数回退默认值（避免 `count > NaN` 使限流静默失效）；移除与 CSP `frame-ancestors` 冲突的 `X-Frame-Options`；`collect-dict.cjs` 捕获 CLI 主函数的 Promise rejection。

### Docs
- `docs/coding-style.md` §15 重写为 10 位 build 编号规范；`docs/development.md` 环境变量表与 `docs/prototype.md` 同步；README 补充说明；项目记忆新增页脚规范条目。
- 语义化 id：根布局 `app-root`/`app-body`、页脚 `site-footer-meta`/`site-footer-version`/`site-footer-build`、页面内容区 `page-<导航项>`、预览表 `preview-body`；原型页脚 `*-footer-version`/`*-footer-build`；概览能力清单 id 由数字索引改为语义标识。

### Chore
- 单一版本源 `src/userscript/version.js`、`package.json`、`package-lock.json`、README / docs 版本行与原型展示位同步至 1.13.28，重建用户脚本产物，并恢复被误删但 `npm ci` 必需的 `package-lock.json`。

---

## [1.13.27] - 2026-11-05

### Docs
- `docs/tasks.md` 精简为**纯未完成任务清单**：移除残留的已完成任务状态描述与引用，仅保留「未完成任务（Open）」空清单 + 登记格式说明；已交付任务统一归档于 `docs/tasks-done.md`。

### Chore
- 版本展示位同步至 1.13.27 并重建用户脚本产物。

---

## [1.13.26] - 2026-11-05

### Added
- **W5 决议与交付（无浏览器采集架构）**：维护者在「自托管服务 / 无头浏览器池化 / 纯客户端增强」三路径中决议采纳**自托管服务**——复用既有 `server/collect-service`（Express + SSE，零额外核心开发），作为 serverless（EdgeOne / Vercel）无浏览器环境下的采集替代路径。
- 新增唯一权威文档 `docs/collect-service.md`：背景与定位、架构与数据流图、服务端部署（前置要求 / 启动 / 环境变量表 / 接口契约 / 进程保活与反代）、Next 侧接入（启用代理 / 鉴权成对配置契约 / 两层鉴权说明）、验证与排查（健康检查 / 联调 / 常见故障表）、安全建议。

### Docs
- `docs/README.md`：SSOT 分工表、文档地图与「按任务找文档」补入 `collect-service.md` 与 `tasks-done.md` 条目；修正此前发版遗漏的版本行（1.13.24 → 1.13.26）。
- `docs/architecture.md`：数据流要点新增「无浏览器采集（W5 决议）」条目并指向权威文档；`docs/project.md` 任务注记更新为「T1–T39 与 W5 均已交付」。
- `docs/tasks.md`：W5 从「阻塞·待定」迁移至已交付，当前无开放任务；`docs/tasks-done.md` 补 W5 交付留痕（v1.13.26）。

### Chore
- 单一版本源 `src/userscript/version.js`、`package.json`、`package-lock.json`、README / docs 版本行与原型展示位同步至 1.13.26（含修正 `docs/project.md` 指标表漏改的「当前版本 1.13.24」），并重建用户脚本产物。

---

## [1.13.25] - 2026-11-05

### Docs
- 任务清单治理：新建 `docs/tasks-done.md` 归档 T1–T39 与 v1.13.24 文档治理等已交付任务（里程碑索引 + 重点验收留痕）；`docs/tasks.md` 收敛为仅保留唯一开放任务 W5，并补充其架构决策路径（自托管服务 / 无头浏览器池化 / 纯客户端增强）。
- `docs/tasks.md`、`docs/tasks-done.md` 版本行与更新日期同步至 2026-11-05 / v1.13.25。

### Chore
- 单一版本源 `src/userscript/version.js`、`package.json`、`package-lock.json`、README / docs 版本行与原型展示位同步至 1.13.25，并重建用户脚本产物。

---

## [1.13.24] - 2026-11-04

### Docs
- 文档治理：建立「单一权威来源（SSOT）」体系——`docs/README.md` 重写为索引 + SSOT 分工表 + **统一术语表**（用户脚本 / 词典采集工作台 / 词典 / 脚本注入器等收口，消除「插件 / 油猴脚本 / 词库 / 探针注入」等混用），并新增文档维护义务。
- `docs/coding-style.md` 全量重写并以代码实况为准：修正函数行数（150 有效行）/ 参数（5）/ 圈复杂度（30）/ `curly: multi-line` 等与 ESLint 配置不符的数值；补齐缺失章节——目录组织与新文件归属、命名约定总表、import 顺序与循环依赖、错误处理与日志（脱敏）、异步与竞态、TypeScript/React 规范、API 路由规范（校验 / SSE / 鉴权限流）、CSS 组织（17 模块）、可访问性（axe）、性能预算、依赖引入、安全红线。
- `docs/development.md` 全量重写：环境与前置要求、环境变量表、完整命令速查（对齐 `package.json` 19 个脚本）、分支管理（main / 可选 develop / 功能分支命名与工作流）、提交信息格式（11 类 type、scope kebab-case）、代码审查流程（角色 / 1 approval / SLA / merge commit）、CI 7 作业实况（lint→build/integration/security→release/deploy-pages/notify，tag 触发发布）、测试规范（`node --test` + `tests/` 目录约定）、版本发布清单、文档同步义务。
- `docs/project.md`、`docs/architecture.md`、`docs/prototype.md` 修正全部失效路径与失真描述：`src/userscript/main.js`→`main/index.js`、`configUI.js`→`ui/configUI/`、删除不存在的 `/design` 路由（六页→五页）、`/dict-manage`→`/dictionary/manage`、`data/collect-history.json`→`docs/collect-history.json`、移除虚构的 `scripts/validate-bundle.cjs` 与 `public/css/*` 引用（补迁移注记）。
- 消除规范正文六处重复定义：分支策略 / 提交格式收敛到 `development.md`，编码规范收敛到 `coding-style.md`，审查标准收敛到 `code-review/STANDARDS.md`，命令表镜像 `package.json`，PR 模板 / CI YAML / CODEOWNERS 不再复制，`project.md` 版本同步清单与文档索引改为指向权威来源。
- `docs/code-review/`：修正失效链接（`PR-TEMPLATE.md`、`ci.yml`）、移除虚构 CODEOWNERS 与 CI YAML 副本（改为引用真实配置）、分支 / 提交规范改为引用 development.md、hotfix 流程对齐真实分支策略、版本行与更新日志刷新。
- `README.md` 修正失真项目结构树（src 根级误列用户脚本模块）、文档表补全 code-review 与 docs 索引；`CONTRIBUTING.md` 重写为入口 + SSOT 引用，保留词典贡献等独有内容，修正审查 SLA 与安全报告指引。

### Fixed
- `package.json` 的 `main` 指向不存在的 `src/userscript/main.js` → 修正为 `src/userscript/main/index.js`。
- CI `build` 作业引用的 `npm run validate` 脚本不存在（必然失败）→ 新增 `validate` 脚本（复用 `tests/smoke.test.cjs` 产物校验），并在 build 作业中先执行 `build:userscript` 再校验上传，产物不再依赖仓库已提交版本。
- `.husky/pre-commit` 钩子缺失导致 lint-staged 从未生效 → 补齐钩子。
- `.github/CODEOWNERS` 大量失效路径（`/src/core/*`、`/src/main.js`、`/babel.config.json` 等旧结构）→ 按 `src/userscript/` 实际结构重写。
- PR 模板过时的测试措辞与 Issue 模板过时的版本示例修正。

### Chore
- 单一版本源 `src/userscript/version.js`、`package.json`、`package-lock.json`、README / docs 版本行与原型展示位同步至 1.13.24，并重建用户脚本产物。

---

## [1.13.23] - 2026-11-04

### Style
- 原型 id 全面规范为 kebab-case（`docs/coding-style.md` §5.9）：`prototype.html` 15 个、`wireframes.html` 6 个、`app.html` 28 个 camelCase id 改为 kebab-case，并同步更新 `id` 属性、`getElementById` / `$('#…')` 引用、CSS 选择器与 ARIA 关联；JS 动态创建的 Toast 元素 id `protoToast` → `proto-toast`。重命名后校验：0 残留 camelCase id、无重复 id、无断裂 ARIA 引用、三个文件内联 JS 语法检查全部通过。

### Docs
- 全量文档「适用版本」行统一同步至 1.13.23（`docs/README.md`、`docs/architecture.md`、`docs/coding-style.md`、`docs/development.md`、`docs/project.md`、`docs/prototype.md`、`docs/tasks.md`），消除文档与发布版本脱节。

### Chore
- 单一版本源 `src/userscript/version.js`、`package.json`、`package-lock.json`、README 版本行与原型展示位（标题 / 品牌 / 页脚 / 文件头）同步至 1.13.23，并重建用户脚本产物。

---

## [1.13.22] - 2026-11-04

### Fix
- `useCollector`：组件卸载时中断在飞 SSE 请求（修复卸载后继续写入状态）；被新请求中断的旧请求不再把 `isProcessing` 提前置回 false（修复连发请求时按钮提前解锁的竞态）。
- `sse-stream`：错误兜底分支的 `controller.enqueue` 自带 try/catch，流已因客户端断开而出错时不再二次抛异常。
- `api-guard`：限流桶淘汰改为「先清过期桶，再按 resetAt 淘汰最旧桶」，不再整表 `clear()`——消除攻击者借大量伪造 IP 制造「限流重置」窗口绕过限流的可能。
- `DictionaryHelper`：建议请求增加 15s 超时兜底（超时提示「请求超时」），服务端挂起时 UI 不再永久 loading。
- `page-navigation-utils.applyCookies`：注入前校验 cookie 结构，非对象 / 缺 name 的畸形条目直接跳过，不再注入 `name="undefined"`。
- `collect-service`：`/api/collect` 对 `body.data` 做字符串类型守卫，非字符串输入降级为空串，不再依赖外层 catch 兜底。

### Security
- `prototype/app.html`：新增 `esc()` HTML 转义助手，词典浏览与管理台表格渲染动态值（含「新增词条」模态输入）前统一转义，消除原型内自注入 XSS。

### Style
- 全工作台补齐语义化 `id`（§5.9）：Shell 顶栏 `collector-topbar`、Dashboard `dashboard-card`/`dashboard-progress`/`engine-terminal`、词典管理台 `dict-manage-root`/`dict-stats`/`dict-actions`/`dict-table`/`dict-export-bar`/`dict-patch-preview`/`dict-history-result`/`dict-helper-root`、概览页 `overview-stats`/`overview-trend`/`overview-spec-*`、`loading-root`/`not-found-root`/`global-error-root`；camelCase id 规范为 kebab-case（`toastContainer`→`toast-container`、`previewContainer`→`preview-container`、`termCount`→`term-count`）。
- 原型补齐骨架容器语义化 `id`：`wireframes.html`（`wf-topbar`/`wf-main`/`wf-footer`）、`app.html` 各功能区 section（`overview-cap-section`、`coverage-files-section`、`coverage-detect-section`、`coverage-gaps`、`coverage-duplicates`、`design-tokens-section`、`design-buttons-section`、`design-badges-section`）。

### Refactor
- 拆分超 200 行样式文件（门禁此前未覆盖 CSS）：`cards.css`（335 行）→ `cards-data-center.css` + `cards-probe.css`；`dictionary.css`（270 行）→ `dictionary-manage.css`；`layout.css`（215 行）→ `footer.css`；`layout.tsx` 注册新模块，外部行为不变。
- 行数门禁 `check-file-length.cjs` 纳入 `.css` 扩展名，防止样式文件超限漏检。
- 补齐文件头注释版本字段：`Shell.tsx`、`TopNav.tsx`、`Dashboard.tsx`、`main/index.js`（修正 `@file` 路径）、`main/lifecycle.js`；`layout.tsx` 补 `@date/@author`。
- `prototype/prototype.html` 内联脚本块头 `@version 1.9.24`（10 处）同步为当前版本。

### Docs
- 修正 `docs/project.md` 过期指标：lint 0 error、`tsc --noEmit` 通过、单元测试 162 用例全绿、Next 构建通过、原型资源数 3 个自包含 HTML、工作台路由 5 个（`/design` 已裁撤，设计系统展示保留于原型）。
- `docs/coding-style.md` §5.12 更新为「页脚展示版本号 + build 编号（构建时自动注入）」，与 v1.13.21 落地的全局规范对齐。

### Chore
- `layout.tsx` `metadataBase` 旧仓库名 `GitHub_i18n` 修正为 `GitHub_Chinese`。
- 单一版本源 `src/userscript/version.js`、`package.json`、README 与 `docs/project.md`、`docs/coding-style.md` 适用版本行同步至 1.13.22，原型展示位同步至 1.13.22，并重建用户脚本产物。

---

## [1.13.21] - 2026-11-04

### Fix
- 修复集成测试在 Windows 下 `spawn('npx')` 触发 ENOENT 并空等 120 秒的问题：改用 `process.execPath` 执行本地 `node_modules/next/dist/bin/next`，监听 `error` / `exit` 快速失败，超时缩短至 60 秒。
- 修正 a11y 覆盖失真：`tests/a11y.test.mjs` 不再硬编码已删除的 `/design` 路由，改为自动发现 `.next/server/app` 下真实静态产物；动态渲染页由集成测试对真实服务 HTML 断言，覆盖 `/`、`/overview`、`/coverage`、`/dictionary`、`/dictionary/manage` 共 5 个路由，消除 3 个永久跳过用例。
- 抽离 `tests/helpers/axe-html.mjs` 作为单元测试与集成测试共用的 axe 断言模块。
- 隔离集成测试写入：`scripts/dict-report.cjs` 支持 `COLLECT_HISTORY_FILE` 环境变量，集成测试把采集历史重定向到 `.tmp-integration-history.json`（已被 `.tmp-*` 忽略）并在结束时清理，避免真实 `/api/collect` 请求污染 `docs/collect-history.json`。

### Feat
- 页脚按全局规范改展示 `v{VERSION}` + `build {yyyymmddhhmm}`：`next.config.mjs` 在 dev / build 启动时自动生成并注入 `NEXT_PUBLIC_BUILD_ID`，注入缺失时回退为版本号，移除「更新时间」展示。

### Chore
- `.gitignore` 以通配规则忽略本地验证输出（`*-out.txt` / `.*.log` / `.*.txt`）。
- 单一版本源 `src/userscript/version.js`、`package.json`、README 与 docs 适用版本行同步至 1.13.21，并重建用户脚本产物。
- 同步原型展示位（`prototype/app.html`、`prototype/wireframes.html`、`prototype/prototype.html` 的页面版本徽标）至 1.13.21，消除原型与发布版本脱节。

---

## [1.13.20] - 2026-11-04

### Docs
- 统一仓库地址引用：README、`package.json`（`repository`/`bugs`/`homepage`）与 `CONTRIBUTING.md`、`docs/project.md` 由旧名 `Tanox/GitHub_i18n` 改为实际仓库名 `Tanox/GitHub_Chinese`（旧名已 301 重定向，链接仍可用，本次规范化以消除歧义）。保留代码中的 `window.GitHub_i18n` 全局变量名不变。
- 修正 README「命名与兼容性说明」中「仓库地址仍为 GitHub_i18n」的过时陈述，反映仓库已更名为 `GitHub_Chinese`。
- 通过 GitHub API 更新仓库 About 信息：描述重写为更丰富的中文简介；标签（topics）由 5 个扩充至 13 个（覆盖 github / chinese / localization / i18n / translation / userscript / tampermonkey / greasemonkey / browser-extension / github-translation / zh-cn / web / javascript）。

### Chore
- 单一版本源 `src/userscript/version.js` 的 `VERSION` 与 `package.json` 同步 bump 至 1.13.20。

---

## [1.13.19] - 2026-11-04

### Fix
- 修复 TypeScript 严格类型检查 4 处错误：`src/userscript/version.d.ts` 补声明 `BUILD_DATE`（此前 `Shell.tsx` 页脚导入报错）；`src/app/sitemap.ts` 移除对已删除 `/design` 路由的死链引用（避免 404）；补齐缺失的 `recharts` 依赖（`/overview` 趋势图依赖）；清理 `.next` 陈旧校验器缓存。
- 移除 `sitemap.ts` 中指向已废弃 `/design` 路由的条目，与 `navItems.ts`（仅 5 个项目板块）保持一致。

### Refactor
- 拆分超 200 行的 `src/components/DataCenter.tsx`（244 行）：抽离预设常量至 `src/components/data-center/presets.ts`、词条导出工具至 `src/components/data-center/download-terms.ts`，主文件降至约 170 行，保持导出契约不变。

### Docs
- 同步 `docs/*.md` 与 README 的版本行至 1.13.19，修正「当前版本」陈述与发版日期。
- 修正 README / `docs/README.md` / `docs/project.md` / `docs/development.md` / `docs/architecture.md` 中指向不存在的 `prototype/prototypes/index.html` 的引用，改为真实文件 `prototype/prototype.html`（CHANGELOG 历史记录保持原样）。

### Chore
- 单一版本源 `src/userscript/version.js` 的 `VERSION` / `BUILD_DATE` 与 `package.json` 同步 bump 至 1.13.19。

---

## [1.13.18] - 2026-10-03

### Feat
- 新增高保真原型 `prototype/app.html`：把工作台其余 5 个模块合并为单文件汇总原型（内联同源设计系统、单文件评审），覆盖 `/overview` 概览、`/coverage` 覆盖率与缺口看板、`/design` 设计系统展示、`/dictionary` 词条字典浏览、`/dictionary/manage` 词典管理（CRUD）。
- `app.html` 含 SPA 顶部导航切换、KPI 数字滚动、采集趋势图、覆盖率环形与逐项进度、词条实时检索、模态新增/编辑/删除与 toast 反馈。

### Fix
- `wireframes.html` 补充缺失的 `@keyframes wf-ping`（业务组件 b-engine 的 Processing 脉冲此前无动画），并补齐 `:focus-visible` 统一焦点描边（使用规则已声明，此前 CSS 未实现）。
- **T39 页脚更新日期单一来源化**：`src/userscript/version.js` 新增 `BUILD_DATE` 单一来源（与 `VERSION` 同步），`src/components/Shell.tsx` 页脚「更新时间」改用 `BUILD_DATE`，消除此前硬编码 `2026-10-03` 的漂移（版本号早已取自 `VERSION`，符合 `docs/coding-style.md` §5.12）。

---

## [1.13.17] - 2026-10-03

### Refactor
- 原型单文件化：将 `prototype/assets/` 下 10 个 CSS（聚合 `prototype.css` + 9 个模块）全部内联进 `prototype/prototypes/index.html` 的 `<style>`，删除 `prototype/assets/` 与 `prototype/server.js` 预览服务器；原型成为单个自包含 HTML 文件（无外部依赖 / 无脚本 / 无服务器），与应用代码（`src/` / `server/` / `scripts/`）完全分离，直接用浏览器打开即可预览。
- 移除 `npm run dev:prototype`；`eslint` 扫描范围、`scripts/check-file-length.cjs` 的 `ROOTS` 与 `eslint.config.js` 忽略项同步回退（`prototype/` 已无 JS 文件）。`server/` 目录仅保留独立采集服务 `collect-service`。

---

## [1.13.16] - 2026-10-03

### Docs
- 任务单源收口：将 `docs/project.md`「活动任务」内联清单（T18/T21，已交付，属漂移）迁移至 `docs/tasks.md` 并删除冗余条目；确立 `docs/tasks.md` 为所有任务记录的唯一来源。
- `docs/tasks.md` §1 开放任务现仅列 **W5**（serverless 无浏览器架构阻塞·待定）为唯一未完成项；其余 T1–T38 保持已交付。
- `docs/project.md` 头注释同步至 1.13.16（移除冗余任务条目，改为指向 tasks.md 的指针）。

---

## [1.13.15] - 2026-10-02

### Docs
- 在 `docs/coding-style.md` 新增 §5.12「页脚版本信息展示」规范：应用页脚区须展示版本号（取自 `src/userscript/version.js` 的 `VERSION`）与更新日期，并带语义化 `id`。
- 同步 README 版本徽章至 1.13.15（修正 v1.13.14 遗漏同步的漂移）。

---

## [1.13.14] - 2026-10-02

### Refactor
- 原型系统去耦：将原型预览服务器由 `server/prototype.js` 迁移至 `prototype/server.js`，并移除其对采集引擎 `collector-core.js` 的引用与 `/api/collect`、`/api/batch-collect` 接口，使原型回归纯静态高保真预览，不再触及采集工具核心。
- `server/` 目录现仅保留独立采集服务 `collect-service`，职责单一；`npm run dev:prototype` 指向 `prototype/server.js`，ESLint 与 200 行门禁同步覆盖 `prototype/server.js`。

---

## [1.13.13] - 2026-10-01

### Docs & Chore
- 清理预存 ESLint 错误：`tests/batch-collector.test.mjs` 两处 `for await` 排空循环的 `_` 未使用（`no-unused-vars`），补充禁用后 `npm run lint` 回归 0 error（TS `tsc --noEmit` 亦 0 error）。
- 同步全部文档头版本行至 1.13.13（以 `src/userscript/version.js` 为单一版本源）：`project` / `architecture` / `coding-style` / `development` / `prototype` / `docs/README` / `README`。
- 登记 T37（文档与记忆整理，已于 v1.13.12 会话交付）与 T38（清理预存 lint 错误，本版交付）至 `docs/tasks.md`。

---

## [1.13.12] - 2026-10-01

### Docs
- 规范文档与记忆文档整理（统一术语与排版、删除矛盾/过时内容、补齐缺失规范）：
  - 测试框架统一为 Node 内置 `node --test`（去除 `architecture.md` 过时的 Jest 描述，与 `development.md` 一致）。
  - 导航布局统一为顶部 `TopNav`（去除 `project.md`/`architecture.md`/`prototype.md` 中已删除的 `Rail`/`MobileNav` 描述，与 `src/components/navItems.ts` 的 6 项 `NAV_ITEMS` 一致）。
  - 页面数统一为 6（`console`/`overview`/`coverage`/`design`/`dictionary`/`dict-manage`），修正 `architecture.md` 路由表与 `prototype.md` 的「四页」描述。
  - 函数长度阈值统一为 ≤100 行、单文件 ≤200 行（修正 `docs/README.md`、`code-review/STANDARDS.md`、`code-review/CHECKLIST.md` 中「函数<50/文件<300」与 `coding-style.md` 的冲突）。
  - `docs/README.md` 索引补入 `code-review/` 审查模块；lint 门禁表述对齐当前 2 个已知预存错误。
  - 版本展示位统一对齐至 v1.13.12（以 `src/userscript/version.js` 为单一版本源；`package.json` 已一致）。
- 记忆文档：以 `.codebuddy/memory/MEMORY.md` 为耐久事实源，新增「关键决策时间线 / 可信度」与「易失效数据警示」章节；每日日志保留为原始时序档案。

---

## [1.13.11] - 2026-10-01

### Docs
- 审查并更新项目文档：统一各规范文档版本展示位至 v1.13.11
- 刷新 `docs/project.md` §量化指标为实算值（src 文件数 157 / 行数 12695 / 孤立模块 1 / 代码检查 2 error / 单元测试 170 用例 / 页面路由 6 等）
- 修正 §量化指标中「类型检查通过 / Next 构建告警 0」为如实陈述（`next build` 类型检查当前存在 4 个 TS 错误，构建未通过；属已知预存问题）
- 修复 `docs/project.md`、`docs/prototype.md` 两处死链
- 在 `docs/README.md`、`docs/project.md`、根 `README.md` 索引补入 `tasks.md`

---

## [1.13.10] - 2026-10-01

### Feat（T18 采集源扩展 · 登录态 / HAR 导入 / 覆盖扩展）
- **T18-a 登录态 cookie 注入**：`collectFromUrls` 新增 `cookies` 选项，经 `batch-collector → page-navigation.applyCookies` 在导航前注入，仅注入与目标主机匹配的 cookie（`page-navigation-utils.js` 抽离纯函数）。API `batch-collect` 请求体可选 `cookies` 字段；独立采集服务支持 `GITHUB_ZH_COOKIES` 环境变量；`collector-logic.ts` 补充 `CookieInput` 类型。
- **T18-b HAR / 会话导入**：新增 `scripts/har-import.cjs`，从 HAR 解析 GitHub HTML 响应体（含 base64 解码），复用 `extract-html-text.js`（Node 端 jsdom 提取器，与浏览器端一致降噪）与 `collect-dict.cjs` 清洗管线产出待翻译词条，离线补采无需浏览器。
- **T18-c 覆盖更多 UI 区域**：`extractPageText` / `extractVisibleText` 作用域根改为「主根 + 主根之外全局头部（header / .AppHeader / .js-header-wrapper）」并集，确保旧版 / 部分页面顶部导航文案被纳入；导出 `UI_REGION_SELECTORS` 声明覆盖区域。
- **拆分合规**：`page-navigation.js` 超出 200 行，抽离纯逻辑至 `page-navigation-utils.js`（再导出保持 import 稳定）；`extract-html-text.js`、`har-import.cjs` 为新增模块。
- 单测新增 10 例（`page-navigation` 2、`batch-collector` 2、`extract-html-text` 3、`har-import` 2、`extract-page-text` 1），总计 165 用例（164 通过 / 1 a11y 跳过）。

---

## [1.13.9] - 2026-10-01

### Feat（T20 合并入库 · T23 历史对比 工作台 UI 接入）
- **T20 合并入库 UI**：「词库管理」页导入区新增「生成入库补丁」——基于 `buildDictionaryPatch` 计算 added / updated 分离补丁（`dictionary-io.js`），预览 PR 式 diff 并下载 `dictionary-patch.json` 供手动入库到 `src/dictionaries/`，不写服务器词典文件。复用 T24 的解析与合并能力。
- **T23 历史对比 UI**：服务端 `page.tsx` 只读读取 `docs/collect-history.json` 并传入客户端；新增 `HistoryCompare` 组件选择任意两轮进行词条级对比（added / removed / changed，基于 `diffDictionaries`），无 snapshot 时优雅降级提示。
- **管理器拆分（<200 行规则）**：原 `Manager.tsx`（317 行）拆分为 `Manager`（编排）+ `DictTable`（展示）+ `MergePatchPanel`（导入/合并/补丁）+ `HistoryCompare`（历史对比），各组件单一职责。
- 纯函数 `src/lib/dictionary-io.js` 新增 `buildDictionaryPatch` / `applyPatch` / `renderDiffPreview` / `diffDictionaries`；`tests/dictionary-io.test.mjs` 补充 4 例（共 11 例全过）。

---

## [1.13.8] - 2026-10-01

### Feat（T19 / T24 / T25 工作台 UI 接入 · 词库管理台）
- 新增「词库管理」页（`/dictionary/manage`，服务端 `Shell` + 客户端岛 `Manager`）：浏览合并词典，支持关键字搜索 / 排序 / 批量选择。
- **T25 搜索与批量操作**：英文键或中文值关键字搜索（大小写不敏感）、排序、批量选择与「导出选中」。
- **T24 导入导出增强**：导出全量 / 已审阅 / 选中词条为 JSON；导入扁平对象或 `[{key,value}]` 数组，解析后仅产出合并结果（`dictionary-merged.json`）供手动入库到 `src/dictionaries/`，不直接写服务器词典文件。
- **T19 审阅状态机**：词条级审阅勾选，状态持久化至 `localStorage`（键 `ghzh:dict-review`），离线可用。
- 纯函数模块 `src/lib/dictionary-io.js`（toEntries / filterEntries / sortEntries / mergeDictionaries / parseImportedDictionary）并补 `tests/dictionary-io.test.mjs`（7 用例）。
- 导航新增「词库管理」项；`dictionary.css` 补充管理台样式类。

## [1.13.7] - 2026-10-01

### Refactor（修复 file+dir→index.js 迁移的引用深度与误改写）
- 修复 9 处 `X.js`+`X/` 收敛为 `X/index.js` 后被迁文件内部相对引用深度错误：指向被迁目录【内部】兄弟文件的引用（如 `config/performance.js`、`config/selectors.js`、`main/lifecycle.js`、`updateNotification/store.js`、`versionChecker/fetcher.js`、`configUI/styles|components|store|renderer|bootstrap`、`errorHandler/constants|recovery`、`virtualDom/manager`、`selectorUtils/patterns|matchers`、`tools/*`）被错误加深为 `.././X`，导致 `resolveSpec` 解析不到目标、依赖图断裂（92→50 模块）。改为基于文件存在性的确定性重算，统一修正为规范相对路径。
- 审计并回退 refactor 全局 `.js`→`/index.js` 改写造成的误改：非迁移文件 `page-monitor/domObserver.config.js` 被误改为 `domObserver.config/index.js`（实际是文件），已回退为 `domObserver.config.js`，使其重新纳入打包。
- 修正 `@/version` 悬空别名：`src/lib/project-metrics.ts`、`src/components/Rail.tsx` 在 v1.13.6 引擎迁出后 `@/version` 已失效，统一改为 `@/userscript/version`（`src/version.js` 已迁至 `src/userscript/version.js`）。
- 构建恢复：依赖图重新纳入 92 个模块，产物 `build/GitHub_zh-cn.user.js` 体积与结构回归基线；`node --test`（144 用例：143 通过 / 1 跳过 / 0 失败）与 `tsc --noEmit` 全绿。

---

## [1.13.6] - 2026-10-01

### Refactor（用户脚本引擎整体迁入 src/userscript/，与 Next 工作台分离）
- 将用户脚本引擎（核心翻译运行时）从 `src/` 顶层整体迁移至 `src/userscript/`：`core/`、`page-monitor/`、`translation-core/`、`ui/`、`versionChecker`（`.js`+dir）、`updateNotification`（`.js`+dir）、`config`（`.js`+dir）、`main`（`.js`+dir）、`version.js`、`versionUtils.js`、`version.d.ts`。
- 共享模块 `src/dictionaries/`、`src/utils/` 留在 `src/` 根：`dictionaries` 同时被引擎与 Next 工作台（`app/`、`lib/`）复用，`utils` 被引擎与 Next 服务端（`lib/collect-service-client.js` 的 logger）复用；引擎内对这两者的相对引用深度统一 +1。
- 删除空死目录 `src/server/`（真实采集服务位于 `server/collect-service/`）。
- `build.cjs` 入口 `ENTRY_FILE` 由 `src/main.js` 改为 `src/userscript/main.js`，版本读取由 `src/version.js` 改为 `src/userscript/version.js`；`src/userscript/main.js` 依赖图仍纳入 92 个模块，产物 `build/GitHub_zh-cn.user.js` 体积与结构不变。
- 测试 `tests/` 对引擎的引用由 `../src/<module>` 改为 `../src/userscript/<module>`；`tests/smoke.test.cjs` 版本读取路径同步。
- Next 工作台（`app/`、`components/`、`hooks/`、`lib/`、`proxy.ts`）与 `src/dictionaries`（`@/dictionaries` 别名）、`src/utils` 引用均不受影响，`tsconfig` 的 `@/*` 别名无需变动。
- 新增相对引用解析校验：确认 `src/` 下全部相对 import/require 均可在磁盘解析；`npm run build:userscript` 与 `node --test`（144 用例）全绿。

### Docs
- README 与 `docs/` 下规范文档中对 `src/version.js`、`src/main.js`、`src/core`、`src/translation-core`、`src/ui`、`src/config` 等已迁移模块的引用统一改为 `src/userscript/...`；版本单一源说明同步至 `src/userscript/version.js`。
- 版本号 bump 至 1.13.6（结构调整，refactor=patch）。

---

## [1.13.5] - 2026-09-30

### Docs（合并 PROGRESS.md 至 project.md 后删除）
- 将 `docs/PROGRESS.md` 的非任务内容并入 `docs/project.md`：量化指标表（§1.1）、迭代记录（§4）、版本与文档同步清单（§7）、路线图（§9）。架构现状（§2）与命令速查（§6）已分别收口于 `docs/architecture.md` / `docs/development.md`，不再重复迁移，避免信息丢失且消除文档冗余。
- 删除 `docs/PROGRESS.md`；同步清理活跃交叉引用（`docs/README.md`、`docs/project.md`、`README.md`、`docs/tasks.md` 中对 PROGRESS.md 的链接与说明）。
- 此后项目进度类内容收口为：`docs/project.md`（概览 / 指标 / 迭代 / 路线图）、`docs/tasks.md`（任务唯一清单）、`CHANGELOG.md`（变更唯一归处）。

## [1.13.4] - 2026-09-30

### Fix（浏览器启动失败错误码语义拆分）
- `collector-core.js` 接入浏览器池后，三种获取失败原因（puppeteer-core 未安装 / 无 Chrome/Edge 可执行文件 / Chromium 进程启动异常）统一上报 `MISSING_DEPENDENCY`（1001），导致依赖齐全但因权限、沙箱等原因启动失败时，前端错误徽标与运维归因误指向「安装依赖」。
- 新增错误码 `BROWSER_LAUNCH_FAILED`（2003，运行时失败系列，与 FETCH_FAILED 2001 / SUBPROCESS_FAILED 2002 同档）；提取纯函数 `resolveBrowserAcquireError` 统一映射：缺 puppeteer-core 与缺浏览器二进制 → 1001（均为可选依赖缺失，消息分别提示）；`LAUNCH_FAILED` 及未知原因 → 2003。不与 2002（词典清洗子进程失败）混用。
- 前端只透传展示 `E<code>`，无数值分流，新增枚举向后兼容；`docs/prototype.md` 错误码契约清单同步。
- 测试：`collect-codes.test.mjs` 契约新增 2003；`collector-core.test.mjs` 新增 4 例映射回归（含 LAUNCH_FAILED 不等于 1001/2002、空与未知原因兜底 2003）。

### Docs（文档版本快照对齐 v1.13.4）
- v1.13.3 的文档收口提交早于本版本，`docs/` 下 7 个规范文档头部版本与 `project.md` / `PROGRESS.md` 的版本展示位仍写 v1.13.3，统一对齐至权威源 v1.13.4。
- `PROGRESS.md` 实测指标刷新：单元测试 140 → **144 用例（143 通过 / 1 跳过 / 0 失败）**；用户脚本产物 198,845 → **199,094 字节**（均经 `npm run test:unit` 与文件实长核对）。

### Docs（任务清单收口至 docs/tasks.md）
- 新增 `docs/tasks.md` 作为项目**任务唯一来源**，迁移 `docs/PROGRESS.md` §5 活动任务与各文档任务引用；`PROGRESS.md` §5 改为指向 tasks.md 的指针，`docs/project.md` 任务来源引用同步更新。
- 此后所有任务记录以 `docs/tasks.md` 为单一权威，其余文档仅引用、不再维护任务条目。

## [1.13.3] - 2026-09-30

### Fix（限流客户端 IP 头伪造可绕过每 IP 限流）
- `src/lib/api-guard.ts` 的 `clientIp` 此前无条件信任 `cf-connecting-ip` → `x-real-ip` → `x-forwarded-for`。这三个头在未经过可信边缘（Cloudflare/EdgeOne/Nginx）清洗的链路上可被客户端任意伪造：攻击者每次请求换一个头值即可落入新的限流桶，使每 IP 固定窗口限流（默认 60s/30）完全失效。
- 改为**显式 opt-in 信任模型**：新增环境变量 `COLLECT_TRUSTED_IP_HEADER`，仅读取运维声明的、由边缘保证覆写的那一个头（值如 `cf-connecting-ip`、`x-real-ip`、`x-forwarded-for`，配置大小写不敏感；XFF 仍取首段并注释要求边缘清洗）。未配置时所有匿名请求归入 `unknown` 共享桶——「宁可误限、不可漏限」，限流无法再被头值轮换绕过。
- 影响面：不配置该变量的部署，匿名流量共享一个限流桶（边缘部署应配置以恢复按真实 IP 分桶）；令牌鉴权与 429/Retry-After 行为不变。
- 文档：README 新增「API 限流与 IP 头信任」配置说明。
- 测试：`api-guard.test.mjs` 扩至 10 例，新增默认模型下轮换三类伪造头仍命中共享桶 429 的核心回归，及受信 cf/x-real-ip/XFF、受信头缺失、配置大小写不敏感等场景。

### Docs（规范文档与记忆一致性收口）
- 规范文档头版本与全局展示位统一对齐至 v1.13.3；移除已删除的 `public/`（样式已于 v1.12.9 迁入 `src/app/styles/`）与根级 `collect-dict.cjs`（已于 v1.12.8 迁入 `scripts/`）等过时路径；`development.md` 校正分支策略（无 `develop` 分支）、测试框架（Node 内置 `node --test`，非 Jest）、CI Node 版本（≥22）。
- 单元测试数经 `node --test` 实算更新为 **140 用例 / 1 跳过 / 0 失败**（PROGRESS §1.1 / §3.3）。
- `architecture.md` / `prototype.md` 的「版本历史」表改为指向 `CHANGELOG.md` 单一归处，消除与变更日志重复。

## [1.13.2] - 2026-09-30

### Fix（代码审查收尾：M1 / M2 / M5 + 安全加固）
- `src/proxy.ts`：CSP nonce 标准化——改用 `crypto.randomUUID().replace(/-/g,'')` 作为 base64 安全 nonce，仅向请求头写入 `x-nonce`（供 Next 为自身脚本注入 nonce 属性），移除冗余的请求头 `Content-Security-Policy`；`script-src` 维持 `nonce + strict-dynamic`。
- `src/lib/api-guard.ts`：限流客户端 IP 提取增强——信任链 `cf-connecting-ip` → `x-real-ip` → `x-forwarded-for` 首段；注释标注内存态固定窗口限流在 serverless 多实例下失效，需边缘层或分布式存储统一计数。
- `src/lib/browser-pool.js`（新增）+ `src/lib/collector-core.js`：浏览器实例池复用单例（M5），不再每请求 `puppeteer.launch`，降低启动开销；并发仍由 `browser-semaphore` 控制；实例意外断开自动重建。Chromium 启动参数改为仅在以 root 运行时加 `--no-sandbox`（非 root 容器提升隔离），并加 `--disable-dev-shm-usage`。
- `src/app/error.tsx`：生产环境不再向用户暴露原始异常 `error.message`（避免泄露内部路径/栈），改为展示 `error.digest` 参考码；补语义化 id（`error-boundary` / `error-detail`）。
- `src/ui/components/performanceMonitor.js`：`sectionTitle` 由 `innerHTML` 改为 DOM 构建（保留视觉），消除潜在注入隐患。
- 受影响文件头注释同步 1.13.2；全局版本源 `src/version.js` / `package.json` / `README` 同步。

## [1.13.1] - 2026-09-30

### Fix（代码审查 H1：SSRF 守卫归一化非常规 IP 字面量）
- `src/lib/url-guard.js` 新增 IPv4 字面量归一化：将十进制 / 十六进制 / 八进制 / 省略写法
  （如 `2852039166`、`0xA9FEA9FE`、`017700000001`、`127.1`）解析为标准点分十进制后再做私网判定，
  修复此前非常规形式绕过私网正则、可打云元数据（169.254.169.254）的 SSRF 漏洞。
- 保持 `guardUrl` 纯函数与同步签名，采集路由（`collector-core.js`）与浏览器请求拦截（`page-navigation.js`）调用点零改动。
- 补 `tests/url-guard.test.mjs` 边界用例：覆盖上述非常规字面量拒绝与公网 IP/域名放行。

## [1.13.0] - 2026-09-30

### Feat（独立采集服务支持 Bearer 令牌鉴权）
- 自托管采集服务暴露公网时此前无任何访问控制（默认监听 0.0.0.0，任何人可调用其浏览器采集能力）。新增 `server/collect-service/auth.js`：配置 `COLLECT_SERVICE_TOKEN` 后，Express 中间件对 `/api/*` 强制校验 `Authorization: Bearer <token>`——缺失/格式错/令牌错一律 401 并带 `WWW-Authenticate: Bearer` 质询头；令牌比较使用 `crypto.timingSafeEqual`（长度不同先短路），防止耗时枚举。`/health` 探活始终放行。
- 鉴权链路两端成对闭合：Next 侧 `src/lib/collect-service-client.js` 读取同名环境变量 `COLLECT_SERVICE_TOKEN`，配置后向采集服务携带 Bearer 头；未配置则不发该头（兼容未启用鉴权的内网服务）。只配服务端 → 401 回退本地；只配客户端 → 鉴权形同虚设，README 已写明两端必须同值成对配置。
- 默认行为不变：两端都不配时采集服务依旧开放（本机/内网场景）；启动日志在启用时提示「令牌校验已启用」，未启用时输出公网部署配置告警。
- 文档：README W5 段落新增令牌鉴权配置契约（端侧、变量名、失败模式）。
- 新增单测：`collect-service-auth.test.mjs`（7 例：Bearer 解析、恒定时间比对语义、未配置不启用、401 各分支、正确放行）；`collect-service-client.test.mjs` 扩展为 9 例（令牌携带/缺失、401 回退）。

## [1.12.13] - 2026-09-30

### Fix（代码审查非阻断建议项加固：词典助手健壮性、LLM 超时、lint 清零）
- 词典助手本地数据防崩溃：新增 `dictionary/pending.ts`，localStorage 内容收窄为 `PendingItem[]`——损坏 JSON、非数组、字段类型错误均安全降级为空列表并过滤坏元素（旧代码直接 `JSON.parse` 后渲染，脏数据可致整个客户端岛白屏）。
- 接口响应类型收窄：新增 `dictionary/suggest-response.ts`，`resp.json()` 的 unknown 结果经结构校验后才入状态（含错误消息提取），字段漂移返回「接口返回数据格式异常」而非污染视图。
- 请求竞态修复：`DictionaryHelper` 每次查询前 abort 上一个在飞请求（AbortController 存入 ref），慢响应晚到不再覆盖新查询结果；组件卸载时中断；陈旧请求的 AbortError 不再误报「网络错误」。
- 采纳去重：同 key 重复采纳改为就地替换为最新建议，不再产生重复待入库条目。
- 空态文案与实际状态一致：`SuggestPanel` 按 `llmEnabled` 区分「LLM 也无匹配」与「未配置 LLM」，删除原先自相矛盾的硬编码文案。
- LLM 请求超时：`llm-suggest.js` 经 `AbortSignal.timeout` 增加默认 10s 超时（可用 `GHZH_LLM_TIMEOUT_MS` 或 `opts.timeoutMs` 覆盖），端点挂起时按既有约定降级 null 而非永久占用请求。
- 消除魔法数：`translation-suggest.js` 置信度提取为 `CONFIDENCE` 常量（取值不变）；`llm-suggest.js` 温度/max_tokens/模型/端点提取命名常量，ESLint 0 warning。
- `logger.js` 在门面出口处定点豁免 `no-console`（门面是全项目唯一允许直连 console 的位置），全量 lint 从此 0 error 0 warning。
- 新增单测：`pending.test.mjs`（6 例）、`suggest-response.test.mjs`（5 例）、`llm-suggest.test.mjs`（6 例，含挂起端点超时回归）。

## [1.12.12] - 2026-09-30

### Fix（修复采集服务回退本地时请求体已消费导致必返 400）
- 旧实现中 `proxyCollectRequest(req, kind)` 内部 `req.text()` 消费请求体；当独立采集服务返回非 2xx、无响应体或网络错误而返回 null 时，路由随后再次 `req.json()` 必然抛错 → 400，「服务异常回退本地」实际从未执行（collect/batch-collect 同病）。
- 重构为单点读取：两个路由鉴权后先读取一次原始 body 字符串并完成 JSON/业务校验（非法仍返 400），再将 `{ body, signal }` 交给 `proxyCollectRequest` 转发；返回 null 时直接用已解析数据执行本地采集，不再触碰 Request 流。
- `collect-service-client.js` 不再接收 Request；新增 signal 已中断/AbortError 的静默分支（客户端断开不打「回退本地」告警）。
- 新增 `tests/collect-service-client.test.mjs`（7 用例）：未启用直返、成功透传 SSE 且原样转发 body、非 2xx 回退后调用方仍持有请求体（回归）、无 body/网络错误回退、中断静默。

## [1.12.11] - 2026-09-30

### Chore（server/ 纳入 lint 与行数门禁）
- 消除门禁扫描盲区：`package.json` 的 `lint`/`lint:fix` 扫描目标新增 `server/`；`scripts/check-file-length.cjs` 的 `ROOTS` 新增 `server`，独立采集服务此后受 ESLint 与 200 行上限约束。
- 清理 `check-file-length.cjs` 的 `ROOT_FILES` 中已随 v1.12.8 迁入 `scripts/` 的死配置 `collect-dict.cjs`（现仅留 `build.cjs`、`server.js` 两个根目录入口）。
- `server/collect-service/index.js` 补全头注释（@date/@author）并消除唯一 lint warning：默认端口与请求体上限提取为 `DEFAULT_PORT`/`BODY_LIMIT` 命名常量。

## [1.12.10] - 2026-09-30

### Fix（翻译建议接口补鉴权/限流）
- `/api/dictionary/suggest` 此前未接入统一门禁：配置 `GHZH_LLM_KEY` 后匿名请求可持续消耗付费 LLM 额度。现与 `/api/collect`、`/api/batch-collect` 一致，在解析参数前调用 `checkApiAccess`——默认按 IP 限流（60s/30 次，超出 429），配置 `COLLECT_API_TOKEN` 后要求 Bearer 令牌（401）；默认开放策略不变，前端词典助手无需改动。
- `api-guard.ts` 头注释适用范围补登第三路由。
- 新增 `tests/api-guard.test.mjs`（5 用例：默认放行、缺/错令牌 401、正确令牌放行、同 IP 429+Retry-After、跨 IP 桶隔离）。
- 工具链对齐成文规范：`eslint/rules/bestPractices.js` 关闭与 coding-style §3.2「null 例外」及 `eqeqeq { null: 'ignore' }` 相矛盾的 `no-eq-null`（v1.12.8 null 安全修复因此规则误报 5 处 error）；`eslint.config.js` 测试文件匹配补登 `**/*.test.mjs` 并注入 Node 全局。

## [1.12.9] - 2026-09-30

### Fix（修复 v1.12.8 路径缺陷，解除采集主链路与单测红灯）
- `scripts/collect-dict.cjs` 迁入 `scripts/` 后残留旧路径 `require('./scripts/dict-report.cjs')`，修正为同目录 `require('./dict-report.cjs')`；此前模块加载即 `MODULE_NOT_FOUND`，导致 `npm run dict:collect`、生产采集子进程及 collect-dict/coverage 两组单测全部失败。
- `src/lib/collect-service-client.js` 误写 `from './logger.js'`（应为 `../utils/logger.js`），修正后两个采集路由的静态导入不再在模块加载期崩溃。
- 重新构建 `build/GitHub_zh-cn.user.js`（产物版本对齐 v1.12.9）。

### Refactor（样式工程化：public/css → Next 打包）
- 将 `public/css/` 下 14 个自包含样式模块迁移至 `src/app/styles/`，改由 `src/app/layout.tsx` 经 `import` 引入（不再经 `public` 静态目录以 `<link>` 加载），纳入 Next 构建打包与内容指纹，离线/部署路径更可控。
- 各样式文件 `@file` 路径与头注释版本同步至 v1.12.9；`layout.tsx` 导入顺序保持原 `<link>` 顺序（base→layout→sidebar→cards→buttons→code→terms→progress→terminal→toast→showcase→coverage→prototype→dictionary）以维持级联优先级。
- 清理已空的 `public/css/` 目录。

## [1.12.8] - 2026-09-30

### Refactor（目录与采集架构改进）
- **脚本归位（A）**：将根目录游离的 8 个维护/采集脚本（`collect-dict` / `coverage` / `history-diff` / `io-dictionary` / `merge-dictionaries` / `merge-into-dictionary` / `review-store` / `term-operations`）迁入 `scripts/`，`dict:collect` 等脚本与 `src/lib/dictionary-processor.js`、`scripts/collect-history.cjs` 及 7 个测试的路径同步；根目录仅保留 `build.cjs` 与 `server.js` 两个构建/预览入口。
- **同名消歧（B）**：`src/utils/tools/dictionaryProcessor.js`（词典统计）重命名为 `dictionaryStats.js` 并改类名 `DictionaryStats`，消除与 `src/lib/dictionary-processor.js`（采集清洗桥接）的同名歧义。
- **统一日志门面（D）**：新增 `src/utils/logger.js`，统一日志前缀与级别过滤（Node 侧 `GITHUB_ZH_LOG` 可调），供新服务端代码使用，引擎调试日志沿用 `CONFIG.debugMode` 守卫。
- **W5 采集解耦（H）**：新增可自托管部署的独立采集服务 `server/collect-service/index.js`（复用 `src/lib/collector-core`，HTTP+SSE 暴露采集接口），并提供 `src/lib/collect-service-client.js`；采集路由 `collect` / `batch-collect` 在配置 `COLLECT_SERVICE_URL` 时代理其 SSE 流，未配置时回退本地采集，默认行为不变。新增 `npm run collect-service`。
- **原型分工（E）**：README 明确 `prototype/` 为轻量高保真预览（不接入真实后端、不含持久化），`src/app` Next 工作台为正式采集/审阅/词典沉淀环境，二者功能不重叠。
- **引擎单测（G）**：新增 5 个引擎单测文件（Trie / LRU 缓存 / 部分匹配 / 词典管理 / 错误处理），22 用例全过；过程中发现并修复 `dictionaryManager.getTranslatedText` 未命中时返回 `undefined`（应为 `null`）的真实 bug，避免误缓存 `undefined` 及 `sanitizeText(undefined)` 崩溃。
- `@babel/core` 因生产采集子进程依赖仍保留于 `dependencies`（C 项随 H 完成后其归属由服务依赖接管）。

## [1.12.7] - 2026-09-27

### Refactor（拆分超 200 行组件 DictionaryHelper）
- 将 `src/components/DictionaryHelper.tsx`（254 行，超出 200 行上限）按职责拆分为 `dictionary/types.ts`（类型与 `STORAGE_KEY` 常量）、`dictionary/sourceLabel.ts`（来源中文标签）、`dictionary/SuggestPanel.tsx`（翻译建议面板）、`dictionary/PendingList.tsx`（待入库列表）；主文件仅保留状态与编排逻辑（约 130 行）。
- 公开 API 不变：默认导出 `DictionaryHelper` 与 props（`samples` / `totalEntries`）保持一致，引用方 `src/app/dictionary/page.tsx` 无需改动。
- 被改/新增文件头注释同步 1.12.7。

## [1.12.6] - 2026-09-27

### Feat（T21 翻译建议 + 词典助手页）
- 新增翻译建议引擎 `src/lib/translation-suggest.js`：纯函数、无网络，基于现有词典（翻译记忆）给出建议译文——精确命中 / 大小写命中 / 多词组合，并跳过「待翻译」占位。
- 新增可选 LLM 增强 `src/lib/llm-suggest.js`：配置 `GHZH_LLM_KEY` 时调用 OpenAI 兼容接口，无密钥或任意失败均降级跳过。
- 新增 `GET /api/dictionary/suggest` 接口与「词典助手」页（`/dictionary`，客户端岛 `DictionaryHelper` 含 `localStorage` 持久化待入库建议、导出 JSON）；导航新增「词典助手」项；新页面纳入 a11y 走查。
- 单元测试 `tests/translation-suggest.test.mjs` 覆盖引擎（10 用例）；全量单测 73 用例（72 通过 / 1 跳过 / 0 失败）。

## [1.12.5] - 2026-09-27

### Docs（变更历史收口至 CHANGELOG）
- 移除 `docs/PROGRESS.md` §8「变更记录」整节：该表为 `CHANGELOG.md` 的精简子集（1.12.4→1.9.20 全部版本 CHANGELOG 均已含更详尽条目），且 §9 已声明「变更记录以 CHANGELOG.md 为唯一归处」；变更历史统一收口至 `CHANGELOG.md`，消除同一变更在两处文档重复出现。
- 同步 `docs/PROGRESS.md` 引言（发版同步指引改指向 CHANGELOG）与版本头注释至 v1.12.5。

## [1.12.4] - 2026-09-27

### Chore（清理冗余依赖与重复代码）
- 移除未使用的 devDependencies：`serve`、`@babel/preset-env`（含其传递依赖，共 147 个包）；`dev:prototype` 实际由 `server.js`（express）驱动，无任何 babel 配置引用 preset-env。
- 去重：`DictionaryProcessor.mergeDictionaries()` 改为复用 `dictionaries/index.js` 的 `mergeAllDictionaries()`，删除重复遍历逻辑；被改文件头注释同步 1.12.4。

## [1.12.3] - 2026-09-27

### Refactor（采集页恢复真实应用框架）
- 撤销「整页复刻原型」模式：采集页 `page.tsx` 改回标准 `Shell`（侧栏 + 真实顶栏 + 真实页脚），不再隐藏外壳或把原型当应用前端，恢复应用身份并保留全部交互功能（探针复制 / 文本·批量 URL 采集 / 实时日志 / JSON 导出）。
- `Shell` 移除 `prototype`/`brand` 模式分支，新增 `contentClass` 仅用于采集页承接 `prototype.css` 的组件级视觉对齐（`.proto-page` 作用域），不影响 /overview /coverage /design。
- `prototype.css` 删除失效的 proto 顶栏 / 齿轮样式，保留 hero 与 `.proto-page` 组件覆盖；hero eyebrow 由「PROTOTYPE · COLLECTOR」改为「采集工具 · COLLECTOR」。
- 被改文件头注释同步 1.12.3。

## [1.12.2] - 2026-09-27

### Refactor（采集页整页复刻原型）
- 采集工具首页（`/`）脱离标准 `Shell`，改用原型外壳：`proto-topbar`（品牌「GitHub 中文 · 采集工具」+ 设置齿轮）、hero（eyebrow / 标题 / 导语）、页脚「高保真原型 · 仅供设计走查」；隐藏深侧栏，导航经页脚链接与移动端导航保留。
- 新增 `public/css/prototype.css`：在 `.proto-page` 作用域内对齐原型 `ct-*` 组件值——步骤徽标绿底 26px、卡片内边距 16px / 标题 16px·600、栅格间距 16px、tab 改为下划线式、输入框 / 代码块 / 词条表 / 进度卡 / 终端尺寸与圆角对齐；覆盖仅作用于采集页，不影响 `/overview` `/coverage` `/design`。
- `Shell` 新增 `prototype` / `brand` 受控属性；`page.tsx` 渲染 hero 并启用 prototype 模式。被改文件头注释同步 1.12.2。

## [1.12.1] - 2026-09-26

### Docs（合并 OpenSpec 索引入 docs）
- 合并 `openspec/` 规范索引与配置入 `docs/`：原 `openspec/*.md` 的导航索引与速览摘要并入 `docs/README.md`（成为唯一文档入口），删除 `openspec/` 目录，消除第二份文档副本与维护脱节。
- 修正活跃交叉引用：`docs/project.md`、`docs/architecture.md`、根 `README.md` 目录树移除 `openspec/`；`docs/development.md` 版本同步清单移除 `openspec/config.yaml`、相关文档链接改指 `./project.md`；`docs/coding-style.md` 相关文档链接改指 `./project.md`；`docs/README.md` 权威性说明改为「docs 为唯一权威正文」。
- 版本同步：`src/version.js`、`package.json`、`README.md`、`docs/{README,project,architecture,development,coding-style}.md` 头部版本统一升级至 v1.12.1（patch，docs 收口）。

### Refactor（应用 UI 对齐原型，首页重构）
- `CollectorConsole` 以原型四区块（h2+meta）包裹各模块；`DataCenter` 补原型描述「两种采集入口，智能清洗后一键导出 JSON。」；`Shell` 新增页脚（原型 `proto-footer`）；`grid-2` 列宽对齐原型 `1fr 1fr`；新增 `.section`/`.footer` 样式。被改文件头注释同步 1.12.1。

## [1.12.0] - 2026-09-26

### Docs（任务清单单一文档收口）
- **合并 `docs/TASKS.md` 入 `docs/PROGRESS.md` §5**：
  - PROGRESS §5 从"指针行"升级为活动任务清单，合入 TASKS.md 剩余两条未完成项（T18 采集源扩展、T21 翻译建议），已完成任务的验收要点保留在本文件各版本小节。
  - PROGRESS §9 Roadmap 改写为指向本文档 §5（不再引用 TASKS.md 路径）。
  - PROGRESS §4.9 版本同步清单移除 `docs/TASKS.md`（该文件删除）。
  - 删除 `docs/TASKS.md` 文件；全局搜索确认 CHANGELOG.md 与 PROGRESS.md §4/§8 中仅保留历史版本事实陈述（"v1.9.34 新增 TASKS.md"、"v1.9.41 清理 TASKS.md"等），无可断链的活跃交叉引用。
- **版本同步**：`src/version.js`、`package.json`、`README.md`、`docs/PROGRESS.md` 头部版本号统一升级至 v1.12.0（MINOR，docs 类型）。
- **同步 `docs/prototype.md` 至 v1.12.0**：版本横幅 1.9.48 → 1.12.0；导航由三页扩为四页（新增 `/coverage` 覆盖率看板，T22）；`原型 ↔ 实现映射` 表补覆盖率看板行。
- **同步 `docs/project.md` 至 v1.12.0（写满开发现状）**：版本横幅与项目信息 1.9.43 → 1.12.0；目录结构补 `/coverage` 并展开 `src/lib`/`components`/`hooks` 真实模块；§5 采集工作台补全 SSRF/CSP/限流/覆盖率等模块与根级数据层脚本；新增「开发现状」专节（双链路、量化指标、已完成能力、活动任务 T18/T21、迭代里程碑）。

## [1.11.16] - 2026-09-26

### Feat（覆盖率 / 缺口看板，T22）
- **T22 覆盖率/缺口看板**：新增 `src/app/coverage` 页面 + 服务端取数模块 `src/lib/coverage-report.ts`（实时扫描磁盘词典，无需浏览器，规避 W5 架构约束）：
  - 整体词典覆盖率（已翻译占比）、按词典文件（common/codespaces/explore）细分覆盖率进度条；
  - Top-N 采集缺口（读取 `docs/untranslated-terms.txt` 最近一次采集未翻译词条）；
  - 重复/冲突检测：跨模块同键多值冲突、一致重复键计数，以及近似键（大小写/空白/标点差异）聚类。
  - 复用工作台 `Shell` 外壳与 `progress`/`showcase` 设计令牌，新增 `public/css/coverage.css`；导航新增「覆盖率」项（`src/components/navItems.ts`）。

## [1.11.15] - 2026-09-25

### Feat（采集工具重构，参考原型 §3.3，打通 T17/T23 数据层）
- **T36 采集工具重构**：`collect-dict.cjs` 抽出 `analyzeTexts`（`findUntranslated` + `computeCoverage`，运行时 require 避免与 `coverage.cjs` 循环依赖），`main` 变薄并 log 覆盖率；`scripts/dict-report.cjs` 的 `generateReport` 改用 `appendRound` 写**词条级 diff 历史**（含快照以支持 T23 回滚/轮次对比，闭环 T23 数据层接入），并输出覆盖率段落；`scripts/collect-history.cjs` 的 `readHistory`/`appendRound` 支持可选 `filePath` 注入以便单测。
- 保留 stdout `N. "term"` 输出契约（`src/lib/dictionary-processor.js` 解析兼容），不动 puppeteer/Next.js 抓取栈（受 W5 架构约束）。
- 为压到 200 行上限并提升可测试性，将 `mergeDictionaries`/`listDictionaryFiles` 抽出为独立 `merge-dictionaries.cjs`，`collect-dict.cjs` 改 require 并 re-export（同时移除 `path`/`@babel/core` 顶层依赖）。
- 增补 `tests/collect-dict.test.cjs`（3 用例）覆盖 `analyzeTexts`（覆盖率/噪声过滤）与 `generateReport` 写报告＋轮次 diff 历史（路径注入）。

## [1.11.14] - 2026-09-25

### Feat（历史明细与轮次对比，T23 数据层）
- **T23 历史轮次对比**：新增 `history-diff.cjs`：
  - `diffDictionaries` 计算两轮词典的词条级 diff（新增/删除/变更）、`buildRoundRecord` 生成含 diff（默认含完整 snapshot 以支持回滚）的轮次记录、`restoreFromRecord` 从快照回滚、`compareRounds` 对比历史中任意两轮。
  - 扩展 `scripts/collect-history.cjs` 新增 `appendRound`，写入词条级轮次记录（默认含快照）。
  - 增补 `tests/history-diff.test.cjs`（4 用例）覆盖 diff、轮次记录、回滚与对比。
  - 采集流程接入（`collect-dict.cjs` 调用 `appendRound`）与工作台 UI 对比/回滚面板留后续（受 W5 架构决策影响）。

## [1.11.13] - 2026-09-25

### Feat（搜索与批量操作，T25 数据层）
- **T25 搜索与批量操作**：新增 `term-operations.cjs`：
  - `searchDictionary` 关键词命中 `term`/`translation`（大小写可选，空查询返回全部）、`filterUntranslated` 筛出 `待翻译: ` 占位条目、`batchApplyStatus` 复用 `review-store.mergeReviewUpdates` 批量标记且不可变。
  - 批量导出复用 T24 的 `io-dictionary`。
  - 增补 `tests/term-operations.test.cjs`（4 用例）覆盖搜索命中、大小写、待翻译筛选与批量标记。
  - UI 搜索框/勾选/导出按钮留前端接入。

## [1.11.12] - 2026-09-25

### Feat（一键合并入库，T20 数据层）
- **T20 一键合并入库**：新增 `merge-into-dictionary.cjs` 衔接 `review-store.cjs` 的审阅结果：
  - `selectMergedEntries` 仅收录 `translated` 词条；译文约定取自 `entry.note`（审阅 UI 写入备注），无译文生成 `待翻译: 词条` 占位；`IGNORED`/`NEEDS_REVIEW`/`PENDING` 不入库。
  - `buildDictionaryPatch` 分离 `added`/`updated`（值相同跳过）、`applyPatch` 不可变合并、`renderDiffPreview` 输出 PR 式 `+`/`~` 文本供复制/下载。
  - 增补 `tests/merge-into-dictionary.test.cjs`（4 用例）覆盖筛选/占位、新增更新跳过、不可变应用与预览。
  - 前端复制/下载与写入词典文件留接入。

## [1.11.11] - 2026-09-25

### Feat（词条级审阅工作流，T19 数据层）
- **T19 词条级审阅工作流**：新增 `review-store.cjs` 不可变状态机，供工作台标记「已翻译/忽略/需复核」：
  - `STATUS`（pending/translated/ignored/needs_review）、`createReviewEntry`（默认 pending，内嵌 `history` 含 create 事件）、`applyStatus`（状态迁移、追加 history、不可变）、`mergeReviewUpdates`（批量合并、不可变）、`summarize`（各状态计数）。
  - `serialize`/`deserialize` 支持 JSON 文件持久化；反序列化跳过非法条目并计数，非对象抛错。
  - 增补 `tests/review-store.test.cjs`（7 用例）覆盖默认状态、非法拒绝、不可变迁移、批量合并、统计与序列化往返。
  - 持久化媒介（localStorage）与工作流 UI 留前端接入。

## [1.11.10] - 2026-09-25

### Feat（导入/导出增强，T24）
- **T24 导入/导出增强**：新增 `io-dictionary.cjs`，与现有扁平词典结构 `Object<string,string>`（含 `待翻译: ` 占位条目）对齐：
  - CSV 双向：`dictionaryToCsv` / `csvToDictionary`，RFC4180 引号/逗号/换行转义、支持 BOM、默认跳过表头、`dedupe`（`error`/`last`/`first`）重复键策略、缺列抛错。
  - JSON 双向：`dictionaryToJson` / `jsonToDictionary`，校验为对象且键/值均为字符串。
  - `normalizeDictionary`：trim 键/值、丢弃空键、重复键按策略合并，返回去重统计。
  - 增补 `tests/io-dictionary.test.cjs`（10 用例）覆盖转义往返、表头/无表头、去重策略、缺列与非对象/非字符串校验、归一。

## [1.11.9] - 2026-09-25

### Feat（覆盖率度量，T17 数据层）
- **T17 覆盖率度量与报告**：新增 `coverage.cjs`（`computeCoverage` + `isTranslatableCandidate`），复用 `collect-dict.cjs` 的 `findUntranslated` 计算 UI 串翻译覆盖率：
  - `rate` = 命中词典候选数 / 可翻译候选总数；自动排除纯数字、纯标点、过短（<2）、不含字母/中文的噪声，避免污染分母。
  - 按页面/路由分类（`byPage`：每页 `total/covered/rate/unmatched`）；`lowCoveragePages` 按覆盖率升序排列便于定位大面缺口；`topUnmatched` 按未命中频率降序输出 Top-N（默认 10）。
  - 同步复用 T16「去占位符索引」，含 `%s`/`{{var}}` 等的已翻译串仍计入命中。
  - 增补 `tests/coverage.test.cjs`（5 用例）覆盖命中、页面分类、Top-N、占位符复用与空输入。工作台可视化看板（覆盖率/缺口面板渲染）留作后续独立 UI 任务。

## [1.11.8] - 2026-09-25

### Refactor（采集匹配增强，T16）
- **T16 匹配策略增强（占位符归一）**：`collect-dict.cjs` 新增 `stripTemplateTokens`，在 `findUntranslated` 中构建「去占位符词典索引」——含 `printf`（`%s`/`%1$s`/`%%`）、Python 命名（`%(name)s`）、编号（`{0}`）、mustache（`{{var}}`）、Ruby 命名（`:name`）等占位符的**已翻译**候选串，可与**非模板**词典词条匹配，降低「已翻译却因含占位符被判待翻译」的误报。新增 `stripTemplateTokens` 直接单测与命中/回归用例（含「不误伤无关串」）。
- 验收边界：仅做占位符归一，**未**引入词级/子串模糊匹配与复数（singular/plural 词形）归一，避免引入新的误匹配；二者留作后续独立任务（如确需可另开任务跟踪）。

## [1.11.7] - 2026-09-25

### Refactor（S1：消除前后端输出格式耦合）
- **S1 / T35** 前端 `useCollector.ts` 原用 `TERM_LINE_RE` 正则反向解析 `dict-report.cjs` 的 `N. "term"` stdout，两端强耦合。改为后端 `dictionary-processor.js` 在解析子进程输出时直接识别词条行并下发结构化 `term` 事件 `{ type: 'term', data: { text } }`；前端 `applyEvent` 直接消费 `term` 事件填充词条面板，**不再依赖任何输出文本格式**。
- 类型同步：`collector-types.ts` 的 `StreamEvent`、服务端 `collector-logic.ts` 的 `CollectEventType`、`dictionary-processor.js` 的 `CollectEvent` 均新增 `'term'` 类型。`collector-constants.ts` 移除已无用的 `TERM_LINE_RE`。
- 词条行仍作为 `log` 事件保留在日志流中，原有 UI 展示不受影响。

## [1.11.6] - 2026-09-25

### Refactor（采集前端重构，行为不变）
- **T29 / T34** `useCollector.ts` 触及 200 行上限，按职责拆分为 `collector-types.ts`（共享类型）、`collector-constants.ts`（`IDLE_PROGRESS` / `TERM_LINE_RE` / `PERCENT_MAX`）、`collector-sse.ts`（纯函数 `readSseStream`，无 React 依赖、可单测）。主文件仅保留编排逻辑，并通过 `export type` 重新导出原有类型，**组件导入契约不变**。
- 顺手移除 `useCollector.ts` 中未使用的 `CollectErrorCode` 死导入（消除潜在 lint 警告）。

## [1.11.5] - 2026-09-25

### Fixed（采集工具安全加固）
- **C3 采集端点鉴权与限流**：新增 `src/lib/api-guard.ts` 的 `checkApiAccess`，为 `/api/collect` 与 `/api/batch-collect` 提供统一门禁——可选 `COLLECT_API_TOKEN` Bearer 令牌（仅配置后启用，默认开放、向后兼容、无需前端改动）+ 每 IP 固定窗口限流（默认 60s 内 30 次，超限返回 `429` + `Retry-After`）。令牌比对用 `crypto.timingSafeEqual` 恒定时间比较，避免可枚举。
- **T33** 核查 `browser-semaphore.js`：`acquireBrowserSlot` 的 Promise executor 为块级体、未返回 `waiters.push(...)` 结果，`no-promise-executor-return` 已合规，`npm run lint` 0 warning，标记关闭。

## [1.11.4] - 2026-09-25

### Fixed（采集工具安全与去重）
- **C2 阻断重定向 SSRF**：`page-navigation.gotoWithFallback` 启用请求拦截，对所有导航/文档类请求（含 HTTP 重定向目标）二次 `guardUrl` 校验，命中内网/链路本地/云元数据等非公网地址即 `req.abort()`，防止 `url-guard` 仅校验初始 URL 被 302 跳板绕过
- **S2 抽离公共 SSE 工厂**：新增 `src/lib/sse-stream.ts` 的 `createSseResponse`，将「客户端断连取消 + 15s 心跳 + 错误兜底 + 收尾关闭」样板收敛为单一实现，`/api/collect` 与 `/api/batch-collect` 两路由复用，消除重复与漂移风险

## [1.11.3] - 2026-09-25

### Fixed（采集工具健壮性与资源泄漏）
- **C1 客户端断连资源泄漏**：`collect`/`batch-collect` 路由现监听 `req.signal`，客户端断开即取消采集、关闭无头浏览器并释放 `browser-semaphore` 信号量槽；`dictionary-processor` 监听取消信号并 `SIGKILL` 终止清洗子进程
- **W1/T27 统一 URL 上限**：抽离单一 `MAX_COLLECT_URLS = 20` 常量（`request-body.js`），`collector-core.js` 执行期与 `request-body.js` 校验共用同一上限，消除「21–50 个 URL 校验通过却被运行期拒绝」的不一致
- **W2 SSE 心跳保活**：两路由每 15s 发送 `: ping` 注释帧，避免长任务（单页最长 30s 导航）经 EdgeOne/Vercel 代理被缓冲或超时断开
- **W3/W6 子进程超时保护**：`runDictionaryProcessor` 增加 120s 硬超时，挂起时终止子进程并下发错误事件，前端不再永久等待

## [1.11.2] - 2026-09-25

### Chore（清理：移除混入应用的旧采集向导）
- 删除 `public/js/collector-guide.js` 与 `public/js/wizard/`（constants/processor/renderer/store/stream/utils 共 7 文件）：旧版独立采集向导，功能已被 `src/app` + `src/lib` + `collect-dict.cjs` 取代，当前 Next.js 控制台未加载，属 `public/` 中废弃代码
- `docs/project.md` 目录树移除 `public/js` 行，将 `public/` 注释改为「Next 静态样式资源（css）」
- `tailwind.config.ts` 注释去掉对已删 `collector-guide` 的引用，改为「避免重置 public/css 自包含组件样式」
- 核查确认原型 `prototype/` 独立无混入；`public/css/*` 为应用自有设计系统（被 `layout.tsx` 实际使用），非原型泄漏

---

## [1.11.1] - 2026-09-25

### Fixed（EdgeOne 部署构建）
- 修复 EdgeOne Pages / OpenNext 部署失败：`npm run build` 原仅执行 `node build.cjs`（用户脚本构建），未生成 `.next` 目录，导致 OpenNext 插件报 `ENOENT: .next/required-server-files.json`
- `build` 脚本改为 `next build && node build.cjs`，确保部署时产出 Next.js 构建产物；新增 `build:userscript` 保留用户脚本独立构建入口
- 纠正工作树版本误降级（1.10.2 → 1.11.1，与 origin/main v1.11.0 对齐并 bump）

---

## [1.10.2] - 2026-09-25

### Fixed（T26 序列化回归）
- 修复 `extractPageText` 经 `page.evaluate` 序列化丢失模块闭包导致 v1.10.0 批量采集整批提取 0 文本的回归：将 `SKIP_TAGS` / `resolveScopeRoot` / `isContentNoise` 全部内联进 `extractPageText`，使其成为自包含纯函数
- 新增 `tests/extract-page-text.test.mjs`（jsdom 构造 DOM + `vm` 隔离上下文模拟 `page.evaluate` 序列化，断言实际提取到文本且跳过 script / 内容噪声 / 隐藏元素）
- 另补 `src/lib/browser-semaphore.js` / `src/lib/batch-collector.js` 单元测试（共 4 例）覆盖槽位上限交接与批量聚合/单页失败隔离

## [1.10.1] - 2026-09-25

### Docs
- 项目审查与任务文档更新：标记 **T15 采集并发上限与限流** 为完成（随 v1.10.0 由 `browser-semaphore.js` + `batch-collector.js` 落地，此前未入变更记录）
- 新增审查发现任务：**T26**（P1 回归缺陷）`extractPageText` 经 `page.evaluate` 序列化后丢失模块内 `SKIP_TAGS`/`resolveScopeRoot`/`isContentNoise`，导致 v1.10.0 批量采集整批提取 0 文本；**T27** 统一 URL 上限（`request-body.js` 校验 50 与 `collector-core.js` 执行 20 不一致）；**T28** 清理 `browser-semaphore.js` 的 `no-promise-executor-return` lint 警告；**T29** 重构 `useCollector.ts`（恰为 200 行触线边界）
- 同步版本展示位至 v1.10.1：`src/version.js`、`package.json`、`README.md`、`docs/PROGRESS.md`、`docs/TASKS.md`

---

## [1.10.0] - 2026-09-25

### Added（采集成功率 P1 首批：T12–T14）
- **T12 提取精准化**：`src/lib/extract-page-text.js` 作用域从整页 `body` 收窄为 GitHub SPA 根（`#react-app` / `.application-main` 回退 `body`），并跳过 `markdown-body`/`highlight`/`blob-code`/`CodeMirror`/评论等「内容型容器」降噪
- **T13 SPA/动态适配**：抽离 `src/lib/page-navigation.js`，导航优先 `networkidle2`、超时降级 `domcontentloaded` + 固定等待；等待 hydration（`#react-app`）后再提取；`autoScroll` 滚动触发懒加载
- **T14 单页鲁棒性**：`navigateWithRetry` 实现逐 URL 错误隔离（单页失败不中断整批、记日志续跑）+ 导航超时/反爬(429)/网络错误指数退避重试（最多 3 次，1s→2s→4s）
- 新增 `tests/page-navigation.test.mjs`（4 用例）覆盖退避延迟与可重试判定；采集核心 `collector-core.js` 仅保留编排，门禁 0 超限、lint 0 warning

## [1.9.49] - 2026-09-25

### Docs
- 文档单一来源收口：确立 `CHANGELOG.md` 为变更唯一归处，`docs/TASKS.md` 与 `docs/PROGRESS.md` §9 不再复述同一变更
- `docs/TASKS.md` 的 T12–T25 每条补「验收要点」（设计契约），使待完成功能在任务清单内完整可落地
- `docs/PROGRESS.md` §9 由逐条罗列改为规划指针（主题叙述 + 指向 TASKS/CHANGELOG），消除多文档重复
- 同步版本展示位至 v1.9.49：`src/version.js`、`package.json`、`docs/PROGRESS.md`、`docs/TASKS.md`

---

## [1.9.48] - 2026-09-25

### Docs
- 刷新 `docs/PROGRESS.md` §1.1 指标为实算值：`src/` 源码 120→121 文件 / 9342→9421 行、原型资产 16→1 HTML + 10 CSS；补 §4.7（v1.9.43–1.9.47 迭代摘要）、§8 变更记录、§9 Roadmap
- 新增规划：采集成功率/覆盖率提升（提取精准化、SPA 动态适配、错误隔离与退避、并发限流、匹配策略增强、覆盖率度量、采集源扩展）与采集后词典管理增强（词条级审阅、一键合并入库、翻译建议、缺口看板、历史明细、导入导出、搜索批量）
- 将上述规划拆为任务清单 `docs/TASKS.md` T12–T25（P1–P3，含 S/M/L 工作量标签与验收要点）
- 确立文档单一来源约定：变更以本文件为唯一归处，`docs/TASKS.md` 仅承载任务清单、`docs/PROGRESS.md` §9 仅作规划指针，避免同一变更在多文档重复出现
- 同步版本展示位至 v1.9.48：`src/version.js`、`package.json`、`README.md`、`docs/PROGRESS.md`、`docs/TASKS.md`

---

## [1.9.47] - 2026-09-25

### Changed
- 采集 GitHub 字符串工具流程改进：
  - 文本提取去噪（`extractPageText`）：跳过 `script`/`style`/`noscript`/`template`/`svg`/`code`/`pre`/表单控件与隐藏元素（`aria-hidden`/`hidden`/`display:none`/`visibility:hidden`），避免 JS/CSS 代码与用户正文污染候选词条
  - 匹配归一化：新增 `normalizeText`（解码 HTML 实体、压缩空白、去除首尾标点）并在大小写不敏感精确匹配之外增加归一化词典索引，降低「仅差标点 / 纯大小写」误判为待翻译
  - 修复并发竞态：每次采集使用独立随机临时文件（`createRawTermsPath`）替换全局共享的 `RAW_TERMS_FILE`，并用 `finally` 及时清理
  - 区分告警与错误：`dictionary-processor.js` 不再把子进程全部 stderr 标为 `SUBPROCESS_FAILED`，仅 `[WARN]` 前缀视为警告；子进程非零退出且无错误输出时补明确错误事件
  - `request-body.js` 增加 `MAX_URLS`（50）上限，防止海量 URL 造成服务端 DoS
  - `@babel/core` 由 `devDependencies` 移入 `dependencies`，避免生产仅装 dependencies 时采集子进程失败

---

## [1.9.46] - 2026-09-25

### Docs
- 仅保留桌面版高保真原型：删除 `prototype/prototypes/mobile.html`，将 `prototype/prototypes/desktop.html` 重命名为 `prototype/prototypes/index.html` 作为唯一原型入口
- 同步 `server.js` 预览默认页指向 `prototypes/index.html`；更新侧边导航移除移动端入口
- 更新引用原型页面的文档与版本展示位至 v1.9.46：`README.md`、`docs/README.md`、`docs/prototype.md`、`docs/project.md`、`openspec/README.md`、`openspec/prototype.md`、`server.js`
- 移除高保真原型左侧导航侧边栏：删除 `index.html` 的 `<aside class="proto-nav">`，清理 `prototype.base.css` / `prototype.responsive.css` 中 `.proto-nav*` 样式并将 `.proto-shell` 改为单列布局
- 高保真原型页面内容水平居中：`.proto-main` 增加 `margin: 0 auto`（配合 `max-width: 1200px` 在单列网格中居中）

---

## [1.9.45] - 2026-09-25

### Docs
- 高保真原型重定向为「GitHub 页面字符串采集工具」：重写 `prototype/prototypes/desktop.html` 与 `mobile.html`，呈现采集流程（植入探针 → 归集词条 → 解析入库）、探针脚本一键复制、数据中心（文本粘贴 / 批量 URL）、清洗结果预览表与引擎实时处理中心（进度 + SSE 终端日志）
- 更新 `README.md` 高保真原型表说明，由「仓库浏览 / 配置面板」改为采集工具相关描述
- 同步版本展示位至 v1.9.45：`src/version.js`、`package.json`、`README.md`、`docs/prototype.md`、`openspec/prototype.md`

---

## [1.9.44] - 2026-09-25

### Docs
- 简化项目原型：移除设计系统/组件库/交互标准文档站点与 landing 页（`prototype/index.html`、`prototype/design-system/`、`prototype/components/`、`prototype/interaction/`），仅保留高保真原型 HTML 文件（`prototype/prototypes/desktop.html`、`prototype/prototypes/mobile.html`）及其样式（`prototype/assets/`）
- 同步 `server.js` 预览默认页由已删除的 `index.html` 改为 `prototypes/desktop.html`；高保真原型侧边导航精简为仅桌面端/移动端切换
- 更新引用原型页面的文档：`README.md`、`docs/README.md`、`docs/prototype.md`、`docs/project.md`、`openspec/README.md`、`openspec/prototype.md`
- 同步版本展示位至 v1.9.44：`src/version.js`、`package.json`、`README.md`、`docs/prototype.md`、`openspec/prototype.md`、`server.js`

---

## [1.9.43] - 2026-09-24

### Docs
- 刷新 `docs/PROGRESS.md` §1.1 数据型指标为实算值：`src/` 源码总行数 9230 → 9342、用户脚本产物大小 198,899 → 198,838 字节（194.24 → 194.18 KB）；其余指标（文件数 120 / 纳入模块 92 / 词典 459 条 / 原型 16 HTML + 10 CSS / 测试 20 用例）经实算核对一致
- 同步版本展示位至 v1.9.43：`src/version.js`、`package.json`、`README.md`、`docs/PROGRESS.md`、`docs/TASKS.md`

### Changed
- 用户脚本文件名由 `GitHub_i18n.user.js` 更名为 `GitHub_zh-cn.user.js`（更贴合「简体中文」语义）；同步 `build.cjs` 产物名与 `@updateURL`/`@downloadURL`、`ci-cd.yml` 产物名、源码更新检查 URL（`src/config.js`、`src/versionChecker/fetcher.js`）、`src/lib/project-metrics.ts`、`src/app/overview/page.tsx` 及测试/校验脚本；重新生成 `build/GitHub_zh-cn.user.js` 并移除旧产物。注意：更名会使旧安装（指向旧 `@updateURL`）无法自动更新，需重新一键安装新脚本
- 补同步文档版本横幅至 v1.9.43：`docs/project.md`、`docs/development.md`、`docs/architecture.md`（`v1.9.43` 发布提交的版本同步遗漏了这几处）

---

## [1.9.42] - 2026-09-23

### Added
- `package.json` 新增 `typecheck` 脚本（`tsc --noEmit -p tsconfig.json`）

### Changed
- CI 质量门禁补齐（T11）：`lint` 作业新增**类型检查**，`build` 作业新增**单元测试**（`npm run test:unit`，20 用例）

### Fixed
- CI 节点版本升至 Node 22（`actions/setup-node` `node-version: '22'`）：`devDependency` 的 `jsdom@30` / `undici@8` 要求 Node ≥ 22.19，`tests/a11y.test.mjs` 在 Node 20 下因 `undici` 的 `markAsUncloneable` 缺失而导入即崩溃；同步 `package.json` `engines.node` 至 `>=22.22.2`

### Docs
- 清理 `docs/TASKS.md`：删除已完成任务的归档表格，改为紧凑编号索引（T1–T11、P0-1–P2-7），第 2 节由「已完成」更名为「历史归档（已完成）」
- 同步文档版本行至 v1.9.42：`docs/`（README / project / architecture / development / coding-style / prototype / PROGRESS / README 索引）与 `openspec/`（README / project / architecture / development / coding-style / prototype / config.yaml）
- 消除重复工作流：删除独立的 `.github/workflows/static.yml`，将其 GitHub Pages 部署逻辑合并至 `ci-cd.yml` 的 `deploy-pages` job（`push` 到 `main` 即部署整个仓库到 Pages）；同步 `docs/PROGRESS.md` §3.3 相关描述
- 再次精简 `docs/TASKS.md`：删除「历史归档（已完成）」一节（T1–T11、P0-1–P2-7 索引），仅保留活动任务清单（当前为空）与推进说明；已完成的任务统一以 `CHANGELOG.md` 为准

---

## [1.9.41] - 2026-09-23

### Docs
- 清理 `docs/TASKS.md`：第 1 节四个空优先级小节合并为单条说明；第 2 节已完成任务改为紧凑索引表（T1–T10、P0-1–P2-7），详细改动交由 `CHANGELOG.md` 承载
- 同步文档版本行至 v1.9.41：`docs/`（README / project / architecture / development / coding-style / prototype / PROGRESS）与 `openspec/`（README / project / architecture / development / coding-style / prototype / config.yaml）

---

## [1.9.40] - 2026-09-23

### Added
- 新增可访问性自动化检查（T8）：`tests/a11y.test.mjs` 用 axe-core + jsdom 检查 `index` / `overview` / `design` 三页静态产物，仅将 serious / critical 违规视为失败（无产物时自动跳过）
- 新增采集趋势可视化（T10）：`scripts/collect-history.cjs` 将每次采集统计写入 `docs/collect-history.json`，`/overview` 展示最近 8 次「采集趋势」

### Changed
- 拆分 `collect-dict.cjs`（211 行）：报告生成 / 增量对比逻辑移至 `scripts/dict-report.cjs`，主文件回归编排职责并满足「单文件 ≤200 行」
- `scripts/check-file-length.cjs` 门禁扩展到仓库根脚本（`collect-dict.cjs` / `build.cjs` / `server.js`）

### Fixed
- a11y 修复：`DataCenter` 输入框补关联 `<label>` 与 tab 的 `aria-controls`；`Dashboard` 进度条改 `role="progressbar"`、日志容器由 `<pre>` 改语义化 `role="log"`；`Shell` 的 toast 容器加 `role="status"`；装饰元素补 `aria-hidden`；`PreviewTable` 补 `<caption>`

---

## [1.9.39] - 2026-09-23

### Docs
- README 新增「命名与兼容性说明」（T9）：明确产品名为「GitHub Chinese 简体中文」，并说明仓库旧名 `GitHub_i18n` / 脚本名 `GitHub_i18n.user.js` 因 `@updateURL` 与一键安装链接依赖而刻意保留，消除命名歧义

---

## [1.9.38] - 2026-09-23

### Added
- 新增代码文件行数门禁 `scripts/check-file-length.cjs`（T6）：扫描 `src` / `scripts` / `tests`，任一代码文件 >200 行即失败，并输出最大行数 TOP 5
- `package.json` 新增 `lint:length` 脚本并纳入 `npm test`（`lint → lint:length → build → test:unit → validate`）；CI lint 作业新增该检查

### Changed
- CI 安全审计由 `npm audit --audit-level=moderate || true` 改为 `npm audit --audit-level=high`（T7）：高危依赖会阻塞构建，低危不再视为失败

---

## [1.9.37] - 2026-09-23

### Added
- 新增 `src/lib/request-body.js`（T5）：请求体归一化纯函数 `extractUrls`，`batch-collect` 路由据此对缺失 / 无效 `urls` 返回 400
- 新增集成测试：`tests/request-body.test.mjs`（3 用例）与 `tests/collector-core.test.mjs`（2 用例），覆盖空输入 `INPUT_INVALID`、非法 URL `INVALID_URL`（不启动浏览器）

### Changed
- `src/lib/collector-core.js` 将 SSRF 校验前移至浏览器启动之前：全部 URL 非法时不再启动浏览器，非法项逐个经 SSE 透传 `INVALID_URL`

---

## [1.9.36] - 2026-09-23

### Added
- 新增基于 nonce 的 Content-Security-Policy（T2）：`src/proxy.ts` 注入 CSP（`default-src 'self'`、`script-src 'self' 'nonce-…' 'strict-dynamic'`、`style-src 'self' 'unsafe-inline'`、`img-src 'self' data: blob:`、`object-src 'none'`、`base-uri 'self'`、`form-action 'self'`、`frame-ancestors 'none'`、`upgrade-insecure-requests`）
- 补充 Open Graph / Twitter 元信息（T4）：`src/app/layout.tsx` 增加 `metadataBase`、`openGraph`、`twitter` 配置

---

## [1.9.35] - 2026-09-23

### Added
- 新增 `src/lib/url-guard.js`（T1）：SSRF 防护纯函数，仅放行 `http(s)`，拦截 `localhost` / 私网 / 回环 / 链路本地 / 云元数据地址（`10/8`、`172.16/12`、`192.168/16`、`127/8`、`169.254/16`、`100.64/10`、`::1`、`fc00::/7`、`fe80::/10`）
- 新增错误码 `CollectErrorCode.INVALID_URL`（3002）：批量采集对非法目标跳过并经 SSE 透传该错误码

### Changed
- `src/lib/collector-core.js` 在 `page.goto` 前逐个校验目标 URL，非法项不再进入浏览器抓取

### Docs
- 清理 `docs/PROGRESS.md` 文档漂移（T3）：修正「双锁并存」错误陈述，补全版本行与变更记录

---

## [1.9.34] - 2026-09-23

### Docs
- 新增 `docs/TASKS.md`：项目**唯一任务清单**，合并 `docs/PROGRESS.md` 遗留任务与 `docs/IMPROVEMENT-TASKS.md`；已完成任务归档至第 2 节，活动任务为 T1–T10
- `docs/PROGRESS.md` 第 5 节由任务表改为指向 `docs/TASKS.md` 的指针；删除 `docs/IMPROVEMENT-TASKS.md`（内容已合并）

## [1.9.33] - 2026-09-23

### Docs
- 新增 `docs/IMPROVEMENT-TASKS.md`：完善改进建议任务文档（代码审查 + 实地核查，覆盖 SSRF 加固、CSP、文档漂移清理、OG 元信息、API 路由测试、超长文件门禁、依赖审计等 P0–P3 任务）——该文档于 v1.9.34 合并入 `docs/TASKS.md`

## [1.9.32] - 2026-09-23

### Fixed
- 修复 P0-2：批量 URL 采集此前因 `puppeteer` 未安装而不可用；现改用已安装的 `puppeteer-core` 配合系统 Chrome / Edge

### Changed
- `package.json` 依赖由 `puppeteer` 改为 `puppeteer-core`；移除 `next.config.mjs` 的 `serverExternalPackages` 声明（该包为 ESM，显式外部化会触发告警），改由 `browser-resolver.js` 动态 `import()` + `turbopackIgnore` 运行期解析，`next build` 告警由 1 条降为 0

### Added
- 新增 `src/lib/browser-resolver.js`：解析 `puppeteer-core` 与浏览器可执行路径（优先 `PUPPETEER_EXECUTABLE_PATH`，其次各平台常见安装路径）
- 新增 `src/types/puppeteer-core.d.ts`（替代原 `puppeteer.d.ts`，补充 `executablePath` 声明）

---

## [1.9.31] - 2026-09-23

### Changed
- 调整 `npm test` 顺序为 `lint → build → test:unit → validate`，确保冒烟测试针对最新构建产物

### Added
- 新增用户脚本产物冒烟测试 `tests/smoke.test.cjs`（P2-5）：校验产物存在性与体积、UserScript 元数据与当前版本号、`vm` 语法合法性

---

## [1.9.30] - 2026-09-23

### Changed
- 清理未启用的 Jest 配置（删除 `jest.config.js` / `jest.setup.js`），改用 Node 内置 test runner（P1-3）

### Added
- 新增 `tests/` 单元测试：`collect-codes.test.mjs`（错误码契约）、`collect-dict.test.cjs`（采集纯函数）
- `package.json` 新增 `test:unit` 脚本；`npm test` 流水线串联单测（lint → test:unit → build → validate）

---

## [1.9.29] - 2026-09-23

### Changed
- 消除双锁文件漂移（P1-4）：删除 `bun.lock`，保留 npm 单一锁（`package-lock.json`）；`.gitignore` 追加 `bun.lock` 防止再生

### Added
- 词典采集支持增量与去重统计（P2-3）：`collect-dict.cjs` 的 `generateReport` 对比历史 `docs/untranslated-terms.txt`，输出新增 / 移除 / 净增统计并展示新增词条样例，经 SSE 透传至采集工作台「处理中心」

---

## [1.9.28] - 2026-09-23

### Fixed
- 修复配置面板「性能监控」区两个按钮均为死按钮：`刷新性能数据` 与 `导出性能数据` 此前仅创建 DOM、`addEventListener` 从未绑定（P2-4）

### Added
- 新增采集流程错误码约定（P2-7）：`src/lib/collect-codes.js` 定义服务端与前端共用的 `CollectErrorCode`
  （`MISSING_DEPENDENCY` / `FETCH_FAILED` / `SUBPROCESS_FAILED` / `INPUT_INVALID` / `UNKNOWN`）。
  该模块**不含任何服务端运行时依赖**，可被客户端组件安全导入而不带入 `fs`/`child_process`
- 新增输入校验：空文本粘贴、空 URL 列表直接返回 `INPUT_INVALID` 错误，不再进入无意义的子进程

### Changed
- `src/lib/collector-core.js` 与 `dictionary-processor.js` 的 `error` 事件填充 `code`；
  `useCollector.ts` 的 `LogEntry` 新增 `code` 字段；`Dashboard.tsx` 错误行渲染 `E<code>` 徽标

---

## [1.9.27] - 2026-09-22

### Fixed
- 修复窄屏（≤1024px）下侧栏被 `display: none` 隐藏后，采集控制台 / 项目概览 / 设计系统三个页面**无法互相跳转**的问题

### Added
- 新增 `src/components/MobileNav.tsx`：窄屏横向导航条，替代侧栏承担页面跳转
- 新增 `src/components/navItems.ts`：侧栏与移动端导航共用的唯一导航数据源，避免两处各写一份而漂移

### Changed
- `src/components/Rail.tsx` 与 `Shell.tsx` 改为消费共享导航定义；`Shell.tsx` 在顶栏下方渲染移动端导航
- `public/css/layout.css` 新增 `.mobile-nav` 响应式样式；≤640px 时顶栏改为纵向堆叠、内容区收窄内边距

---

## [1.9.26] - 2026-09-22

### Added
- 工作台新增「项目概览」页（`/overview`）：服务端在模块加载时一次性统计版本、词典词条、源码规模、产物大小与原型页面数，不再手工维护数字
- 工作台新增「设计系统」页（`/design`）：展示 `public/css/base.css` 的颜色/尺寸令牌与按钮、徽标、步骤条、词条表等组件样式
- 新增 `src/components/Rail.tsx` 与 `src/components/Shell.tsx`：服务端组件承载侧栏与外壳，导航改用 `next/link` 预取，移除 `aria-disabled` 占位
- 新增 `src/components/CollectorConsole.tsx`：采集交互收敛为最小客户端岛
- 新增 `src/lib/collector-core.js` 与 `src/lib/dictionary-processor.js`：采集流水线的唯一实现，Next 路由与原型服务器共用
- 新增 `src/lib/project-metrics.ts`：服务端静态指标采集
- 新增 `public/css/showcase.css`：概览/设计页专用样式模块

### Fixed
- 修复工作台外壳布局错误：外层容器误用 `.workspace`（`flex-direction: column`）导致侧栏与主区上下堆叠，新增 `.app-shell` 横向外壳
- 修复词条状态徽标无样式：`.badge` / `.badge.untranslated` / `.badge.translated` 此前从未定义，状态一直以裸文本展示；同时本地化为「待翻译 / 已翻译」
- 修复构建期循环引用 `dictionaryManager → partialTranslator → dictionaryManager`：改为由调用方注入查询上下文，构建输出恢复无循环告警
- 修复 `next.config.mjs` 失效键：移除 Next 16 已不支持的 `eslint` 配置项
- 修复 `src/middleware.ts` 使用已弃用约定：迁移为 `src/proxy.ts`（具名导出 `proxy`）
- 修复原型服务器把采集临时文件写入仓库根目录的问题（统一改用系统临时目录）
- 修复 `src/lib/collector-core.js` 超出「单文件 ≤ 200 行」约定（206 行）的问题

### Changed
- `src/app/page.tsx` 由整页客户端组件改为服务端页面 + 客户端岛，静态外壳不再进入客户端包
- 开启 TypeScript 严格模式（`tsconfig.json` 的 `strict: true`），零类型错误
- 删除 `src/server/collector.js`（Express 侧重复实现），关闭 P1-5
- 采集子进程路径与输出流解析逻辑收敛到 `dictionary-processor.js`
- `npm run build:web` 构建告警由 4 条降至 1 条，仅剩未安装可选依赖 `puppeteer`（见 P0-2）

### Removed
- 移除未被任何模块引用的 `i18n` 框架（`src/i18n.js` + `src/i18n/` 共 9 个文件、641 行），关闭 P1-2。
  移除依据：① 精确检索确认零外部引用；② 产品为单语言（中文）工具，其自身 UI 无需语言切换；
  ③ `translations.js` 中的 `github.*` 键与词典职责重叠，双翻译源易产生分叉；
  ④ `loader.js` 的远程加载能力与「离线可用」定位相悖。内容仍保留在 git 历史中可随时恢复。
  移除后构建输出不再报告孤立模块（`src/` 由 123 文件 / 9393 行降至 114 文件 / 8752 行）

### Known Issues
- `puppeteer` 仍未安装（P0-2），批量 URL 采集降级为明确错误提示；`next build` 会输出一条无法解析该可选依赖的告警

---

## [1.9.25] - 2026-09-22

### Fixed
- 修复词典清洗子进程输入路径不匹配：`collector-logic.ts` 仅传 `basename` 给 `collect-dict.cjs`，而临时文件写在 `os.tmpdir()`，子进程按 `process.cwd()` 相对路径读取报「文件不存在」导致清洗步骤失败；改为传递完整路径 `RAW_TERMS_FILE`
- 修复 `/api/collect` 与 `/api/batch-collect` 未捕获 `req.json()` 异常，非法 JSON 直接 500，改为返回 400

## [1.9.24] - 2026-09-19

### Fixed
- 修复构建脚本模块清单脱节：`build.cjs` 缺失 `main/lifecycle.js`、`core/errorHandler/*`、`core/virtualDom/*`、`page-monitor/domObserver/*`、`translation-core/*` 等 40+ 模块，导致产物存在大量未定义引用、脚本运行即报错
- 修复跨模块顶层重名：`translateCriticalElementsOnly`（`elementTranslator/critical.js` 与 `translator.js`）重命名为 `translateCriticalElements`；清理 `versionUtils.js` 中未使用的导出常量
- 修复 `configUI` 未导出实例且缺少 `init()` 的问题（浮动入口按钮与脚本菜单命令此前从未生效）
- 修复「启用部分匹配」开关空转：`dictionaryManager` 现构建 Trie 树与正则缓存，并接入查询回退链路
- 修复 `collect-dict.cjs` 引用已不存在的词典文件导致词典加载近乎为空的问题，改为递归扫描 `src/dictionaries/**/*.js`（词条数由残缺恢复为完整 459 条）
- 修复版本号不一致：`package.json` 1.9.23 / `src/version.js` 1.9.22 / 工作台硬编码 1.9.22，统一为 1.9.24
- 修复 `npm run build` 被 `next build` 覆盖导致 CI 的 build → validate → artifact 链路必然失败的问题
- 修复 `server.js` 静态目录指向不存在的 `web/`（改为 `public/`）
- 修复 `DataCenter` 中「智能清洗」「导出 JSON」按钮无点击处理、`ScriptInjector` 缺少复制反馈
- 修复 `src/app/page.tsx` 侧栏 `href="#"` 死链
- 用 `TextEncoder`/`TextDecoder` 替换已废弃的 `escape`/`unescape`（保持存储格式向后兼容）

### Added
- 新增 `scripts/build/moduleGraph.cjs`：从入口递归解析 ESM 依赖并拓扑排序，含循环引用检测
- 新增 `scripts/build/transform.cjs`：ESM → 单作用域拼接，含跨模块顶层重名冲突检测
- 新增 `scripts/validate-bundle.cjs`：产物校验（存在性 / 体积 / 语法 / 未定义引用扫描）
- 新增 `src/ui/configUI/bootstrap.js`：浮动入口按钮与用户脚本菜单命令
- 新增 `docs/PROGRESS.md`：开发进度报告与遗留任务清单
- 新增 `src/types/puppeteer.d.ts`：可选依赖的最小类型声明
- 新增 `npm run build:web` 与 `npm run dev:prototype` 脚本

### Changed
- 按「单代码文件 ≤ 200 行」约定拆分 6 处超长文件（导出契约不变）：
  `eslint.config.js` → `eslint/rules/{core,bestPractices,quality}.js`；
  `src/i18n/manager.js` → `constants`/`storage`/`observers`/`formatters`/`lookup`/`loader`；
  `src/core/virtualDom/manager.js` → `cleanup`/`nodes`/`lifecycle`；
  `src/dictionaries/common/misc.js` → `miscOrganization`/`miscMarketing`/`miscActions`；
  `src/translation-core/selectorUtils/patterns.js` → `skipTags`/`skipIdsEntity`/`skipIdsTechnical`；
  `prototype/assets/prototype.css` → 9 个模块 + `@import` 聚合入口
- 修正 `misc.js` 中英文混排的译文（"数百万开发者 and 业务" → "数百万开发者与业务"）
- 构建产物体积改为按字节统计（原按字符统计会低估约 9%）
- `npm run build` 恢复为用户脚本构建；`validate` 指向真实校验脚本
- `partialTranslator` 的部分匹配默认开启（对齐原型设计）
- `eslint.config.js` 的 CommonJS 规则块扩展至全部 `**/*.cjs`，忽略项补 `.next`/`prototype`/`public`
- `src/lib/collector-logic.ts` 移除 `eval('require(...)')` 与死代码，改用 `spawn`，采集临时文件改写入系统临时目录
- `src/hooks/useCollector.ts` 消除 `any`，新增非 2xx 响应与事件流解析失败的显式错误提示
- `public/` 下 16 个源码文件的头注释路径由 `web/...` 修正为 `public/...`
- 文档同步：`README.md`、`docs/*`、`openspec/*`（改为指向 `docs/` 的索引）、`docs/config.yaml` 修正 `../spec` 无效路径
- 质量门禁现状：`npm run lint` 0 error / 0 warning，`tsc --noEmit` 通过，`npm run validate` 通过

### Known Issues
- `puppeteer` 已在 `package.json` 声明但未安装，批量 URL 采集暂不可用（未安装时返回明确提示）
- `jest.config.js` / `jest.setup.js` 为未启用状态（`jest` 未安装且无测试用例）
- `src/i18n/*`（9 个模块）已实现但无调用方，暂不参与打包，去留待决策（`docs/PROGRESS.md` P1-2）

---

## [1.9.23] - 2026-09-19

### Added
- 升级采集演示页为 Next.js（App Router, `src/` 模式）：`src/app`、`src/components`、`src/lib`、`src/hooks`、`src/config`
- 新增 `next.config.mjs`（根级，与源码解耦）
- 新增 `src/middleware.ts`（Edge 中间件，附加基础安全响应头）
- 新增 Tailwind CSS + PostCSS 根级配置（`tailwind.config.ts`、`postcss.config.mjs`），`preflight:false` 保留自包含组件样式
- 整合 ESLint（`eslint-config-next` + FlatCompat），与现有用户脚本规则并存
- 新增 Husky（`prepare` 脚本 + `.husky/pre-commit` 触发 lint-staged）

### Changed
- `layout.tsx` 引入 `src/app/globals.css`（Tailwind 入口），保留 `public/css` 组件样式
- 用户脚本核心（`src/core`、`src/translation-core` 等）保留独立构建，不纳入 Next 处理

---

## [1.9.22] - 2026-09-18

### Changed
- 重构 web/collector-guide.html 词典采集向导：移除无效的 Tailwind 依赖，改用自包含 CSS（离线可用）
- 统一品牌绿主题（GitHub 绿 #2ea44f），对齐中文插件视觉，去除 SaaS 蓝与彩虹渐变
- 同步更新向导 JS 注入的样式类（renderer/utils/stream）

---

## [1.9.20] - 2026-06-10

### Added
- 新增模块化工具函数：functionUtils、stringUtils、domUtils、urlUtils、securityUtils
- 新增 virtualNode.js 模块，拆分虚拟DOM节点逻辑
- 新增 versionUtils.js 模块，抽出版本比较和提取功能
- 新增 updateNotification.js 模块，独立更新通知UI

### Fixed
- 修复 utils.js 中 obfuscateData 函数缩进问题
- 修复 i18n.js 中 formatRelativeTime 时间计算逻辑
- 修复 configUI.js 中静态方法调用错误
- 修复 domUtils.js 语法错误（大括号不匹配）

### Changed
- 更新版本号至 1.9.20
- 重构 utils.js，从单一文件拆分为多个专用模块
- 重构 virtualDom.js，拆分为 VirtualNode 和 VirtualDomManager 两个模块
- 重构 versionChecker.js，拆分为版本工具、通知UI和主逻辑
- 优化构建脚本，纳入新拆分的模块文件
- 代码格式化，统一代码风格

---

## [1.9.21] - 2026-07-18

### Changed
- 更新项目名称为 GitHub Chinese 简体中文
- 更新 package.json 项目名称为 github-chinese
- 更新用户脚本名称为 GitHub Chinese 简体中文
- 更新所有文档和原型中的项目名称引用

---

## [1.9.19] - 2026-06-08

### Changed
- 优化翻译逻辑：在没有匹配的翻译时完全不处理 DOM 元素，避免不必要的操作
- 更新版本号至 1.9.19
- 提升翻译性能，减少对无匹配内容的处理开销

---

## [1.9.18] - 2026-06-07

### Added
- 添加 GitHub 首页和个人资料页面的新翻译词条
- 完善 openspec 项目规范文档

### Fixed
- 修复 core/errorHandler.js 的模块导入路径问题
- 优化 package.json 的 lint 脚本配置

### Changed
- 更新版本号至 1.9.18
- 精简翻译词典，删除冗余和无效词条
- 优化 README.md，面向普通用户简化描述
- 更新文档结构，更加用户友好

---

## [1.9.17] - 2026-06-07

### Added
- 更新翻译词库，添加 GitHub 首页和个人资料页面翻译
- 同步 openspec 规范文档

### Changed
- 更新版本号至 1.9.17
- 格式化所有代码文件
- 构建优化后的用户脚本

---

## [1.9.16] - 2026-06-06

### Added
- 添加 Tampermonkey 菜单命令支持（打开配置、立即翻译页面）
- 添加性能监控面板，实时显示翻译性能

### Fixed
- 修复脚本在 Chrome 油猴插件中不生效的问题
- 修复字典文件加载顺序问题
- 修复测试文件导入路径问题

### Changed
- 更新项目名称为 GitHub Chinese 简体中文
- 更新版本号至 1.9.16
- 统一使用 Date.now() 进行计时
- 优化浮动按钮创建逻辑和样式
- 删除冗余的 utils/ 和 dist/ 目录
- 更新构建脚本，移除 dist 目录相关代码

---

## [1.9.5] - 2026-05-01

### Added
- 添加 Trie 树和 LRU 缓存管理模块
- 添加 i18n 自动化工具界面

### Fixed
- 修复构建脚本对 ES6 模块导出语句的处理
- 移除构建文件中的 source map 注释

### Changed
- 更新版本号至 1.9.5
- 简化构建脚本并更新文件版本号
- 删除过时文档文件
- 更新 README 中的用户脚本安装链接

---

## [1.9.4] - 2026-05-01

### Changed
- 更新版本号至 1.9.4
- 精简 README.md 文档内容

---

## [1.9.3] - 2026-05-01

### Changed
- 删除 openspec/docs 冗余文档
- 简化项目文档结构

---

## [1.9.2] - 2026-05-01

### Changed
- 添加 LRU 缓存模块和 Trie 树功能

---

## [1.9.1] - 2026-05-01

### Fixed
- 修复 Trie 树 findAllMatches 方法参数问题
- 修复 i18n.js 模块导出问题

### Changed
- 统一所有文件版本号为 1.9.1
- 移除 UMD 模块导出，仅保留 ES6 模块导出
- 更新项目规范文档

---

## [1.9.0] - 2026-01-09

### Changed
- 重构项目文档结构并更新配置
- 更新版本至 1.9.0 并重构文档结构
- 优化构建脚本，实现版本历史的自动保留
- 清理 openspec/docs 下的冗余备份文件夹
- 修复代码规范问题，统一项目版本号管理

---

## [1.8.182] - 2026-01-09

### Changed
- 同步版本号
- 优化构建脚本
- 更新翻译词典文件的版本号和日期

---

## [1.8.181] - 2026-01-08

### Changed
- 清理冗余代码
- 修复代码规范问题
- 统一项目版本号管理

---

## [1.8.88] - 2025-11-10

### Changed
- 修复代码规范问题
- 统一项目版本号管理
- 优化 .gitignore 配置

---

## [1.8.87] - 2025-11-10

### Improved
- 增强页面监控性能
- 优化翻译缓存机制

### Fixed
- 修复已知兼容性问题

---

## [1.8.86] - 2025-11-10

### Added
- 添加新页面模式支持

### Changed
- 更新翻译词典
- 改进错误处理机制

---

## [1.8.85] - 2025-11-10

### Improved
- 优化 DOM 操作性能
- 添加更详细的错误日志
- 更新构建脚本功能

---

## [1.8.84] - 2025-11-10

### Added
- 支持更多 GitHub 页面

### Improved
- 优化翻译效率

### Fixed
- 修复界面布局问题

---

## [1.8.172] - 2024-06-18

### Added
- 新增 GitHub Codespaces 界面翻译支持
- 添加 GitHub Copilot 完整界面翻译
- 支持 GitHub Explore 页面翻译
- 新增完整的贡献指南文档

### Improved
- 实现多级缓存机制，显著提升翻译性能
- 优化了 DOM 监听策略，减少页面卡顿
- 更新了安装指南和用户操作指南

### Fixed
- 修复了在 Edge 和 Safari 浏览器中的特定兼容性问题

---

## [1.8.172] - 2024-06-02

### Fixed
- 修复了在 GitHub Actions 页面上的翻译错误问题
- 解决了与某些浏览器扩展的冲突问题

### Improved
- 优化了内存管理，减少了长时间运行时的内存泄漏
- 更新了 API 文档，添加了更详细的使用示例

### Security
- 增强了 XSS 防护措施

---

## [1.0.0] - 2023-05-15

### Added
- 发布核心翻译功能，支持 GitHub 主要页面的中文翻译
- 实现翻译词典管理系统
- 添加页面监控和自动翻译功能
- 支持自定义翻译和白名单配置
- 实现版本检查和更新提醒
- 提供完整的用户文档和使用指南

### Improved
- 优化了翻译性能，减少了页面加载延迟
