/**
 * 统计与列表动态文案规则表
 * @file src/userscript/translation-core/patternRulesStats.js
 * @description Insights（Pulse）、Actions、Wiki 等页面的计数与周期类动态文案；
 *   由 patternRules.js 合并进主规则表，匹配逻辑与回填约定保持一致。
 */

/** 英文类数字串：可含千分位逗号 */
const STATS_NUM = '[\\d,]+';

/**
 * Pulse 汇总句：Excluding merges, 1 author has pushed 37 commits to main and ...
 * 数字与单位可能包在相邻的 strong/span 里，DOM 拼接后数字前没有空格
 */
const PULSE_SUMMARY_RE = new RegExp(
  `^Excluding\\s+merges,\\s*(\\d+)\\s+authors?\\s+(?:has|have)\\s+pushed\\s*(${STATS_NUM})\\s+commits?\\s+to\\s+(\\S+)\\s+and\\s*(${STATS_NUM})\\s+commits?\\s+to all branches\\.$`,
  'i',
);

/** 周期时长单位 → 中文 */
const PERIOD_UNITS = {
  day: '天',
  days: '天',
  week: '周',
  weeks: '周',
  month: '个月',
  months: '个月',
  year: '年',
  years: '年',
};

/** 图表类型 / 轴标题的中文映射（Highcharts 无障碍描述） */
const CHART_TYPES = {
  bar: '柱状图',
  line: '折线图',
  area: '面积图',
  pie: '饼图',
  scatter: '散点图',
  column: '柱状图',
};

const CHART_AXIS_LABELS = {
  Commits: '提交',
  Contributions: '贡献',
  Issues: '问题',
  'Pull requests': '拉取请求',
  categories: '分类',
};

/** 图表类型名 → 中文，未收录回退原文 */
function chartTypeName(raw) {
  return CHART_TYPES[String(raw).toLowerCase()] || raw;
}

/** 轴标题 → 中文，未收录回退原文 */
function chartAxisLabel(raw) {
  return CHART_AXIS_LABELS[raw] || raw;
}

export const STATS_PATTERN_RULES = [
  {
    name: 'pulse-summary',
    re: PULSE_SUMMARY_RE,
    build: (m) =>
      `排除合并后，${m[1]} 位作者向 ${m[3]} 推送了 ${m[2]} 次提交，并向所有分支推送了 ${m[4]} 次提交。`,
  },
  {
    name: 'author-count',
    re: new RegExp(`^(${STATS_NUM})\\s+authors?$`, 'i'),
    build: (m) => `${m[1]} 位作者`,
  },
  {
    name: 'chart-point-label',
    re: /^(.+?),\s*([\d,]+)\.\s*(Commits|Contributions|Issues|Pull requests)\.$/i,
    build: (m) => {
      const units = {
        commits: '次提交',
        contributions: '次贡献',
        issues: '个问题',
        'pull requests': '个拉取请求',
      };
      const unit = units[String(m[3]).toLowerCase()];
      return unit ? `${m[1]}，${m[2]} ${unit}。` : null;
    },
  },
  {
    name: 'releases-published-by',
    re: new RegExp(
      `^(${STATS_NUM})\\s+releases?\\s+published\\s+by\\s+(${STATS_NUM})\\s+(?:person|people)$`,
      'i',
    ),
    build: (m) => `由 ${m[2]} 人发布了 ${m[1]} 个发行版本`,
  },
  {
    name: 'file-count',
    re: new RegExp(`^(${STATS_NUM})\\s+files?$`, 'i'),
    build: (m) => `${m[1]} 个文件`,
  },
  {
    name: 'commit-count',
    re: new RegExp(`^(${STATS_NUM})\\s+commits?$`, 'i'),
    build: (m) => `${m[1]} 次提交`,
  },
  {
    name: 'on-branch',
    re: /^On\s+([^,]+),$/i,
    build: (m) => `在 ${m[1]} 上，`,
  },
  {
    name: 'to-branch-and',
    re: /^to\s+(\S+)\s+and$/i,
    build: (m) => `至 ${m[1]}，并`,
  },
  {
    name: 'workflow-run-count',
    re: new RegExp(`^(${STATS_NUM})\\s+workflow run(?:s)?$`, 'i'),
    build: (m) => `${m[1]} 个工作流运行`,
  },
  {
    name: 'auto-refresh',
    re: /^Auto-refresh:\s*(\d+)s$/i,
    build: (m) => `自动刷新：${m[1]} 秒`,
  },
  {
    name: 'revision-count',
    re: new RegExp(`^(${STATS_NUM})\\s+revisions?$`, 'i'),
    build: (m) => `${m[1]} 个修订版本`,
  },
  {
    name: 'period-duration',
    re: /^(\d+)\s+(days?|weeks?|months?|years?)$/i,
    build: (m) => {
      const unit = PERIOD_UNITS[String(m[2]).toLowerCase()];
      return unit ? `${m[1]} ${unit}` : null;
    },
  },
  {
    name: 'chart-summary',
    re: /^(Bar|Line|Area|Pie|Scatter|Column)\s+chart with\s+([\d,]+)\s+(?:bars?|points?|series|slices?)\.$/i,
    build: (m) => `${chartTypeName(m[1])}，包含 ${m[2]} 项。`,
  },
  {
    name: 'chart-x-axis',
    re: /^The chart has (\d+) X axis displaying (.+)\.$/i,
    build: (m) => `图表有 ${m[1]} 个 X 轴，显示 ${chartAxisLabel(m[2])}。`,
  },
  {
    name: 'chart-y-axis',
    re: /^The chart has (\d+) Y axis displaying (.+?)\.(?: Data ranges from (.+) to (.+)\.)?$/i,
    build: (m) => {
      const base = `图表有 ${m[1]} 个 Y 轴，显示 ${chartAxisLabel(m[2])}。`;
      return m[3] && m[4] ? `${base}数据范围为 ${m[3]} 至 ${m[4]}。` : base;
    },
  },
  {
    name: 'view-as-data-table',
    re: /^View as data table,\s*(.+)$/i,
    build: (m) => `以数据表查看，${m[1] === 'Chart' ? '图表' : m[1]}`,
  },
  {
    name: 'wiki-edited-page',
    re: /^(.+?)\s+edited this page$/i,
    build: (m) => `${m[1]} 编辑了此页面`,
  },
  {
    name: 'page-number',
    re: /^Page\s+(\d+)$/i,
    build: (m) => `第 ${m[1]} 页`,
  },
  {
    name: 'standalone-and',
    re: /^and$/i,
    build: () => '和',
  },
];
