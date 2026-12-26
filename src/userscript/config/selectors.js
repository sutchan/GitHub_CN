/**
 * 选择器与页面匹配模式配置
 * @file src/userscript/config/selectors.js
 */

export const selectorsConfig = {
  primary: [
    'h1, h2, h3, h4, h5, h6',
    'p, span, a, button',
    'label, strong, em',
    'li, td, th, option',
    // 设置页等表单/说明列表：定义列表与 details 摘要标题
    'dt, dd, legend, summary',
    // 仓库卡片的元信息行（div.f6 内含「Updated <relative-time>」等），不是 span/p 包裹
    'div.f6',
    // GitHub 的相对时间组件：「Updated <relative-time>Dec 8, 2026</relative-time>」
    'relative-time',
    // 个人页时区提示自定义元素（<profile-timezone>same time</profile-timezone>）
    'profile-timezone',
    // 表格标题（贡献图等表的 sr-only 读屏说明，如 <caption>Contribution Graph</caption>）
    'caption',
    '.btn, .button',
    '.link, .text',
    '.nav-item, .menu-item',
    // Primer ActionList 标签文本包在内部 div 里（Issues 侧栏：Issues / Assigned to me / …）
    'span[class*="ActionList-ItemLabel"] > div',
    // Primer 新版类名（ActionListItem-label）同样会把标签文案包在 div 里（安全侧栏 Advisories 等）
    'span[class*="ActionListItem-label"] > div',
    // 页面副标题说明（如安全公告页 Subhead 描述整句）
    '.Subhead-description',
    // 状态标签页 Open / Closed 文本包在 a[data-component="Text"] > div 里（issues / pulls / projects）
    'a[data-component="Text"] > div',
    // Pulse 统计卡片文本：`<div class="mt-2"><span>0</span> Active pull requests</div>`
    '.Box-row .mt-2',
    // Issues 列表底部 ProTip 提示容器
    'div[class*="ProTipContainer"]',
    // Pulse 等页面的 Highcharts 无障碍描述区（柱状图/坐标轴/数据表按钮文案）
    'div[id^="highcharts-screen-reader-region"] div',
    // 安全公告详情：CVSS 指标侧栏文案位于裸 div 内（Attack vector / High 等）
    '.js-repository-advisory-details div',
    // 安全公告详情头部：发布时间「published」与作者同处 TableObject 项目
    '.gh-header-meta .TableObject-item',
    // 功能预览等模态对话框：Primer Dialog 内裸 div 标签/描述文案
    'dialog, [role="dialog"], dialog div, [role="dialog"] div',
    // 定价 / Copilot 方案卡片的「包含内容：」小标题（裸 div，位于 summary > h3/h4 内）
    'div[data-testid="PricingOptions__featureListHeading"]',
    // Highcharts 可见坐标轴标题（SVG <text>，如 Pulse 图表 Y 轴「Commits」）
    'svg text.highcharts-axis-title',
  ],
  popupMenus: [
    '.dropdown-menu',
    '.menu-dropdown',
    '.context-menu',
    '.notification-popover',
    '.SelectMenu',
    'details-menu',
    '[role="menu"]',
  ],
};

/**
 * 全局导航容器选择器
 * @description 个人 / 组织页的横向 UnderlineNav（Overview / Repositories / Projects /
 *   Packages / Teams / People / Insights / Settings）挂在全局 header 内，位于 main 与
 *   正文关键区域之外。观察根与增量作用域若只覆盖 main，React 回写英文后这些 tab 得不到
 *   重新翻译。集中维护，供观察器补绑、关键区域收集与关键元素兜底共用。
 */
export const GLOBAL_NAVIGATION_SELECTORS = [
  'header.GlobalNav',
  'header[class*="appHeader"]',
  // 未登录态仓库页的顶部换成营销头（header.HeaderMktg / data-marketing-header），
  // 类名与 appHeader 不同且常挂在 main 之外：不纳入就既不观察、也不进入增量作用域
  'header[data-marketing-header]',
  'header[class*="HeaderMktg"]',
  'nav[aria-label="User"]',
  'nav[aria-label="Organization"]',
  // 仓库页 tab 栏（代码 / 问题 / 拉取请求 / …）：现行 DOM 用 aria-label="Repository"，
  // 类名 prc-components-UnderlineWrapper-* 会随 Primer 版本改名，这里显式锚定 aria-label
  'nav[aria-label="Repository"]',
  'nav[class*="UnderlineNav"]',
  'nav[class*="UnderlineWrapper"]',
];

export const pagePatternsConfig = {
  search: /\/search/,
  repository: /\/[\w-]+\/[\w-]+/,
  issues: /\/[\w-]+\/[\w-]+\/issues/,
  pullRequests: /\/[\w-]+\/[\w-]+\/pull/,
  settings: /\/settings/,
  dashboard: /^\/$/,
  explore: /\/explore/,
  codespaces: /\/codespaces/,
  notifications: /\/notifications/,
  profile: /\/[\w-]+$/,
  organizations: /\/organizations/,
  projects: /\/[\w-]+\/[\w-]+\/projects/,
  wiki: /\/[\w-]+\/[\w-]+\/wiki/,
  actions: /\/[\w-]+\/[\w-]+\/actions/,
  packages: /\/[\w-]+\/[\w-]+\/packages/,
  security: /\/[\w-]+\/[\w-]+\/security/,
  insights: /\/[\w-]+\/[\w-]+\/insights/,
  marketplace: /\/marketplace/,
  topics: /\/topics/,
  stars: /\/stars/,
  trending: /\/trending/,
};
