#!/bin/sh
# 分析浏览器 netlog：代理是否被使用、请求失败原因
N=/userdisk/penclash/netlog.json
echo "== netlog =="
ls -l "$N" 2>/dev/null || { echo NO_NETLOG; exit 0; }
echo "== proxy constants =="
grep -o -E '"(PROXY_CONFIG_|USING_PROXY|PROXY_SERVER|CONNECT_|PROXY_RESOLUTION_)[A-Z_]*"' "$N" | sort | uniq -c | sort -rn | head -n 12
echo "== errors =="
grep -o -E '"net_error":-?[0-9]+' "$N" | sort | uniq -c | sort -rn | head -n 8
echo "== google mentions =="
grep -o -E '[a-z0-9.-]*google[a-z0-9./:-]*' "$N" | sort | uniq -c | sort -rn | head -n 8
echo "== proxy server mentions =="
grep -o -E '127\.0\.0\.1:7890' "$N" | wc -l
echo "== core.log google =="
grep -a google /userdisk/penclash/core.log | tail -n 3 | cut -c1-140
