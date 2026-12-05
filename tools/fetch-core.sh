#!/bin/sh
# 在笔上下载并解压 mihomo（走 gh-proxy.com 镜像，本机直连 github 被拒）
set -e
URL="https://gh-proxy.com/https://github.com/MetaCubeX/mihomo/releases/download/v1.19.34/mihomo-linux-arm64-v1.19.34.gz"
DIR=/userdisk/penclash/core
mkdir -p "$DIR"
cd "$DIR"
echo "downloading..."
/bin/curl -sSL --connect-timeout 10 --max-time 600 -o mihomo.gz "$URL"
echo "rc=$? size=$(/bin/ls -l mihomo.gz | /usr/bin/awk '{print $5}')"
/bin/gzip -dc mihomo.gz > mihomo
/bin/chmod +x mihomo
/bin/ls -l mihomo
./mihomo -v
