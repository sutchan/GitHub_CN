/**
 * 计数 / 统计类动态文案规则表
 * @file src/userscript/translation-core/patternRulesCounts.js
 * @description 「12 stars today」「3 comments」「4 of 7 tasks」这类带数字的统计文案；
 *   数字原样回填，只翻译单位与句式。由 patternRules.js 合并进主规则表。
 */

/** 英文类数字串：可含千分位逗号 */
const COUNT_NUM = '[\\d,]+';

/** 带 k/m 后缀的缩写数字（如 12.3k） */
const COUNT_ABBR_NUM = '[\\d,.]+[km]?';

export const COUNT_PATTERN_RULES = [
  {
    name: 'stars-today',
    re: new RegExp(`^(${COUNT_NUM})\\s+stars?\\s+today$`, 'i'),
    build: (m) => `今日新增 ${m[1]} 个星标`,
  },
  {
    name: 'stars-count',
    re: new RegExp(`^(${COUNT_ABBR_NUM})\\s+stars?$`, 'i'),
    build: (m) => `${m[1]} 个星标`,
  },
  {
    name: 'forks-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+forks?$`, 'i'),
    build: (m) => `${m[1]} 个复刻`,
  },
  {
    name: 'watchers-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+watch(?:er|ers)$`, 'i'),
    build: (m) => `${m[1]} 位关注者`,
  },
  {
    name: 'comments-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+comments?$`, 'i'),
    build: (m) => `${m[1]} 条评论`,
  },
  {
    name: 'releases-count',
    re: new RegExp(`^\\+?\\s*(${COUNT_NUM})\\s+releases?$`, 'i'),
    build: (m) => `${m[1]} 个发布版本`,
  },
  {
    name: 'contributors-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+contributors?$`, 'i'),
    build: (m) => `${m[1]} 位贡献者`,
  },
  {
    name: 'followers-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+followers?$`, 'i'),
    build: (m) => `${m[1]} 位关注者`,
  },
  {
    name: 'following-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+following$`, 'i'),
    build: (m) => `关注 ${m[1]} 人`,
  },
  {
    name: 'issues-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+issues?$`, 'i'),
    build: (m) => `${m[1]} 个问题`,
  },
  {
    name: 'pull-requests-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+pull requests?$`, 'i'),
    build: (m) => `${m[1]} 个拉取请求`,
  },
  {
    name: 'linked-pull-requests-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+linked pull requests?$`, 'i'),
    build: (m) => `${m[1]} 个关联的拉取请求`,
  },
  {
    name: 'tasks-progress',
    re: new RegExp(`^(${COUNT_NUM})\\s+of\\s+(${COUNT_NUM})\\s+tasks?$`, 'i'),
    build: (m) => `${m[1]} / ${m[2]} 项任务`,
  },
  {
    name: 'tasks-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+tasks?$`, 'i'),
    build: (m) => `${m[1]} 项任务`,
  },
  {
    name: 'results-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+results?$`, 'i'),
    build: (m) => `${m[1]} 条结果`,
  },
  {
    name: 'starred-this-repository',
    re: new RegExp(`^(${COUNT_NUM})\\s+users?\\s+starred\\s+this\\s+repository$`, 'i'),
    build: (m) => `${m[1]} 位用户星标了此仓库`,
  },
  {
    name: 'tags-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+tags?$`, 'i'),
    build: (m) => `${m[1]} 个标签`,
  },
  {
    name: 'branches-count',
    re: new RegExp(`^(${COUNT_NUM})\\s+branches$`, 'i'),
    build: (m) => `${m[1]} 个分支`,
  },
  {
    name: 'checks-passing',
    re: /^(\d+)\/(\d+) checks? passing$/i,
    build: (m) => `${m[1]}/${m[2]} 项检查通过`,
  },
  {
    name: 'linked-issues-for-pull-request',
    re: new RegExp(`^(${COUNT_NUM})\\s+linked issues? for pull requests? (.+)$`, 'i'),
    build: (m) => `${m[1]} 个关联问题，对应拉取请求 ${m[2]}`,
  },
];
