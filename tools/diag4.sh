#!/bin/sh
L=/userdata/applog/YD_PEN_APP.log
echo "=== PC lines ==="
/bin/grep -a PC "$L" | /usr/bin/tail -n 20
echo
echo "=== core log tail ==="
/usr/bin/tail -n 15 /userdisk/penclash/core.log 2>/dev/null
echo
echo "=== core pid ==="
/bin/pidof mihomo
