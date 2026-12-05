#!/bin/sh
# 列出已装小程序与疑似浏览器主 app
P=/userdata/miniapp/data/mini_app/pkg/packages.json
echo "== names =="
tr ',' '\n' < "$P" | grep -E '"name"|"appid"|"version"' | head -n 60
echo "== browser-ish dirs =="
ls /userdisk/secondary/miniapp/data/mini_app/pkg/ 2>/dev/null
