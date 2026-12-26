/**
 * GitHub 仓库安全页词典（/security 及子页面：安全政策 / 安全公告 / 警报）
 * @file src/dictionaries/securityPages.js
 */

export const securityPagesDictionary = {
  // 仓库安全概览与安全政策
  'Security overview': '安全概览',
  'Vulnerability alerts': '漏洞警报',
  'No security policy detected': '未检测到安全策略',
  'This project has not set up a SECURITY.md file yet.': '此项目尚未创建 SECURITY.md 文件。',
  'Set up a security policy': '设置安全策略',
  'Suggest a security policy': '建议安全策略',
  'Go to security': '转到安全',
  'View known security vulnerabilities and report new vulnerabilities privately to maintainers.':
    '查看已知安全漏洞，并向维护者私下报告新漏洞。',
  'Report a vulnerability': '报告漏洞',
  'Report a security vulnerability': '报告安全漏洞',
  'Looking to manage account security settings? You can find them in the':
    '想管理账户安全设置？您可以在以下位置找到：',

  // 私有漏洞报告
  'Private vulnerability reporting': '私有漏洞报告',
  'Enable private vulnerability reporting': '启用私有漏洞报告',
  'Disable private vulnerability reporting': '禁用私有漏洞报告',
  'Enable vulnerability reporting': '启用漏洞报告',
  'Enable all private vulnerability reporting': '启用所有私有漏洞报告',
  'Disable all private vulnerability reporting': '禁用所有私有漏洞报告',
  'Learn more about private vulnerability reporting': '进一步了解私有漏洞报告',

  // 安全公告列表
  'Repository security advisories': '仓库安全公告',
  'Repository advisory': '仓库公告',
  'Security advisory': '安全公告',
  'View security advisories': '查看安全公告',
  'View and manage repository security advisories.': '查看并管理仓库安全公告。',
  'Clear current search query, filters, and sorts': '清除当前搜索查询、筛选和排序',
  published: '已发布',
  by: '由',
  Low: '低',
  Moderate: '中',
  High: '高',
  Critical: '严重',

  // 安全公告详情
  Package: '软件包',
  'Affected versions': '受影响的版本',
  'Patched versions': '已修复版本',
  Impact: '影响',
  Patches: '补丁',
  Workarounds: '变通方法',
  Details: '详情',
  Severity: '严重性',
  'CVSS overall score': 'CVSS 总评分',
  'This score calculates overall vulnerability severity from 0 to 10 and is based on the Common Vulnerability Scoring System (CVSS).':
    '该评分基于通用漏洞评分系统（CVSS）计算 0 到 10 的漏洞总体严重程度。',
  'CVSS v3 base metrics': 'CVSS v3 基础指标',
  'Attack vector': '攻击途径',
  'Attack complexity': '攻击复杂度',
  'Privileges required': '所需权限',
  'User interaction': '用户交互',
  Scope: '影响范围',
  Confidentiality: '机密性',
  Integrity: '完整性',
  Availability: '可用性',
  None: '无',
  Required: '需要',
  Unchanged: '不变',
  'Learn more about base metrics': '进一步了解基础指标',
  'Attack vector:': '攻击途径：',
  'Attack complexity:': '攻击复杂度：',
  'Privileges required:': '所需权限：',
  'User interaction:': '用户交互：',
  'Scope:': '影响范围：',
  'Confidentiality:': '机密性：',
  'Integrity:': '完整性：',
  'Availability:': '可用性：',
  'More severe the more the remote (logically and physically) an attacker can be in order to exploit the vulnerability.':
    '攻击者在逻辑和物理上距离越远即可利用漏洞，评分越高。',
  'More severe for the least complex attacks.': '攻击复杂度越低，评分越高。',
  'More severe if no privileges are required.': '无需任何权限时，评分越高。',
  'More severe when no user interaction is required.': '无需用户交互时，评分越高。',
  'More severe when a scope change occurs, e.g. one vulnerable component impacts resources in components beyond its security scope.':
    '发生影响范围变更时评分越高，例如一个存在漏洞的组件影响到其安全范围之外的组件资源。',
  'More severe when loss of data confidentiality is highest, measuring the level of data access available to an unauthorized user.':
    '数据机密性损失越大评分越高，衡量未授权用户可获取的数据访问级别。',
  'More severe when loss of data integrity is highest, measuring the consequence of data modification possible by an unauthorized user.':
    '数据完整性损失越大评分越高，衡量未授权用户可能篡改数据造成的后果。',
  'More severe when the loss of impacted component availability is highest.':
    '受影响组件的可用性损失越大，评分越高。',
  'CVE ID': 'CVE 编号',
  Weaknesses: '弱点',
  Weakness: '弱点',
  'Learn more on MITRE.': '在 MITRE 了解更多。',
  Credits: '致谢',
  Reporter: '报告者',
  'Remediation developer': '修复开发者',
  Analyst: '分析者',

  // Dependabot 警报
  'Dependabot alerts': 'Dependabot 警报',
  'Dependabot alert': 'Dependabot 警报',
  'Dependabot security updates': 'Dependabot 安全更新',
  'Dependabot secrets': 'Dependabot 密钥',
  'Enable Dependabot alerts': '启用 Dependabot 警报',
  'Disable Dependabot alerts': '禁用 Dependabot 警报',
  'Enable Dependabot security updates': '启用 Dependabot 安全更新',
  'Disable Dependabot security updates': '禁用 Dependabot 安全更新',
  'Enable all Dependabot alerts': '启用所有 Dependabot 警报',
  'Disable all Dependabot alerts': '禁用所有 Dependabot 警报',
  'Enable all Dependabot security updates': '启用所有 Dependabot 安全更新',
  'Disable all Dependabot security updates': '禁用所有 Dependabot 安全更新',
  'Grouped security updates': '分组安全更新',
  'Enable grouped security updates': '启用分组安全更新',
  'Disable grouped security updates': '禁用分组安全更新',
  'Dismissal request dependabot': '关闭请求（Dependabot）',
  'Dependabot alerts: Email digest': 'Dependabot 警报：邮件摘要',
  'Dependabot alerts: New vulnerabilities': 'Dependabot 警报：新漏洞',
  'Learn more about Dependabot': '进一步了解 Dependabot',
  'Learn more about Dependabot (opens in a new tab)': '进一步了解 Dependabot（在新标签页中打开）',
  'Dependency vulnerability checks': '依赖漏洞检查',
  'Receive alerts when vulnerabilities are detected in your dependencies.':
    '当在依赖项中检测到漏洞时接收警报。',
  'Check new dependencies against the GitHub Advisory Database for known vulnerabilities.':
    '对照 GitHub Advisory Database 检查新依赖项是否存在已知漏洞。',
  "Dependabot alerts needs the dependency graph to be enabled, so we'll turn that on too.":
    'Dependabot 警报需要启用依赖关系图，因此我们会一并启用。',

  // 代码扫描
  'Code scanning': '代码扫描',
  'Code scanning alert': '代码扫描警报',
  'Code scanning alerts': '代码扫描警报',
  'CodeQL code scanning': 'CodeQL 代码扫描',
  'Set up code scanning': '设置代码扫描',
  'Code scanning will be paused': '代码扫描将暂停',
  'Code scanning alert dismissal requests': '代码扫描警报关闭请求',
  'Dismissal request code scanning': '关闭请求（代码扫描）',
  'Review and manage code scanning alert dismissal requests.': '审查并管理代码扫描警报关闭请求。',
  'View and manage code scanning alerts.': '查看并管理代码扫描警报。',
  'Require code scanning results': '要求代码扫描结果',
  'Use CodeQL to scan for security vulnerabilities.': '使用 CodeQL 扫描安全漏洞。',
  'Automatically detect common vulnerabilities and coding errors.': '自动检测常见漏洞和编码错误。',
  'Select the alert severity level for code scanning check runs to fail.':
    '选择会使代码扫描检查运行失败的警报严重级别。',
  'Security alert severity level:': '安全警报严重级别：',
  'Standard alert severity level:': '标准警报严重级别：',
  'Add any third-party code scanning tool.': '添加任意第三方代码扫描工具。',

  // 机密信息扫描
  'Secret scanning alerts': '机密信息扫描警报',
  'Secret scanning alert': '机密信息扫描警报',
  'Secret scanning alert location': '机密信息扫描警报位置',
  'Secret scanning alert dismissal requests': '机密信息扫描警报关闭请求',
  'Secret scanning push protection bypass requests': '机密信息扫描推送保护绕过请求',
  'Dismissal request secret scanning': '关闭请求（机密信息扫描）',
  'Exemption request secret scanning': '豁免请求（机密信息扫描）',
  'Disable secret scanning alerts': '禁用机密信息扫描警报',
  'Secret scanning scan': '机密信息扫描',
  'View and manage secret scanning alerts.': '查看并管理机密信息扫描警报。',
  'View and manage secret scanning alert dismissal requests': '查看并管理机密信息扫描警报关闭请求',
  'Review and manage secret scanning alert dismissal requests':
    '审查并管理机密信息扫描警报关闭请求',
  'Review and manage repository secret scanning push protection bypass requests.':
    '审查并管理仓库机密信息扫描推送保护绕过请求。',
  'Review and manage secret scanning push protection bypass requests.':
    '审查并管理机密信息扫描推送保护绕过请求。',
  'This will disable Secret Protection for your repository.': '这将为您的仓库禁用机密信息保护。',
  'Disable Secret Protection': '禁用机密信息保护',

  // 警报通用状态 / 筛选
  Dismissed: '已忽略',
  Reopen: '重新打开',
  Ecosystem: '生态系统',
  'Search alerts...': '搜索警报…',
  'Automatically open pull requests for alerts with a patch.': '自动为有补丁的警报发起拉取请求。',
  'Dependabot on self-hosted runners': '自托管运行器上的 Dependabot',
  'Dismiss for this repository only': '仅对此仓库关闭',
  'Dismiss for all repositories': '对所有仓库关闭',

  // 其他安全设置文案
  'Enterprise-grade security features': '企业级安全功能',
};
