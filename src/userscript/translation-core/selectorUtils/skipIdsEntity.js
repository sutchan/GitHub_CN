/**
 * 跳过翻译的实体标识类 id 模式
 * @file src/userscript/translation-core/selectorUtils/skipIdsEntity.js
 * @description 数字编号、提交哈希、Issue/PR 编号、用户与仓库名等实体标识
 */

/** 实体标识类 id 模式（数字、哈希、编号、名称等） */
export const SKIP_ID_ENTITY_PATTERNS = [
  // 只跳过「以实体编号结尾」的 id（如 comments-42、issue-body-7）。
  // 旧规则 /\d+/、/-\d+/、/_\d+/ 以及后来的 /-\d+$/ 都按「结尾数字」一刀切，
  // 把 React useId（`_R_il_-0`、`_R_il_-4`）与 Primer 标签页 id
  // （`faq-tab-0`、`code-tab-1162410458`、`issues-tab-…`）判成技术 id，
  // 导致对应标题/标签页永不翻译。这里要求数字前是实体名词前缀才视为实体编号。
  /-(?:comments?|issues?|pulls?|commits?|releases?|branches|tags?|files?|lines?|diffs?|discussions?|reviews?|runs?|jobs?|steps?|projects?|cards?|notes?|events?|checks?|deployments?|environments?|attachments?|milestones?|messages?)-\d+$/i,
  /sha-/,
  /hash-/,
  /commit-/,
  /issue-/,
  /pull-(?!requests?-tab-)/,
  /pr-/,
  /repo-/,
  /user-/,
  /file-/,
  /blob-/,
  /tree-/,
  /branch-/,
  /tag-/,
  /release-/,
  /gist-/,
  /discussion-/,
  /comment-/,
  /review-/,
  /workflow-/,
  /action-/,
  /job-/,
  /step-/,
  /runner-/,
  /package-/,
  /registry-/,
  // 市场页的界面 id（如 marketplace-search-filter-label）是语义 kebab 命名，
  // 只有以编号结尾的才视为实体标识，避免误伤筛选标签
  /marketplace-[a-z0-9-]*\d+$/i,
  /organization-/,
  /team-/,
  /project-/,
  /milestone-/,
  /assignee-/,
  /reporter-/,
  /reviewer-/,
  /author-/,
  /committer-/,
  /contributor-/,
  /sponsor-/,
  /funding-/,
  /donation-/,
  /payment-/,
  /billing-/,
  // 方案标签页 id 如 individual-plan-tab / business-plan-tab 属界面文案，
  // 只有以编号结尾的方案实体才跳过
  /plan-[a-z0-9-]*\d+$/i,
  /subscription-/,
  /license-/,
  /secret-/,
  /key-/,
  /token-/,
  /password-/,
  /credential-/,
  /certificate-/,
  /ssh-/,
];
