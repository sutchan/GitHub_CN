/**
 * GitHub 个人设置词典 — 通知 / 密码与身份验证 / 会话 / SSH 与 GPG / 审核限制 / 已保存的回复
 * @file src/dictionaries/settingsSecurity.js
 */

export const settingsSecurityDictionary = {
  // 通知（/settings/notifications）
  'Notification settings': '通知设置',
  'Default notification settings': '默认通知设置',
  'Notification preferences': '通知偏好',
  'Email notifications': '邮箱通知',
  Email: '邮箱',
  'Participating, @mentions and custom': '参与、@提及 和自定义',
  'Only receive notifications for threads I participate in': '仅接收我参与的讨论串的通知',
  'Include your unread notifications in the daily digest email': '在每日摘要邮件中包含您的未读通知',
  'Daily digest': '每日摘要',
  'You must be signed in to change notification settings': '您必须登录才能更改通知设置',
  Ignoring: '忽略',

  // 密码和身份验证（/settings/security）
  'Change password': '更改密码',
  'Current password': '当前密码',
  'New password': '新密码',
  'Confirm new password': '确认新密码',
  'Update password': '更新密码',
  'Old password': '旧密码',
  Password: '密码',
  'Forgot password?': '忘记密码？',
  'Two-factor authentication': '双因素身份验证',
  'Enable two-factor authentication': '启用双因素身份验证',
  'Disable two-factor authentication': '禁用双因素身份验证',
  'Two-factor methods': '双因素验证方式',
  'Authenticator app': '身份验证器应用',
  'SMS/Text message': '短信/文本消息',
  'Security keys': '安全密钥',
  'Security key': '安全密钥',
  'GitHub Mobile': 'GitHub Mobile',
  'Recovery codes': '恢复码',
  'View recovery codes': '查看恢复码',
  'Generate new recovery codes': '生成新的恢复码',
  'Enable two-factor authentication (2FA)': '启用双因素身份验证（2FA）',
  'Two-factor authentication is not enabled yet.': '尚未启用双因素身份验证。',
  'Two-factor authentication adds an additional layer of security to your account by requiring more than just a password to sign in.':
    '双因素身份验证要求登录时不仅需要密码，为您的账户增加了一层额外的安全保障。',
  'Are you sure you want to disable two-factor authentication?': '您确定要禁用双因素身份验证吗？',
  'Set your preferred method to use for two-factor authentication when signing into GitHub.':
    '设置登录 GitHub 时双因素身份验证首选使用的方式。',
  'Passwordless sign-in with biometrics or security keys': '使用生物识别或安全密钥进行无密码登录',
  Passkeys: '通行密钥',
  'Add a passkey': '添加通行密钥',
  'Sudo mode': 'Sudo 模式',
  'Confirm your password': '确认您的密码',
  'Confirm password': '确认密码',

  // 会话（/settings/sessions）
  'Web sessions': '网页会话',
  'Active sessions': '活动会话',
  Revoke: '撤销',
  'Revoke all': '全部撤销',
  'Revoke session': '撤销会话',
  'Sign out all other sessions': '退出所有其他会话',
  'Last accessed': '最近访问',
  'Current session': '当前会话',
  'This is a list of devices that have logged into your account. Revoke any sessions that you do not recognize.':
    '这是已登录您账户的设备列表。请撤销任何您不认识的会话。',
  'GitHub CLI': 'GitHub CLI',
  'GitHub Desktop': 'GitHub Desktop',

  // SSH 和 GPG 密钥（/settings/keys）
  'SSH keys': 'SSH 密钥',
  'SSH key': 'SSH 密钥',
  'New SSH key': '新建 SSH 密钥',
  'Add SSH key': '添加 SSH 密钥',
  'GPG keys': 'GPG 密钥',
  'GPG key': 'GPG 密钥',
  'New GPG key': '新建 GPG 密钥',
  'Add GPG key': '添加 GPG 密钥',
  'There are no SSH keys associated with your account.': '您的账户没有关联 SSH 密钥。',
  'There are no GPG keys associated with your account.': '您的账户没有关联 GPG 密钥。',
  'Flag unsigned commits as unverified': '将未签名提交标记为未验证',
  'Vigilant mode': '警惕模式',
  'Key type': '密钥类型',
  'Authentication key': '身份验证密钥',
  'Signing key': '签名密钥',
  Key: '密钥',

  // 审核 / 互动限制 / 代码审查限制
  'Block a user': '屏蔽用户',
  Unblock: '取消屏蔽',
  'Manage blocked users': '管理被屏蔽的用户',
  'Warn me when blocked users have contributed to a repository':
    '当被屏蔽的用户在仓库中有贡献时警告我',
  'Additionally, blocked users are not able to:': '此外，被屏蔽的用户无法：',
  'Enable interaction limits for:': '为以下对象启用互动限制：',
  'Enable interaction limit to existing users': '对现有用户启用互动限制',
  'Enable interaction limit to prior contributors': '对既往贡献者启用互动限制',
  'Enable interaction limit to repository collaborators': '对仓库协作者启用互动限制',
  'Code review limits are currently managed individually for all repositories. Enable limits to permit only users who have explicitly been granted access to each repository to submit reviews that "approve" or "request changes". Remove limits to allow all users to submit pull request reviews. All users able to submit comment pull request reviews will continue to be able to do so.':
    '代码审查限制目前针对所有仓库单独管理。启用限制以仅允许已被明确授予每个仓库访问权限的用户提交“批准”或“请求更改”的审查。移除限制以允许所有用户提交拉取请求审查。所有能够提交评论式拉取请求审查的用户将继续可以这样做。',
  'Code review limits may already be specified by individual repositories. Any changes here will override those limits until unset.':
    '代码审查限制可能已由各个仓库指定。此处的任何更改都将覆盖这些限制，直到取消设置。',

  // 已保存的回复与定时提醒（/settings/replies、/settings/reminders）
  'Saved reply': '已保存的回复',
  'New saved reply': '新建已保存的回复',
  'Add a saved reply': '添加已保存的回复',
  'Create a new saved reply': '创建新的已保存回复',
  'Add saved reply': '添加已保存回复',
  'Add your saved reply': '添加您的已保存回复',
  'Saved reply title': '已保存回复的标题',
  'Edit saved reply': '编辑已保存的回复',
  'Delete saved reply': '删除已保存的回复',
  'No saved replies yet.': '还没有已保存的回复。',
  'Search saved replies': '搜索已保存的回复',
  "Saved replies are re-usable text snippets that you can use throughout GitHub comment fields. Saved replies can save you time if you're often typing similar responses.":
    '已保存的回复是可复用的文本片段，您可以在 GitHub 的各个评论字段中使用。如果您经常输入类似的回复，已保存的回复可以节省您的时间。',
  'Learn more about working with saved replies': '了解关于使用已保存回复的更多信息',
  'New reminder': '新建提醒',

  // 设置页补充词条（2FA / 邮箱 / 账户数据）
  'Recovery code': '恢复码',
  'Add security key': '添加安全密钥',
  'Phone number': '电话号码',
  'Email address': '邮箱地址',
  'Verify email address': '验证邮箱地址',
  'Participating and @mentions': '参与和 @提及',
  'Account data export': '账户数据导出',
  'Remove photo': '移除照片',
  'Are you sure?': '您确定吗？',
  Resend: '重新发送',
};
