#!/bin/sh
RT=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269/a/assets/browser-runtime/pen_browser
echo "== before =="
head -c 80 "$RT"
echo
cp -f /tmp/wrap_diag.sh "$RT"
chmod 755 "$RT"
echo "== after =="
head -c 200 "$RT"
echo
echo "== kill old browser =="
kill -9 $(pidof pen_browser.real) 2>/dev/null
echo KILLED
