#!/bin/sh
RT=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269/a/assets/browser-runtime
export LD_LIBRARY_PATH="$RT/lib:/oem/YoudaoDictPen/output/libs:/etc/miniapp/jsapis"
cd "$RT" || exit 3
rm -f /tmp/h6.log
./pen_browser --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage \
  --proxy-server=http://127.0.0.1:7890 \
  --user-data-dir=/tmp/pbt6 http://example.com/ > /tmp/h6.log 2>&1 &
P=$!
sleep 20
echo "alive=$(kill -0 $P 2>/dev/null && echo yes || echo no)"
kill -9 $P 2>/dev/null
echo "== log tail =="
tail -n 6 /tmp/h6.log | cut -c1-160
echo "== mihomo example.com =="
grep -a example.com /userdisk/penclash/core.log | tail -n 3 | cut -c1-160
echo "== mihomo last lines =="
tail -n 3 /userdisk/penclash/core.log | cut -c1-140
