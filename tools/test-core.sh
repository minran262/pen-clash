#!/bin/sh
# 用最小配置起 mihomo，验证：端口监听 / REST API / 通过 HTTP 代理出去
DIR=/userdisk/penclash
CORE=$DIR/core/mihomo
kill -9 $(pidof mihomo) 2>/dev/null
mkdir -p "$DIR/profiles"
cd "$DIR"
nohup "$CORE" -d "$DIR" -f /tmp/min.yaml > /tmp/mihomo.log 2>&1 &
sleep 4
echo "--- pid ---"; pidof mihomo
echo "--- log ---"; /bin/tail -n 12 /tmp/mihomo.log
echo "--- version api ---"
/bin/curl -sS --max-time 5 http://127.0.0.1:9090/version; echo
echo "--- via proxy (bilibili api) ---"
/bin/curl -sS --max-time 12 -x http://127.0.0.1:7890 -o /tmp/pc_test.json -w 'http=%{http_code} size=%{size_download}\n' https://api.bilibili.com/x/web-interface/nav
echo "--- direct (baseline) ---"
/bin/curl -sS --max-time 12 -o /dev/null -w 'http=%{http_code}\n' https://api.bilibili.com/x/web-interface/nav
