# Gateway

一个免安装的 Windows 桌面网关：把多个 AI 模型接口（NVIDIA、Cohere、Cloudflare Workers AI、Google Gemini、Vertex AI 等）汇聚成一个 OpenAI 兼容接口，本地运行、自己管理 Key。

A portable Windows desktop gateway that pools multiple AI model APIs (NVIDIA, Cohere, Cloudflare Workers AI, Google Gemini, Vertex AI) behind one OpenAI-compatible endpoint, running locally with your own keys.

## 功能

- **一个接口接所有模型**：OpenAI 兼容 `/v1/chat/completions`，任何支持 OpenAI 格式的软件填一个地址就能用。
- **Key 池管理**：粘贴 Key 自动识别公司并添加；同一家可放多把 Key，按公司分组显示状态、今日调用与可用情况。
- **两种调度**：顺序模式（主力优先、失败切换）与智能均衡模式（按权重、额度与健康度自动分摊，不逮着一把 Key 跑）。
- **限流自动处理**：Key 被限流（429）后自动停用冷却，24 小时后自动复测，恢复后自动重新启用。
- **全局模型选择**：每家一个下拉单选，选中即对该家全部账号生效。
- **Google 表格导入**：A 列名字、B 列 Key 两列即可批量导入，软件自动识别公司。
- **外网访问**：内置 Cloudflare 隧道（临时地址与固定域名两种），外网调用强制网关令牌。
- **用量与日志**：今日调用、Tokens、平均耗时、成功率、最近 30 天历史记录，日志可下载；只记元数据，不记聊天内容。
- **自动更新**：软件内检查更新，下载后校验 SHA256 再替换，数据与令牌不受影响。
- **注册教程**：内置各家免费 Key 注册入口与说明。

## 快速开始

1. 到 [Releases](https://github.com/softova/gateway/releases) 下载 `Gateway-Portable.exe`，双击打开，无需安装。
2. 在总览页的添加 Key 框里粘贴你的 Key，软件自动识别公司并加入 Key 池。
3. 在你的软件里填写：
   - Base URL：`http://127.0.0.1:3427/v1`（局域网把 127.0.0.1 换成本机局域网 IP）
   - API Key：Gateway 界面里显示的网关令牌
   - 模型名：`group/free-eco`（自动调度）或界面里列出的具体模型

## 说明

- 数据保存在 exe 同目录的 `GatewayData` 文件夹，拷走整个文件夹即可迁移。
- 管理界面仅本机可访问；外网访问必须带网关令牌。
- 各家免费额度的规则以各官方文档为准；请只使用自己注册的账号与 Key，敏感内容不要发送到免费档接口。

## 从源码构建

```bash
cd desktop
npm install
npm run dist
```

产物在 `desktop/dist/Gateway-Portable.exe`。

## 许可

MIT
