#!/bin/sh
RT=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269/a/assets/browser-runtime
export LD_LIBRARY_PATH="$RT/lib:/oem/YoudaoDictPen/output/libs:/etc/miniapp/jsapis"
cd "$RT" || exit 3
rm -f /tmp/dom4.txt /tmp/dom4.err
./pen_browser --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage \
  --user-data-dir=/tmp/pbt4 --dump-dom https://www.google.com/generate_204 > /tmp/dom4.txt 2> /tmp/dom4.err &
P=$!
sleep 35
kill -9 $P 2>/dev/null
echo "dom_size=$(wc -c < /tmp/dom4.txt)"
head -c 120 /tmp/dom4.txt
echo
echo "== err =="
head -c 300 /tmp/dom4.err
echo
echo "== google core.log tail =="
grep -a google /userdisk/penclash/core.log | tail -n 2 | cut -c1-140
