#!/bin/sh
B=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269/a/assets/browser-runtime/pen_browser.real
echo "== proxy occurrences =="
grep -a -o 'proxy' "$B" | wc -l
echo "== ProxyServer / proxy_resolution =="
grep -a -o -E 'Proxy(Server|Config|Resolution|Chain|Rules)' "$B" | sort | uniq -c | head -n 10
echo "== switch literal --proxy-server (any context) =="
grep -a -o -E '.{0,12}proxy-server.{0,12}' "$B" | head -n 5
echo "== no-proxy-server =="
grep -a -o -E '.{0,8}no-proxy-server.{0,8}' "$B" | head -n 5
