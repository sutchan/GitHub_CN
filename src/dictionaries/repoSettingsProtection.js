/**
 * GitHub 仓库设置词典 — 分支保护 / 规则集 / 标签保护 / 部署密钥
 * @file src/dictionaries/repoSettingsProtection.js
 */

export const repoSettingsProtectionDictionary = {
  // 分支保护规则（/settings/branches）
  'Branch protection rules': '分支保护规则',
  'Branch protection rule': '分支保护规则',
  'Add branch protection rule': '添加分支保护规则',
  'Add classic branch protection rule': '添加经典分支保护规则',
  'New branch protection rule': '新建分支保护规则',
  'Classic branch protections have not been configured': '尚未配置经典分支保护',
  'Branch name pattern': '分支名称模式',
  'Protect matching branches': '保护匹配的分支',
  'Require a pull request before merging': '合并前要求发起拉取请求',
  'Require approvals': '要求批准',
  'Dismiss stale pull request approvals when new commits are pushed':
    '推送新提交时关闭过时的拉取请求批准',
  'Require review from Code Owners': '要求代码所有者审查',
  'Restrict who can dismiss pull request reviews': '限制可关闭拉取请求审查的人员',
  'Allow specified actors to bypass required pull requests': '允许指定主体绕过必需的拉取请求',
  'Require status checks to pass': '要求状态检查通过',
  'Require status checks to pass before merging': '合并前要求状态检查通过',
  'Require branches to be up to date before merging': '合并前要求分支为最新状态',
  'Require conversation resolution before merging': '合并前要求解决所有对话',
  'Require signed commits': '要求签名提交',
  'Require linear history': '要求线性历史',
  'Require deployments to succeed': '要求部署成功',
  'Require deployments to succeed before merging': '合并前要求部署成功',
  'Lock branch': '锁定分支',
  'Do not allow bypassing the above settings': '不允许绕过上述设置',
  'Allow force pushes': '允许强制推送',
  'Allow deletions': '允许删除',
  'Rules applied to everyone including administrators': '规则应用于包括管理员在内的所有人',
  'Include administrators': '包括管理员',
  'Required status checks': '必需的状态检查',
  'Status checks found in the last week for this repository': '过去一周此仓库中发现的状态检查',
  'Learn more about protected branches': '进一步了解受保护分支',
  'Learn more about repository rules and protected branches.': '进一步了解仓库规则和受保护分支。',

  // 规则集（/settings/rules）
  'New ruleset': '新建规则集',
  'New branch ruleset': '新建分支规则集',
  'New tag ruleset': '新建标签规则集',
  'Create ruleset for default branch': '为默认分支创建规则集',
  'Add branch ruleset': '添加分支规则集',
  'Add tag ruleset': '添加标签规则集',
  'View all rulesets': '查看所有规则集',
  'No rulesets': '没有规则集',
  "You haven't created any rulesets": '您还没有创建任何规则集',
  'Bypass list': '绕过列表',
  'Bypass list is empty': '绕过列表为空',
  'Add bypass': '添加绕过项',
  'Add users to bypass list': '将用户添加到绕过列表',
  'Define branch rules to disable force pushing, prevent branches from being deleted, or require pull requests before merging. Learn more about repository rules and protected branches.':
    '定义分支规则以禁止强制推送、防止分支被删除，或在合并前要求拉取请求。进一步了解仓库规则和受保护分支。',
  'Define whether collaborators can delete or force push and set requirements for any pushes, such as passing status checks or a linear commit history.':
    '定义协作者是否可以删除或强制推送，并为推送设置要求，例如通过状态检查或保持线性提交历史。',
  'Learn more about rulesets': '进一步了解规则集',
  'Block force pushes': '阻止强制推送',
  'Exempt roles, teams, agents, apps, and users from this ruleset by adding them to the bypass list.':
    '将角色、团队、智能体、应用和用户加入绕过列表，即可豁免此规则集。',
  'Level up your tag protections with Repository Rules': '使用仓库规则增强标签保护',
  'Go to rulesets to create new tag rules': '前往规则集创建新的标签规则',
  'Protected tags': '受保护的标签',
  'Protected tags are being deprecated. To continue protecting tags, please migrate to a tag ruleset by August 30th. You can learn more about the sunset in our':
    '受保护的标签功能正在被弃用。要继续保护标签，请在 8 月 30 日前迁移到标签规则集。您可以在我们的',
  'New tag protection rule': '新建标签保护规则',
  'Add tag protection rule': '添加标签保护规则',
  'Tag protection rules': '标签保护规则',
  'Tag name pattern': '标签名称模式',

  // 部署密钥（/settings/keys）
  'Deploy key': '部署密钥',
  'Add deploy key': '添加部署密钥',
  'Add new deploy key': '添加新部署密钥',
  'Allow write access': '允许写入权限',
  'There are no deploy keys for this repository': '此仓库没有部署密钥',
  'Deploy keys are SSH keys that grant access to a single repository.':
    '部署密钥是授予单个仓库访问权限的 SSH 密钥。',
};
