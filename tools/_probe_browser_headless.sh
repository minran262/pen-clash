#!/bin/sh
# 直接调用被包装过的 pen_browser（headless），验证浏览器本体是否真的走了 7890
RT=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269/a/assets/browser-runtime
cd "$RT" || exit 3
echo "== wrapper head =="
head -c 200 pen_browser
echo
echo "== run headless =="
timeout 40 ./pen_browser --headless=new --no-sandbox --disable-gpu --user-data-dir=/tmp/pbtest \
  --dump-dom https://www.google.com/generate_204 > /tmp/dom.txt 2> /tmp/dom.err
echo "rc=$?"
echo "dom_size=$(wc -c < /tmp/dom.txt)"
head -c 120 /tmp/dom.txt
echo
echo "== core log tail =="
tail -n 4 /userdisk/penclash/core.log | cut -c1-140
