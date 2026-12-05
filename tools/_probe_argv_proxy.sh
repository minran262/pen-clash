#!/bin/sh
for pid in $(pidof pen_browser.real); do
  C=$(tr '\000' '\n' < /proc/$pid/cmdline 2>/dev/null)
  case "$C" in
    *--type=*) continue ;;
  esac
  echo "== main pid=$pid =="
  echo "$C" | grep -i -n proxy
  echo "-- total args: $(echo "$C" | wc -l)"
done
