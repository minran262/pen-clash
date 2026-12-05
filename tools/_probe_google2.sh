#!/bin/sh
C=/bin/curl
echo "== direct google =="
$C -sS -o /dev/null -w 'google_direct=%{http_code} t=%{total_time}\n' --max-time 10 https://www.google.com/generate_204
echo "== direct bing =="
$C -sS -o /dev/null -w 'bing_direct=%{http_code}\n' --max-time 10 https://www.bing.com
echo "== dns =="
cat /etc/resolv.conf
which nslookup dig host 2>/dev/null
echo "== proxy test google via 7890 (again) =="
$C -x http://127.0.0.1:7890 -sS -o /dev/null -w 'google_proxy=%{http_code}\n' --max-time 12 https://www.google.com
