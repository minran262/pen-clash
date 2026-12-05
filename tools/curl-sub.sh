#!/bin/sh
U=$(/bin/cat /tmp/pc_sub_url.txt)
U=$(echo "$U" | /usr/bin/tr -d '\r\n')
echo "url len=${#U}"
/bin/curl -sSL --connect-timeout 10 --max-time 60 -A clash.meta/1.19.34 -o /tmp/sub_test.yaml -w "HTTP=%{http_code} SIZE=%{size_download}\n" "$U"
echo "--- head ---"
/usr/bin/head -c 400 /tmp/sub_test.yaml
echo
echo "--- proxy count ---"
/bin/grep -c "type:" /tmp/sub_test.yaml
