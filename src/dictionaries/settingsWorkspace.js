/**
 * GitHub 个人设置词典 — 组织 / 企业 / 仓库 / 代码空间 / Copilot
 * @file src/dictionaries/settingsWorkspace.js
 */

export const settingsWorkspaceDictionary = {
  // 组织与企业（/settings/organizations 等）
  'Organization settings': '组织设置',
  'Enterprise settings': '企业设置',
  'Leave organization': '离开组织',
  'Create organization': '创建组织',
  'Verified domains': '已验证的域名',
  'There are no verified domains.': '没有已验证的域名。',
  'Verify domains to restrict who can publish GitHub Pages on them.':
    '验证域名以限制谁可以在这些域名上发布 GitHub Pages。',

  // 仓库（/settings/repositories）
  'Repository defaults': '仓库默认设置',
  'Default branch name': '默认分支名称',
  'Update defaults': '更新默认设置',
  'Manage repositories': '管理仓库',
  'Repository settings': '仓库设置',

  // 代码空间（/settings/codespaces）
  'Codespaces settings': '代码空间设置',
  'Default editor': '默认编辑器',
  Editor: '编辑器',
  Dotfiles: '点文件',
  'Dotfiles repository': '点文件仓库',
  'Automatically install dotfiles': '自动安装点文件',
  'Default region': '默认区域',
  Region: '区域',
  'Default machine type': '默认机器类型',
  'Machine type': '机器类型',
  'Idle timeout': '空闲超时',
  'Default idle timeout': '默认空闲超时',
  'Retention period': '保留期限',
  'Codespace retention period': '代码空间保留期限',
  'Codespaces can have GPG commit signing capabilities so that GitHub can verify that commits made in the codespace come from a trusted source. When enabled, this setting will be applied to your list of trusted repositories.':
    '代码空间可以具备 GPG 提交签名能力，以便 GitHub 验证代码空间中进行的提交来自可信来源。启用后，此设置将应用于您的可信仓库列表。',
  'GPG signing will be available in Codespaces': 'GPG 签名将在代码空间中可用',

  // Copilot（/settings/copilot）
  'GitHub Copilot': 'GitHub Copilot',
  Features: '功能',
  'Copilot Chat': 'Copilot 聊天',
  'Copilot code review': 'Copilot 代码审查',
  'Copilot content exclusion': 'Copilot 内容排除',
  'Copilot cloud agent': 'Copilot 云代理',
  'Copilot in the cloud': '云端 Copilot',
  'Copilot can search the web': 'Copilot 可以搜索网络',
  'Suggestions matching public code': '匹配公共代码的建议',
  Allowed: '已允许',
  Blocked: '已阻止',
  Allow: '允许',
  Block: '阻止',
  Models: '模型',
  Model: '模型',
  'Premium request analytics': '高级请求分析',

  // Copilot 策略与内容排除
  'Copilot policies': 'Copilot 策略',
  Policy: '策略',
  Policies: '策略',
  'Organization policies': '组织策略',
  'Auto model selection': '自动模型选择',
  'Copilot auto model selection': 'Copilot 自动模型选择',
  'Enable Copilot code review': '启用 Copilot 代码审查',
  'Allow suggestions matching public code': '允许匹配公共代码的建议',
  'Block suggestions matching public code': '阻止匹配公共代码的建议',

  // 代码空间高级设置
  'Trusted repositories': '受信任的仓库',
  'GPG verification': 'GPG 验证',
  'Add repositories': '添加仓库',
  'Search repositories': '搜索仓库',
  'No repositories selected': '未选择仓库',
  'Default retention period': '默认保留期限',
  'Codespaces secrets': '代码空间密钥',
};
