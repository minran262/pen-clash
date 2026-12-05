#!/bin/sh
BK=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269
PR=$BK/data/browser/chromium/profile
echo "== preferences proxy =="
grep -a -o '"proxy"[^,}]*' "$PR/Preferences" 2>/dev/null | head -n 5
grep -a -i -o 'proxy[^,]\{0,40\}' "$PR/Preferences" 2>/dev/null | head -n 8
echo "== app js proxy strings =="
for f in "$BK"/a/app.js* "$BK"/a/index.js*; do
  [ -f "$f" ] || continue
  echo "-- $f: $(grep -a -c -i proxy "$f" 2>/dev/null)"
done
echo "== contract proxy =="
grep -a -o -i 'proxy[^,]\{0,60\}' "$BK/a/assets/browser-launch-contract.json" 2>/dev/null | head -n 6
