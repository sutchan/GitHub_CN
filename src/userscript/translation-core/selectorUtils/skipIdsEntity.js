/**
 * 跳过翻译的实体标识类 id 模式
 * @file src/userscript/translation-core/selectorUtils/skipIdsEntity.js
 * @description 数字编号、提交哈希、Issue/PR 编号、用户与仓库名等实体标识
 */

/** 实体标识类 id 模式（仅锚定实体编号与哈希，避免误伤语义化 kebab id） */
export const SKIP_ID_ENTITY_PATTERNS = [
  // 只跳过「以实体编号结尾」的复合 id（如 comments-42、issue-body-7）。
  // 旧规则 /\d+/、/-\d+/、/_\d+/ 以及后来的 /-\d+$/ 都按「结尾数字」一刀切，
  // 把 React useId（`_R_il_-0`、`_R_il_-4`）与 Primer 标签页 id
  // （`faq-tab-0`、`code-tab-1162410458`、`issues-tab-…`）判成技术 id，
  // 导致对应标题/标签页永不翻译。这里要求数字前是实体名词前缀才视为实体编号。
  /-(?:comments?|issues?|pulls?|commits?|releases?|branches|tags?|files?|lines?|diffs?|discussions?|reviews?|runs?|jobs?|steps?|projects?|cards?|notes?|events?|checks?|deployments?|environments?|attachments?|milestones?|messages?)-\d+$/i,
  // 详情页实体 id（issue-123、pull-456、comment-789、deploy-key-12 等）：
  // 整串 ^...$ 锚定且必须带数字编号结尾，放行 repo-settings-general / branch-protection 等语义 id
  /^(?:[a-z]+-)?(?:issue|pull|pr|discussion|comment|review|release|tag|branch|commit|job|step|run|check|milestone|project|gist|deploy-key|secret|credential|certificate|license|subscription|repo|repository|user|organization|team|package|registry|workflow|action|runner|file|blob|tree|artifact|environment|deployment)-\d+(?:-\d+)?$/i,
  // 提交/对象哈希 id：sha-abcdef1、commit-abc1234567、blob-<sha> 等
  /^(?:sha|hash|commit|blob|tree)-[0-9a-f]{7,40}(?:-[0-9a-f]{7,40})?$/i,
  // 市场页的界面 id（如 marketplace-search-filter-label）是语义 kebab 命名，
  // 只有以编号结尾的才视为实体标识，避免误伤筛选标签
  /^marketplace-[a-z0-9-]*\d+$/i,
  // 方案标签页 id 如 individual-plan-tab / business-plan-tab 属界面文案，
  // 只有以编号结尾的方案实体才跳过
  /^plan-[a-z0-9-]*\d+$/i,
];
