#!/bin/sh
D=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269/data/browser/chromium
echo "== logs =="
ls -lt "$D"/run-logs 2>/dev/null | head -n 6
L=$(ls -t "$D"/run-logs/segment-* 2>/dev/null | head -n 1)
echo "latest=$L"
echo "== proxy lines =="
grep -ai -E "proxy|ERR_|net_error|dns" "$L" 2>/dev/null | tail -n 12 | cut -c1-180
echo "== url lines =="
grep -ai -E "https?://" "$L" 2>/dev/null | tail -n 8 | cut -c1-160
echo "== tcp conns to 7890 =="
sed -n '2,$p' /proc/net/tcp | awk '{print $2, $3, $4}' | grep -i 1ED2 | head -n 5
