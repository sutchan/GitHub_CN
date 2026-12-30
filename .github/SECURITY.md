# 安全策略

## 支持版本

仅最新发布版本 **v2.6.1**（`main` 分支）接受安全修复；旧版本请升级后再报告复现。

## 报告漏洞

如果你发现了安全漏洞，请通过以下方式联系我们：

- **不要**在公开的 Issue、Discussion 或 Pull Request 中提交漏洞细节、复现脚本或受影响数据。
- 请直接发送电子邮件至 [xepinchen@gmail.com](mailto:xepinchen@gmail.com)，包含：影响版本、漏洞类型、复现步骤、影响范围与建议修复方式。

我们会在收到邮件后的 48 小时内给予初步答复。谢谢您的配合！

## 相关约束

- 用户脚本翻译过程离线，不上传页面内容；采集服务默认仅绑定回环并强制令牌校验，出网带 DNS 解析与公网 IP 钉扎（SSRF fail-closed）。
- 安全红线与代码级约束见 [../docs/coding-style.md](../docs/coding-style.md) §17；CI 的 `security` 作业执行 `npm audit --audit-level=high`，详见 [../.github/workflows/ci-cd.yml](../.github/workflows/ci-cd.yml)。
