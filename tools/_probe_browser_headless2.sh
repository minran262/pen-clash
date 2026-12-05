#!/bin/sh
RT=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269/a/assets/browser-runtime
cd "$RT" || exit 3
which timeout || echo "NO_TIMEOUT"
rm -f /tmp/dom.txt /tmp/dom.err
./pen_browser --headless=new --no-sandbox --disable-gpu --user-data-dir=/tmp/pbtest \
  --dump-dom https://www.google.com/generate_204 > /tmp/dom.txt 2> /tmp/dom.err &
BGPID=$!
sleep 25
kill -9 $BGPID 2>/dev/null
echo "dom_size=$(wc -c < /tmp/dom.txt)"
head -c 160 /tmp/dom.txt
echo
echo "== err head =="
head -c 300 /tmp/dom.err
echo
echo "== core log google =="
grep -a google /userdisk/penclash/core.log | tail -n 3 | cut -c1-140
