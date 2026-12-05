#!/bin/sh
echo "== one app pkg dir =="
ls -la /userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269 2>/dev/null
echo "== another (bili) =="
ls -la /userdisk/secondary/miniapp/data/mini_app/pkg/8001795325325326 2>/dev/null | head -n 12
echo "== /userdata/miniapp/data/mini_app =="
ls -la /userdata/miniapp/data/mini_app | head -n 12
echo "== find dirs named data under pkg (depth 2) =="
find /userdisk/secondary/miniapp/data/mini_app/pkg -maxdepth 2 -type d -name data 2>/dev/null | head -n 15
