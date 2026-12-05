#!/bin/sh
# 探测哪些 GitHub 镜像可达（本机 github.com 直连被拒）
U="MetaCubeX/mihomo/releases/download/v1.19.34/mihomo-linux-arm64-v1.19.34.gz"
for P in \
  "https://ghproxy.net/https://github.com/$U" \
  "https://ghfast.top/https://github.com/$U" \
  "https://gh-proxy.com/https://github.com/$U" \
  "https://mirror.ghproxy.com/https://github.com/$U" \
  "https://hub.gitmirror.com/https://github.com/$U" ; do
  CODE=$(/bin/curl -sS -o /dev/null -w '%{http_code}' --connect-timeout 8 --max-time 25 -I "$P" 2>/dev/null)
  echo "$CODE  $P"
done
