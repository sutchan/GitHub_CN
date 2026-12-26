/**
 * GitHub 仓库设置词典 — 导航 / 常规 / 访问与审核
 * @file src/dictionaries/repoSettings.js
 */

export const repoSettingsDictionary = {
  // 侧栏导航
  'Code and automation': '代码与自动化',
  'Collaborators and teams': '协作者和团队',
  'Moderation options': '审核选项',
  Rules: '规则',
  Ruleset: '规则集',
  'Custom properties': '自定义属性',

  // 常规（/settings）
  'Require contributors to sign off on web-based commits': '要求贡献者在基于网页的提交上签名',
  "Enabling this setting will require contributors to sign off on commits made through GitHub's web interface. Signing off is a way for contributors to affirm that their commit complies with the repository's terms, commonly the":
    '启用此设置后，贡献者通过 GitHub 网页界面所做的提交都需要签署。签署是贡献者确认其提交符合仓库条款的一种方式，通常指',
  'Developer Certificate of Origin': '开发者原创声明',
  'Developer Certificate of Origin (DCO)': '开发者原创声明（DCO）',
  Wikis: '维基',
  'Restrict editing to users in teams with push access only': '仅限拥有推送权限的团队成员编辑',
  'Wikis host documentation for your repository.': '维基用于承载仓库的文档。',
  Sponsorships: '赞助',
  'Sponsorships help your community know how to financially support this repository.':
    '赞助功能可让社区了解如何为您的仓库提供财务支持。',
  'Preserve this repository': '保留此仓库',
  'Change repository visibility': '更改仓库可见性',
  'Change visibility': '更改可见性',
  'Archive this repository': '归档此仓库',
  'Transfer ownership': '转移所有权',
  'Delete this repository': '删除此仓库',
  'I understand the consequences, archive this repository': '我了解后果，归档此仓库',
  'I want to delete this repository': '我要删除此仓库',
  'Disable branch protection rules': '禁用分支保护规则',
  'Disable branch protection rules enforcement and APIs': '禁用分支保护规则强制执行和 API',
  'For security reasons, you cannot change the visibility of a fork.':
    '出于安全原因，您无法更改复刻的可见性。',
  'Learn more about default branches.': '进一步了解默认分支。',
  'Switch default branch to another branch': '将默认分支切换到其他分支',
  'Update default branch': '更新默认分支',
  'I understand, update the default branch.': '我了解，更新默认分支。',
  'Template repositories let users generate new repositories with the same directory structure, branches, and files.':
    '模板仓库允许用户生成具有相同目录结构、分支和文件的新仓库。',

  // 合并按钮与默认分支说明
  'Allow auto-merge': '允许自动合并',
  'Automatically delete head branches': '自动删除头分支',
  'Allow merge commits': '允许合并提交',
  'Allow squash merging': '允许压缩合并',
  'Allow rebase merging': '允许变基合并',
  Pushes: '推送',
  'Always suggest updating pull request branches': '始终建议更新拉取请求分支',
  'Learn more about auto-merge': '进一步了解自动合并',
  'You can allow setting pull requests to merge automatically once all required reviews and status checks have passed.':
    '您可以在所有必需的审查和状态检查通过后允许自动合并拉取请求。',
  'After pull requests are merged, you can have head branches deleted automatically.':
    '拉取请求合并后，您可以自动删除头分支。',
  'When merging pull requests, you can allow any combination of merge commits, squashing, or rebasing. At least one option must be enabled. If you have linear history requirement enabled on any protected branch, you must enable squashing or rebasing.':
    '合并拉取请求时，您可以允许合并提交、压缩或变基的任意组合。必须至少启用一个选项。如果在任何受保护分支上启用了线性历史要求，则必须启用压缩或变基。',
  'The default branch is considered the "base" branch in your repository, against which all pull requests and code commits are automatically made, unless you specify a different branch.':
    '默认分支被视为仓库的“基础”分支；除非您指定其他分支，否则所有拉取请求和代码提交都会自动基于该分支。',
  'Changing your default branch': '更改默认分支',
  'Repository default branch': '仓库默认分支',

  // 访问与审核（/settings/access、/settings/moderation）
  'Manage access': '管理访问权限',
  'Add people': '添加成员',
  'Add teams': '添加团队',
  'Invite collaborators': '邀请协作者',
  'Invite teams or people': '邀请团队或成员',
  'Base role': '基础角色',
  Triage: '分类',
  Maintain: '维护',
  Admin: '管理员',
  'Direct access': '直接访问权限',
  'No outside collaborators': '没有外部协作者',
  'Organization access': '组织访问权限',
  'Reported content': '举报的内容',
  'Temporary interaction limits': '临时互动限制',
  'Users that have not previously committed to the default branch of one of your repositories will be unable to interact with that repository.':
    '之前未在您的某个仓库的默认分支上提交过的用户将无法与该仓库交互。',
  'Limit to users with prior contributions to the default branch': '限制为曾向默认分支贡献的用户',
  'Limit to repository collaborators': '限制为仓库协作者',
  'Limit to existing users': '限制为现有用户',
  '24 hours': '24 小时',
  '3 days': '3 天',
  '1 week': '1 周',
  '1 month': '1 个月',
  '6 months': '6 个月',
};
