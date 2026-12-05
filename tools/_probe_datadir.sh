#!/bin/sh
echo "== /userdisk top =="
ls -la /userdisk | head -n 30
echo "== /userdata/miniapp/data =="
ls -la /userdata/miniapp/data 2>/dev/null | head -n 20
echo "== /userdata/miniapp =="
ls -la /userdata/miniapp 2>/dev/null | head -n 20
echo "== secondary miniapp data =="
ls -la /userdisk/secondary/miniapp/data 2>/dev/null | head -n 20
echo "== example app data dirs =="
ls -la /userdisk/secondary/miniapp/data/mini_app 2>/dev/null | head -n 20
