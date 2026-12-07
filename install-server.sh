#!/usr/bin/env bash
# Gateway 服务器一键安装（Linux）
# 用法：在 gateway.js 所在目录运行  bash install-server.sh
# 做什么：装到 /opt/gateway，生成网关令牌，建 systemd 服务并启动。
# 不联网下载任何东西（Node.js 需已安装），不包含任何 API Key。
set -euo pipefail
umask 077

SRC_DIR="$(cd "$(dirname "$0")" && pwd)"
DEST="/opt/gateway"
PORT="${GATEWAY_PORT:-3427}"
if ! printf '%s' "$PORT" | grep -Eq '^[0-9]+$' || [ "$PORT" -lt 1 ] || [ "$PORT" -gt 65535 ]; then
  echo "端口无效：$PORT（须为 1-65535 的整数）"
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "没找到 Node.js。请先安装 Node.js 18 或更新版本，再重新运行本脚本。"
  exit 1
fi

if ! id gateway >/dev/null 2>&1; then
  useradd --system --no-create-home --shell /usr/sbin/nologin gateway
fi
mkdir -p "$DEST"
cp "$SRC_DIR/gateway.js" "$DEST/gateway.js"

if [ ! -f "$DEST/config.json" ]; then
  TOKEN="$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  cat > "$DEST/config.json" <<EOF
{
  "host": "127.0.0.1",
  "port": $PORT,
  "gatewayToken": "$TOKEN",
  "requireToken": true,
  "externalAccess": false,
  "allowRemoteSettings": false,
  "timeoutSec": 120,
  "redact": true,
  "logFile": "usage.jsonl",
  "providers": [
    { "id": "nvidia", "baseUrl": "https://integrate.api.nvidia.com/v1", "apiKey": "", "models": ["nvidia/nemotron-3.5-super-vl-120b-a12b"] },
    { "id": "cohere", "baseUrl": "https://api.cohere.ai/compatibility/v1", "apiKey": "", "models": ["command-a-03-2025"] },
    { "id": "cloudflare", "baseUrl": "https://api.cloudflare.com/client/v4/accounts/YOUR_ACCOUNT_ID/ai/v1", "apiKey": "", "models": ["@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/meta/llama-3.2-3b-instruct"] }
  ],
  "groups": { "free-eco": [
    "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
    "cohere/command-a-03-2025",
    "cloudflare/@cf/meta/llama-4-scout-17b-16e-instruct",
    "cloudflare/@cf/meta/llama-3.2-3b-instruct"
  ] }
}
EOF
  chmod 600 "$DEST/config.json"
  echo "已生成网关令牌（请保存好，软件里 API Key 填它）：$TOKEN"
else
  echo "已有 config.json，保留不动。"
fi

chown -R gateway:gateway "$DEST"
chmod 700 "$DEST"

cat > /etc/systemd/system/gateway.service <<EOF
[Unit]
Description=Gateway
After=network.target

[Service]
User=gateway
Group=gateway
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=$DEST
ExecStart=$(command -v node) $DEST/gateway.js
WorkingDirectory=$DEST
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now gateway
sleep 2
systemctl is-active gateway

echo ""
echo "安装完成。网关只监听本机 127.0.0.1:$PORT（外网进不来，更安全）。"
echo "下一步："
echo "1. 在服务器本机或经 SSH 隧道打开 http://127.0.0.1:$PORT/settings 粘贴三家 API Key 并保存。"
echo "2. 软件接口地址填 http://127.0.0.1:$PORT/v1，API Key 填上面生成的网关令牌，模型填 group/free-eco。"
echo "3. 想从外网用：推荐 Cloudflare Tunnel 指向 http://127.0.0.1:$PORT，并在设置页打开外网访问；教程见 docs/TUTORIAL.md。"
