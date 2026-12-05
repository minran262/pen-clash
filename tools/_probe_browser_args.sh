#!/bin/sh
P=$(cat /userdisk/penclash/browser.pid 2>/dev/null)
echo "pid_file=$P"
BP=$(pidof pen_browser.real 2>/dev/null | awk '{print $NF}')
echo "browser_pid=$BP"
for pid in $(pidof pen_browser.real); do
  C=$(tr '\000' ' ' < "/proc/$pid/cmdline" 2>/dev/null)
  case "$C" in
    *--type=*) continue ;;
  esac
  echo "== main pid=$pid =="
  echo "$C" | cut -c1-400
  echo "-- proxy arg present: $(echo "$C" | grep -c -- '--proxy-server')"
done
echo "== listening 7890 =="
cat /proc/net/tcp | awk 'NR>1 {print $2}' | grep -c ':1ED2' || echo none
