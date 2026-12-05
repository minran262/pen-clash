#!/bin/sh
RT=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269/a/assets/browser-runtime
export LD_LIBRARY_PATH=/oem/YoudaoDictPen/output/libs::/etc/miniapp/jsapis:/etc/miniapp/messageknife
cd "$RT" || exit 3
rm -f /tmp/dom3.txt /tmp/dom3.err
./pen_browser --headless=new --no-sandbox --disable-gpu --user-data-dir=/tmp/pbt3 \
  --dump-dom https://www.google.com/generate_204 > /tmp/dom3.txt 2> /tmp/dom3.err &
P=$!
sleep 30
kill -9 $P 2>/dev/null
echo "dom_size=$(wc -c < /tmp/dom3.txt)"
head -c 200 /tmp/dom3.txt
echo
echo "== err =="
head -c 240 /tmp/dom3.err
echo
echo "== google in core.log =="
grep -a google /userdisk/penclash/core.log | tail -n 2 | cut -c1-160
