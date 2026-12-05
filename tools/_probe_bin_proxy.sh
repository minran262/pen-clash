#!/bin/sh
B=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269/a/assets/browser-runtime/pen_browser.real
echo "== switch-like proxy tokens =="
grep -a -o -E '\-\-[a-z0-9-]*proxy[a-z0-9-]*' "$B" | sort | uniq -c | sort -rn | head -n 20
echo "== pen proxy tokens =="
grep -a -o -E 'pen[_-][a-z0-9_-]*proxy[a-z0-9_-]*' "$B" | sort | uniq -c | head -n 10
echo "== proxy_server / http_proxy literals =="
grep -a -o -E '(http|https|all|socks)_proxy' "$B" | sort | uniq -c | head -n 10
echo "== proxy-override-rules =="
grep -a -o -E 'proxy[a-z-]{0,20}override[a-z-]{0,20}' "$B" | sort | uniq -c | head -n 10
