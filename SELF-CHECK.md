# Gateway v1.0.1 安全自检报告

对照安全审核 SEC-01 ~ SEC-16 逐项复核结果（2026-12-07）。

| 编号 | 结果 | 说明 |
| --- | --- | --- |
| SEC-01 | 已修复 | /api/* 默认拒绝统一守卫：回环 + 无代理头 + X-Admin-Token；远程仅 allowRemoteSettings 且网关令牌匹配 |
| SEC-02 | 已修复 | /api/* 移除 CORS *，跨站 Origin 403；管理令牌由主进程随机生成经 preload/IPC 传递 |
| SEC-03 | 已修复 | 更新下载 https + GitHub 域名白名单，sha256 必填且恒定时间比对；更新器不信任 JSON 路径、校验目录与元字符 |
| SEC-04 | 已升级 | electron ^45.5.0（锁文件解析 45.6.1） |
| SEC-05 | 已修复 | 硬编码开发机路径全部删除 |
| SEC-06 | 已修复 | fetchText/fetchBinary/importSheet 仅 https + DNS 私网拦截 + 大小上限 |
| SEC-07 | 已修复 | 仪表盘/设置页 esc() 全覆盖，内联 onclick 改事件监听；渲染层颜色白名单 |
| SEC-08 | 已修复 | workflow tag 改 env + 正则校验 |
| SEC-09 | 已升级 | electron-builder ^26.18.0 |
| SEC-10 | 已修复 | config.json 0600、.gitignore、.env.example、umask 077、token.txt 移除、令牌默认遮罩 |
| SEC-11 | 已修复 | sandbox、openExternal 协议校验、will-navigate 拦截、CSP |
| SEC-12 | 已修复 | 恒定时间比较、Vertex 模型名校验、原型污染过滤、畸形 URL 不崩、CSRF 同源校验、安全响应头 |
| SEC-13 | 已修复 | install-server.sh 非 root 系统用户 + systemd 沙箱 |
| SEC-14 | 已修复 | cloudflared 固定版本 2026.12.0 + 官方 SHA256 校验 |
| SEC-15 | 已修复 | package-lock.json 已提交，CI npm ci，Actions 固定完整 SHA |
| SEC-16 | 已修复 | 扩展移除 tabs 权限 |

## 测试
- 全部 JS 语法检查通过；原有 test.js 三项 PASS。
- 安全回归 12 项 PASS：无管理令牌 403、带令牌 200、跨站 Origin 403 且无 CORS *、代理头访问管理接口 403、importSheet 拦截内网、config.json 0600、/v1 无令牌 401、无 token.txt。
- 全仓扫描无旧品牌关联字样、无硬编码密钥。

## 已知保留项
- /v1 聊天接口响应仍带 CORS *（接口本身有网关令牌鉴权，跨站调用仍需令牌）。
- 本地 npm audit 被 registry 策略拦截，传递依赖审计未在本机完成；锁文件已固定版本。
- config.json 中上游 Key 仍为明文（0600），后续可考虑 Electron safeStorage 加密。

## 复审（NEW-01 ~ NEW-08，2026-12-07，v1.0.2）

| 编号 | 结果 | 说明 |
| --- | --- | --- |
| NEW-01 | 方案 A：等待上游 | tar 漏洞属 electron-builder 构建期传递依赖，不打入 exe 运行时；不降级 electron-builder、不加 overrides 跨主版本强制覆盖，待上游 26.18.2+/27.x 修复后同步升级。CI 只构建受信任代码、官方 npm 源。 |
| NEW-02 | 方案 A：等待上游 | glob/minimatch Moderate 同为构建期传递依赖，理由同 NEW-01。 |
| NEW-03 | 已修复 | isPrivateIp 剥离方括号、::ffff: 复用 IPv4 判定（含 172.16/12、100.64/10）、解码十六进制映射、fe80::/10 全段覆盖 |
| NEW-04 | 已修复 | fetchJson 响应体默认上限 16MB，超限中断 |
| NEW-05 | 已修复 | isExternal 兼容 [::1]:port，补 x-forwarded-host/forwarded 检查 |
| NEW-06 | 已修复 | 更新执行前校验 newExe 存在 |
| NEW-07 | 已修复 | quota/lastStatus/e.status/when/r.status 补转义，Origin 比对不区分大小写 |
| NEW-08 | 已修复 | .gitignore 与 .env.example 补全 |

本地打包 Node 要求已更新为 22.12+。保留项同上（/v1 CORS、Key 明文 0600 待 safeStorage、exe 未做代码签名）。

## v1.0.3（OBS-01 / OBS-02 / NEW-01~02 方案 B 实测，2026-12-07）

| 编号 | 结果 | 说明 |
| --- | --- | --- |
| OBS-01 | 已修复 | isExternal 的 Host 方括号解析改为 end > 1 判断，畸形 Host: [] 不再返回空串 |
| OBS-02 | 已修复 | 桌面端上游 API Key 与隧道令牌经 Electron safeStorage（Windows DPAPI）加密落盘（enc:v1: 前缀），旧明文配置首次加载自动迁移加密；safeStorage 不可用或 basic_text 后端时保持明文不报错。内存与接口行为不变，/api/state 只回掩码。服务器版 gateway.js 无 Electron，保持 0600 |
| NEW-01/02 | 方案 B 实测 | package.json 加 overrides 强制 tar ^8.1.4、glob ^13.0.6、minimatch ^11.0.10，锁文件已更新（tar 8.1.4 / glob 13.0.7 / minimatch 11.0.10，均超出漏洞版本范围）；本地 npm audit 接口被 registry 策略拦截无法复核，以 CI 打包构建成功为保留条件，构建失败则回退方案 A |
| 代码签名 | 已知项 | 无 Authenticode 证书，未签名；更新流程已有 SHA-256 强制校验，签名待预算/证书 |

验证：假 encrypt/decrypt 注入实测旧明文自动迁移为密文、加 Key 落盘密文、重启解密读回一致、无二次加密；管理接口无令牌/跨站 403、带令牌 200、SSRF 四例拦截、config.json 0600；node test.js 通过。
