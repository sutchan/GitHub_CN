/**
 * 统计与列表动态文案规则表
 * @file src/userscript/translation-core/patternRulesStats.js
 * @description Insights（Pulse）、Actions、Wiki 等页面的计数与周期类动态文案；
 *   由 patternRules.js 合并进主规则表，匹配逻辑与回填约定保持一致。
 */

/** 英文类数字串：可含千分位逗号 */
const STATS_NUM = '[\\d,]+';

/** Pulse 汇总句：Excluding merges, 1 author has pushed 37 commits to main and ... */
const PULSE_SUMMARY_RE = new RegExp(
  `^Excluding merges,\\s*(\\d+)\\s+authors?\\s+(?:has|have)\\s+pushed\\s+(${STATS_NUM})\\s+commits?\\s+to\\s+(\\S+)\\s+and\\s+(${STATS_NUM})\\s+commits?\\s+to all branches\\.$`,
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
    name: 'view-as-data-table',
    re: /^View as data table,\s*(.+)$/i,
    build: (m) => `以数据表查看，${m[1]}`,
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
