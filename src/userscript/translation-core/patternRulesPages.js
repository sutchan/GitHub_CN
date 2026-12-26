/**
 * 页面语句类动态文案规则表
 * @file src/userscript/translation-core/patternRulesPages.js
 * @description 日期前缀、实体关系句、贡献活动与营销页动态句；由 patternRules.js 合并。
 */

import { MONTH_NAMES, monthNumber, formatMonthDay, formatFullDate } from './patternDates.js';

/** 英文数字串 */
const PAGE_NUM = '[\\d,]+';

/** 时间单位 → 中文 */
const PAGE_TIME_UNITS = {
  second: '秒',
  minute: '分钟',
  hour: '小时',
  day: '天',
  week: '周',
  month: '个月',
  year: '年',
};

/** 状态词 → 中文 */
const STATUS_LABELS = {
  open: '打开',
  closed: '已关闭',
  merged: '已合并',
  draft: '草稿',
};

/** `on Dec 15, 2026` → `于 2026 年 12 月 15 日` */
function onFullDate(m) {
  const date = formatFullDate(m[1], m[2], m[3]);
  return date ? `于 ${date}` : null;
}

/** `on Dec 15` → `于 12 月 15 日` */
function onMonthDay(m) {
  const date = formatMonthDay(`${m[1]} ${m[2]}`);
  return date ? `于 ${date}` : null;
}

/** `Published 2 minutes ago` → `发布于 2 分钟前` */
function publishedAgo(m) {
  const unit = PAGE_TIME_UNITS[String(m[2]).toLowerCase()];
  return unit ? `发布于 ${m[1]} ${unit}前` : null;
}

export const PAGE_PATTERN_RULES = [
  {
    name: 'on-full-date',
    re: new RegExp(`^on\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?,\\s*(\\d{4})$`, 'i'),
    build: onFullDate,
  },
  {
    name: 'on-month-day',
    re: new RegExp(`^on\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?$`, 'i'),
    build: onMonthDay,
  },
  {
    name: 'published-ago',
    re: /^Published\s+(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/i,
    build: publishedAgo,
  },
  {
    name: 'published-date',
    re: new RegExp(
      `^Published\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?,\\s*(\\d{4})$`,
      'i',
    ),
    build: (m) => {
      const date = formatFullDate(m[1], m[2], m[3]);
      return date ? `发布于 ${date}` : null;
    },
  },
  {
    name: 'topic-prefix',
    re: /^Topic:\s*(.+)$/i,
    build: (m) => `话题：${m[1]}`,
  },
  {
    name: 'repository-menu-prefix',
    re: /^Repository menu:\s*(.+)$/i,
    build: (m) => `仓库菜单：${m[1]}`,
  },
  {
    name: 'status-prefix',
    re: /^Status:\s*(Open|Closed|Merged|Draft)\.?$/i,
    build: (m) => {
      const label = STATUS_LABELS[String(m[1]).toLowerCase()];
      return label ? `状态：${label}` : null;
    },
  },
  {
    name: 'branch-suffix',
    re: /^([A-Za-z0-9._/-]+)\s+branch$/i,
    build: (m) => `${m[1]} 分支`,
  },
  {
    name: 'commits-by',
    re: /^commits by (.+)$/i,
    build: (m) => `由 ${m[1]} 提交`,
  },
  {
    name: 'commit-sha',
    re: /^Commit ([0-9a-f]{7,40})$/i,
    build: (m) => `提交 ${m[1]}`,
  },
  {
    name: 'member-of-organization',
    re: /^This user is a member of the (.+) organization\.?$/i,
    build: (m) => `此用户是 ${m[1]} 组织的成员`,
  },
  {
    name: 'previously-committed-repository',
    re: /^This user has previously committed to the (.+) repository\.?$/i,
    build: (m) => `此用户曾向 ${m[1]} 仓库提交过`,
  },
  {
    name: 'filter-by-field',
    re: /^Filter by (label|author|assignee|reviewer|project|milestone) (.+)$/i,
    build: (m) => {
      const fields = {
        label: '标签',
        author: '作者',
        assignee: '负责人',
        reviewer: '审核者',
        project: '项目',
        milestone: '里程碑',
      };
      const field = fields[String(m[1]).toLowerCase()];
      return field ? `按${field}筛选：${m[2]}` : null;
    },
  },
  {
    name: 'that-received-comments',
    re: new RegExp(`^that received (${PAGE_NUM})\\s+comments?$`, 'i'),
    build: (m) => `并获得 ${m[1]} 条评论`,
  },
  {
    name: 'home-location',
    re: /^Home location:\s*(.+)$/i,
    build: (m) => `居住地：${m[1]}`,
  },
  {
    name: 'percent-commits-month',
    re: /^(\d+)%\s+of\s+commits?\s+in\s+(.+?)\s+were\s+made\s+to\s+(.+)$/i,
    build: (m) => {
      const month = monthNumber(m[2]);
      const monthLabel = month ? `${month} 月` : m[2];
      return `${monthLabel}的提交中有 ${m[1]}% 提交至 ${m[3]}`;
    },
  },
  {
    name: 'contribution-activity-year',
    re: /^Contribution activity in (\d{4})$/i,
    build: (m) => `${m[1]} 年贡献活动`,
  },
  {
    name: 'contribution-activity-range',
    re: /^Contribution activity in (\d{4}), (\d+) of (\d+)$/i,
    build: (m) => `${m[1]} 年贡献活动（${m[2]} / ${m[3]}）`,
  },
  {
    name: 'see-collection-items',
    re: new RegExp(`^See the (${PAGE_NUM})\\s+items? in this collection$`, 'i'),
    build: (m) => `查看此合集中的 ${m[1]} 项`,
  },
  {
    name: 'testimonial-page',
    re: /^Testimonial (\d+) of (\d+)$/i,
    build: (m) => `客户评价 ${m[1]}，共 ${m[2]}`,
  },
  {
    name: 'go-to-testimonial',
    re: /^Go to testimonial (\d+)$/i,
    build: (m) => `转到客户评价 ${m[1]}`,
  },
  {
    name: 'select-language-current',
    re: /^Select language:\s*current language is (.+)$/i,
    build: (m) => `选择语言：当前语言为 ${m[1]}`,
  },
];
