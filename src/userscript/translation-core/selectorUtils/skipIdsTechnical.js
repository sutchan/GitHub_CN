/**
 * 跳过翻译的技术设施类 id 模式
 * @file src/userscript/translation-core/selectorUtils/skipIdsTechnical.js
 * @description Git 版本控制、API/集成、安全、Actions、市场与账户等相关前缀
 */

/**
 * 技术设施类 id 模式：只跳过真正的哈希 / 编号型技术标识。
 * @description 旧版用 /^settings-/、/^actions-/、/^profile-/ 等泛前缀一刀切，
 *   把设置页语义化 id（settings-general、actions-permissions、code-and-automation）
 *   全判成技术设施，导致整片界面文案永不翻译。现全部整串锚定并要求实体编号或哈希结尾。
 */

/** 已知技术设施词根（仅与编号/哈希后缀组合时才构成技术 id） */
const TECHNICAL_ROOTS =
  'git|clone|push|fetch|merge|rebase|cherry-pick|reset|revert|tag|branch|commit|diff|patch|stash|' +
  'ref|head|remote|upstream|origin|tracking|merge-base|conflict|resolve|status|log|blame|bisect|' +
  'grep|find|filter|archive|submodule|worktree|lfs|graphql|rest|api|webhook|event|payload|callback|' +
  'redirect|oauth|sso|ldap|saml|2fa|mfa|security|vulnerability|cve|ghsa|dependency|alert|' +
  'secret-scanning|code-scanning|codeql|actions|workflow|job|step|runner|artifact|cache|environment|' +
  'deployment|app|oauth-app|github-app|integration|listing|subscription|billing|usage|limits|quota|' +
  'traffic|analytics|insights|search|explore|trending|stars|forks|watchers|contributors|activity|' +
  'events|notifications|feeds|dashboard|profile|settings|preferences|organization|team|project|' +
  'milestone|label';

export const SKIP_ID_TECHNICAL_PATTERNS = [
  // 构建/哈希类 id（含 0x7f... 形式）；Primer 语义前缀标题 id 如
  // `heading-3b67ae0f-cf38-4206-8209-85634a3a5525` 不跳过，必须翻译
  /^(?:0x[0-9a-f]{6,}|[0-9a-f]{12,})$/i,
  // 技术词根 + 编号/哈希后缀（如 git-42、api-2026-1、settings-123、commit-abc1234567）
  new RegExp(
    `^(?:${TECHNICAL_ROOTS})(?:[-_][a-z0-9_-]*)?[-_](?:[0-9a-f]{7,40}|\\d+(?:-\\d+)?)$`,
    'i',
  ),
  // 漏洞/公告标识（CVE-2026-1234、GHSA-xxxx-xxxx-xxxx）
  /^(?:cve-\d{4}-\d{4,}|ghsa-[0-9a-z]{4}(?:-[0-9a-z]{4}){2})$/i,
  // 市场与方案实体编号（界面筛选/标签 id 无数字，放行）
  /^marketplace-[a-z0-9-]*\d+$/i,
  /^plan-[a-z0-9-]*\d+$/i,
];
