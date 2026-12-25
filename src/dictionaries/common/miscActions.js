/**
 * 杂项词典 — 通用操作按钮 / 状态 / 仓库信息
 * @file src/dictionaries/common/miscActions.js
 */

export const miscActionsDictionary = {
  // ===== 保存按钮 =====
  Save: '保存',
  Edit: '编辑',
  Delete: '删除',
  Create: '创建',
  Update: '更新',
  Submit: '提交',
  Confirm: '确认',
  Close: '关闭',
  'Save changes': '保存更改',
  'Cancel changes': '取消更改',

  // ===== 状态 =====
  Success: '成功',
  Failure: '失败',
  Error: '错误',
  Pending: '待定',
  'In progress': '进行中',
  Queued: '排队中',
  Running: '运行中',
  Completed: '已完成',
  Skipped: '已跳过',
  Cancelled: '已取消',
  'Action required': '需要操作',
  Waiting: '等待中',
  'On hold': '暂停',

  // ===== 错误提示 =====
  // 页面把 "Uh oh!" 与后续说明作为一整串文本渲染（中间带缩进换行），
  // 需按整串匹配，单行版本另有词条覆盖
  'Uh oh!\n\n              There was an error while loading. Please reload this page.':
    '哎呀！\n\n              加载时发生错误。请重新加载此页面。',

  // ===== Actions 工作流 =====
  'All workflows': '所有工作流',
  Workflows: '工作流',
  Management: '管理',
  Caches: '缓存',
  Deployments: '部署',
  Lockfile: '锁文件',
  'Showing runs from all workflows': '显示所有工作流的运行记录',
  'Workflow runs': '工作流运行',
  Workflow: '工作流',
  Event: '事件',
  Actor: '操作者',
  pushed: '推送了',
  'Search runs': '搜索运行记录',
  'Filter workflow runs': '筛选工作流运行',
  'Workflow run filters': '工作流运行筛选器',
  'Workflow runs results': '工作流运行结果',
  'completed successfully:': '已成功完成：',
  'failed:': '失败：',

  // ===== 其他常见文本 =====
  'About this repository': '关于此仓库',
  Readme: 'README',
  License: '许可证',
  Contributing: '贡献指南',
  'Code of conduct': '行为准则',
  'Security policy': '安全政策',
  Website: '网站',
  Languages: '语言',
  'View license': '查看许可证',
  'View documentation': '查看文档',
  Contribute: '贡献',
  'Report a bug': '报告问题',
  'Request a feature': '请求功能',
  'Get help': '获取帮助',
  Sponsor: '赞助',
  Sponsors: '赞助者',
  'Sponsor this project': '赞助此项目',
  'Become a sponsor': '成为赞助者',
  'View sponsors': '查看赞助者',
  // 设置页等表单的通用动作与验证状态
  Remove: '移除',
  Add: '添加',
  Change: '更改',
  Back: '返回',
  Dismiss: '忽略',
  Reply: '回复',
  Verified: '已验证',
  Unverified: '未验证',
  // 加载态与骨架屏读屏文本
  Loading: '加载中',
};
