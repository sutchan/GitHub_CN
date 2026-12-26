/**
 * GitHub 仓库设置词典 — Actions / Webhook / 环境 / 代码空间
 * @file src/dictionaries/repoSettingsAutomation.js
 */

export const repoSettingsAutomationDictionary = {
  // Actions 常规（/settings/actions）
  'Actions permissions': 'Actions 权限',
  'Disable actions': '禁用 Actions',
  'Allow all actions and reusable workflows': '允许所有 Actions 和可复用工作流',
  'Allow enterprise actions and reusable workflows': '允许企业级 Actions 和可复用工作流',
  'Allow select actions and reusable workflows': '允许选定的 Actions 和可复用工作流',
  'Allow or block specified actions and reusable workflows':
    '允许或阻止指定的 Actions 和可复用工作流',
  'Enter a comma-separated list of actions and reusable workflows':
    '输入以逗号分隔的 Actions 和可复用工作流列表',
  'Require actions to be pinned to a full-length commit SHA':
    '要求 Actions 固定到完整长度的提交 SHA',
  'The Actions tab is hidden and no workflows can run.':
    'Actions 选项卡会被隐藏，任何工作流都无法运行。',
  'Learn more about allowing specific actions and reusable workflows to run.':
    '进一步了解如何允许特定的 Actions 和可复用工作流运行。',
  'Workflow permissions': '工作流权限',
  'Read and write permissions': '读写权限',
  'Read repository contents and packages permissions': '读取仓库内容与软件包的权限',
  'Allow GitHub Actions to create and approve pull requests':
    '允许 GitHub Actions 创建并批准拉取请求',
  'Workflows have read and write permissions in the repository for all scopes.':
    '工作流在仓库中对所有范围都具有读写权限。',
  'Workflows have read permissions in the repository for the contents and packages scopes only.':
    '工作流在仓库中仅对内容和软件包范围具有读取权限。',
  'Choose the default permissions granted to the GITHUB_TOKEN when running workflows in this repository. You can specify more granular permissions in the workflow using YAML.':
    '选择在此仓库中运行工作流时授予 GITHUB_TOKEN 的默认权限。您可以在工作流中使用 YAML 指定更细粒度的权限。',
  'Save workflow permissions settings': '保存工作流权限设置',

  // 复刻拉取请求工作流批准（/settings/actions）
  'Fork pull request workflows from outside collaborators': '来自外部协作者的复刻拉取请求工作流',
  'Require approval for all external contributors': '要求所有外部贡献者获得批准',
  'Require approval for first-time contributors': '要求首次贡献者获得批准',
  'Require approval for first-time contributors who are new to GitHub':
    '要求新加入 GitHub 的首次贡献者获得批准',
  'Require approval for workflow runs': '工作流运行需要批准',
  'All users that are not a member or owner of this repository will require approval to run workflows.':
    '所有不是此仓库成员或所有者的用户都需要获得批准才能运行工作流。',
  'Only users who have never had a commit or pull request merged into this repository will require approval to run workflows.':
    '只有从未向此仓库提交过提交或合并过拉取请求的用户，才需要在运行工作流前获得批准。',
  'Only users who are both new on GitHub and who have never had a commit or pull request merged into this repository will require approval to run workflows.':
    '只有同时满足“GitHub 新用户”且“从未向此仓库提交过提交或合并过拉取请求”的用户，才需要在运行工作流前获得批准。',
  'Save fork pull request workflows setting': '保存复刻拉取请求工作流设置',
  'Learn more about approving workflows.': '进一步了解如何批准工作流。',

  // 运行器与构建产物保留（/settings/actions/runners）
  Runners: '运行器',
  'Self-hosted runners': '自托管运行器',
  'New self-hosted runner': '新建自托管运行器',
  'Standard GitHub runner': '标准 GitHub 运行器',
  'There are no runners configured': '尚未配置任何运行器',
  'Runner type': '运行器类型',
  'Host your own runners and customize the environment used to run jobs in your GitHub Actions workflows.':
    '托管您自己的运行器，并自定义 GitHub Actions 工作流中用于运行作业的环境。',
  'Learn more about self-hosted runners': '进一步了解自托管运行器',
  'Learn more about using runners': '进一步了解如何使用运行器',
  'Artifact and log retention': '构建产物和日志保留期',
  'Choose the repository settings for checks, workflow runs, statuses, artifacts, and logs.':
    '选择检查、工作流运行、状态、构建产物和日志的仓库设置。',
  'Learn more about the check, workflow run, status, artifact and log retention policy.':
    '进一步了解检查、工作流运行、状态、构建产物和日志的保留策略。',

  // Webhook（/settings/hooks）
  Webhook: 'Webhook',
  'Add webhook': '添加 Webhook',
  "Webhooks allow external services to be notified when certain events happen. When the specified events happen, we'll send a POST request to each of the URLs you provide. Learn more in our":
    'Webhook 允许在特定事件发生时通知外部服务。当指定事件发生时，我们会向您提供的每个 URL 发送 POST 请求。进一步了解请参阅我们的',
  'Webhooks Guide': 'Webhook 指南',
  'Payload URL': '负载 URL',
  'Content type': '内容类型',
  Secret: '密钥',
  'SSL verification': 'SSL 验证',
  'Enable SSL verification': '启用 SSL 验证',
  'Which events would you like to trigger this webhook?': '您希望哪些事件触发此 Webhook？',
  'Just the push event.': '仅推送事件。',
  'Let me select individual events.': '让我选择单独的事件。',
  'Send me everything.': '向我发送所有事件。',
  Inactive: '未激活',
  'Recent Deliveries': '最近的交付',
  'Edit webhook': '编辑 Webhook',
  'Delete webhook': '删除 Webhook',
  Redeliver: '重新交付',
  'Disable, I understand my webhooks may not be secure': '禁用，我了解我的 Webhook 可能不安全',
  'secure your webhooks': '保护您的 Webhook',

  // 环境（/settings/environments）
  Environment: '环境',
  'New environment': '新建环境',
  'No environments': '没有环境',
  'No environments have been configured': '尚未配置任何环境',
  'There are no environments': '没有环境',
  'Deployment branches and tags': '部署分支和标签',
  'Environment secrets': '环境密钥',
  'Environment variables': '环境变量',
  'This environment has no secrets.': '此环境没有密钥。',
  'This environment has no variables.': '此环境没有变量。',
  'Manage environment secrets': '管理环境密钥',
  'Manage environment variables': '管理环境变量',
  'Delete environment': '删除环境',
  'Are you sure you want to delete this environment?': '确定要删除此环境吗？',
  'I understand, delete this environment': '我了解，删除此环境',
  'Deleting an environment will delete all associated secrets, variables, and protection rules.':
    '删除环境将同时删除其关联的所有密钥、变量和保护规则。',
  'Learn more about configuring environments.': '进一步了解如何配置环境。',
  'You can configure environments with protection rules, variables, and secrets.':
    '您可以为环境配置保护规则、变量和密钥。',
  'Manage repository environments.': '管理仓库环境。',

  // Codespaces 预构建（/settings/codespaces）
  'Prebuild configurations speed up Codespace creations significantly by pre-executing all the tasks required to build your development environment.':
    '预构建配置会预先执行构建开发环境所需的全部任务，从而显著加快代码空间的创建速度。',
};
