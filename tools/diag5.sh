#!/bin/sh
L=/userdata/applog/YD_PEN_APP.log
echo "=== AT/PC lines (last 15) ==="
/bin/grep -aE "AT |PC " "$L" | /usr/bin/tail -n 15
echo
echo "=== sub url file ==="
/usr/bin/wc -c /tmp/pc_sub_url.txt 2>&1
/usr/bin/head -c 60 /tmp/pc_sub_url.txt 2>&1
echo
echo "=== profiles ==="
/bin/ls -l /userdisk/penclash/profiles/
echo "=== core pid ==="
/bin/pidof mihomo
