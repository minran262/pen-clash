#!/bin/sh
BK=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269
echo "== contract keys with network/proxy/override =="
grep -a -o -i '"[a-z0-9_.-]*\(proxy\|override\|network\|dns\)[a-z0-9_.-]*"' "$BK/a/assets/browser-launch-contract.json" 2>/dev/null | sort | uniq -c | sort -rn | head -n 20
echo "== app json files =="
ls "$BK/a/assets" | head -n 20
echo "== grep override in assets json =="
for f in "$BK"/a/assets/*.json; do
  c=$(grep -a -c -i 'proxyoverride\|proxy_override' "$f" 2>/dev/null)
  echo "$(basename $f): $c"
done
