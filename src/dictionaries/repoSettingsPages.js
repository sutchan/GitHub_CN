/**
 * GitHub 仓库设置词典 — Pages / 密钥与变量 / 安全扩展 / GitHub 应用
 * @file src/dictionaries/repoSettingsPages.js
 */

export const repoSettingsPagesDictionary = {
  // 密钥与变量（/settings/secrets）
  'Actions secrets and variables': 'Actions 密钥和变量',
  'Repository secrets': '仓库密钥',
  'Repository variables': '仓库变量',
  'Organization secrets': '组织密钥',
  'Organization variables': '组织变量',
  'New repository secret': '新建仓库密钥',
  'New repository variable': '新建仓库变量',
  'New organization secret': '新建组织密钥',
  'New organization variable': '新建组织变量',
  'New secret': '新建密钥',
  'New variable': '新建变量',
  'Add secret': '添加密钥',
  'Add variable': '添加变量',
  'This repository has no secrets.': '此仓库没有密钥。',
  'This repository has no variables.': '此仓库没有变量。',
  Variables: '变量',
  Secrets: '密钥',
  'Anyone with collaborator access to this repository can use these secrets and variables for actions. They are not passed to workflows that are triggered by a pull request from a fork.':
    '拥有此仓库协作者权限的任何人都可在 Actions 中使用这些密钥和变量。它们不会传递给由复刻仓库发起的拉取请求所触发的工作流。',
  'Secrets are not passed to forks.': '密钥不会传递给复刻。',
  'Secrets are credentials that are encrypted. Anyone with collaborator access to this repository can use these secrets for Dependabot.':
    '密钥是加密的凭据。任何对此仓库具有协作者访问权限的人都可以将这些密钥用于 Dependabot。',
  'Secrets and variables allow you to manage reusable configuration data. Secrets are':
    '「密钥和变量」让您管理可复用的配置数据。密钥是',
  'Manage Actions repository secrets.': '管理 Actions 仓库密钥。',
  'Manage Actions repository variables.': '管理 Actions 仓库变量。',
  'Manage Actions organization secrets.': '管理 Actions 组织密钥。',
  'Manage Actions organization variables.': '管理 Actions 组织变量。',
  'Manage Dependabot repository secrets.': '管理 Dependabot 仓库密钥。',
  'Manage Dependabot organization secrets.': '管理 Dependabot 组织密钥。',
  'Manage Codespaces Secrets for an organization.': '管理组织的代码空间密钥。',
  'Manage Codespaces user secrets.': '管理代码空间用户密钥。',
  'Learn more about encrypted secrets': '进一步了解加密密钥',
  'Learn more about variables': '进一步了解变量',

  // GitHub Pages（/settings/pages）
  'GitHub Pages is currently disabled. Select a source below to enable GitHub Pages for this repository.':
    'GitHub Pages 当前已禁用。请在下方选择一个来源，为此仓库启用 GitHub Pages。',
  Source: '来源',
  'Deploy from a branch': '从分支部署',
  Folder: '文件夹',
  '/ (root)': '/（根目录）',
  'Enforce HTTPS': '强制 HTTPS',
  'Check again': '再次检查',
  'Visit site': '访问站点',
  'Unpublish site': '取消发布站点',
  'Unpublishing will remove this GitHub Pages site and prevent it from being served, but it will not prevent it from being rebuilt. To completely disable the site, remove the GitHub Actions workflow that builds the page.':
    '取消发布会移除此 GitHub Pages 站点并停止其服务，但无法阻止其重新构建。要彻底停用站点，请移除构建页面的 GitHub Actions 工作流。',
  'Learn more about securing your GitHub Pages site with HTTPS':
    '进一步了解如何使用 HTTPS 保护您的 GitHub Pages 站点',
  'Learn more about the visibility of your GitHub Pages site.':
    '进一步了解 GitHub Pages 站点的可见性。',
  'Learn more about deploying to GitHub Pages using custom workflows':
    '进一步了解如何使用自定义工作流部署到 GitHub Pages',
  'Build and deployment': '构建与部署',
  'Classic Pages experience': '经典 Pages 体验',
  'Pages for static website hosting': '用于静态网站托管的 Pages',
  'Workflow details will appear here once your site has been deployed.':
    '站点部署完成后，工作流详情会显示在这里。',
  'Your site is live at': '您的站点已上线：',
  'Your GitHub Pages site is currently being built from the': '您的 GitHub Pages 站点当前正在从',
  'Remove domain': '移除域名',

  // 安全扩展（/settings/security_analysis）
  'CodeQL analysis': 'CodeQL 分析',
  'Require code quality results': '要求代码质量结果',
  'Set up Dependabot alerts': '设置 Dependabot 警报',
  'Learn more about Dependabot alerts': '进一步了解 Dependabot 警报',
  'Learn more about dependency graph': '进一步了解依赖关系图',
  'Learn more about code scanning': '进一步了解代码扫描',
  'Learn more about secret scanning': '进一步了解机密信息扫描',
  'Security and analysis': '安全与分析',

  // GitHub 应用（/settings/installations）
  'Install GitHub App': '安装 GitHub 应用',
  Uninstall: '卸载',
};
