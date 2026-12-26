/**
 * 属性 / 标签类动态文案规则表
 * @file src/userscript/translation-core/patternRulesExtra.js
 * @description 文件列表属性、视图链接、筛选与赞助等带变量的短标签；
 *   由 patternRules.js 合并进主规则表。
 */

/** 审查筛选值 → 中文 */
const REVIEW_LABELS = {
  approved: '已批准',
  'changes requested': '已请求更改',
  'review required': '需要审查',
  'requested changes': '已请求更改',
  dismissed: '已忽略',
};

export const EXTRA_PATTERN_RULES = [
  {
    name: 'no-security-policy-file',
    re: /^This project has not set up a SECURITY\.md file yet\.$/i,
    build: () => '此项目尚未创建 SECURITY.md 文件。',
  },
  {
    name: 'advisories-filter',
    re: /^Filter advisories:?\s*(.*)$/i,
    build: (m) => (m[1] ? `筛选安全公告：${m[1]}` : '筛选安全公告'),
  },
  {
    name: 'more-info-below-label',
    re: /^(.+)\. More information available below\.$/i,
    build: (m) => `${m[1]}。更多信息见下方。`,
  },
  {
    name: 'filter-by-review',
    re: /^Filter by review:\s*(.+)$/i,
    build: (m) => {
      const label = REVIEW_LABELS[String(m[1]).trim().toLowerCase()];
      return label ? `按审查筛选：${label}` : null;
    },
  },
  {
    name: 'inline-with-prefix',
    re: /^With$/,
    build: () => '使用',
  },
  {
    name: 'by-prefix',
    re: /^by$/i,
    build: () => '由',
  },
  {
    name: 'insights-heading',
    re: /^Insights:\s*(.+)$/i,
    build: (m) => `洞察：${m[1]}`,
  },
  {
    name: 'was-state',
    re: /^was\s+(merged|closed|opened|reopened)$/i,
    build: (m) => {
      const states = {
        merged: '已合并',
        closed: '已关闭',
        opened: '已打开',
        reopened: '已重新打开',
      };
      return states[String(m[1]).toLowerCase()] || null;
    },
  },
  {
    name: 'view-prefix',
    re: /^View (.+)$/i,
    build: (m) => `查看 ${m[1]}`,
  },
  {
    name: 'sponsor-prefix',
    re: /^Sponsor @(.+)$/i,
    build: (m) => `赞助 @${m[1]}`,
  },
  {
    name: 'go-to-page',
    re: /^Go to (.+) page$/i,
    build: (m) => `前往 ${m[1]} 页面`,
  },
  {
    name: 'file-entry-label',
    re: /^(.+), \((Directory|File)\)$/i,
    build: (m) => {
      const kind = String(m[2]).toLowerCase() === 'directory' ? '目录' : '文件';
      return `${m[1]}（${kind}）`;
    },
  },
  {
    name: 'footnote-number',
    re: /^Footnote (\d+)$/i,
    build: (m) => `脚注 ${m[1]}`,
  },
];
