#!/bin/sh
for pid in $(pidof pen_browser.real); do
  C=$(tr '\000' '\n' < /proc/$pid/cmdline 2>/dev/null)
  case "$C" in
    *--type=*) continue ;;
  esac
  echo "== pid=$pid =="
  echo "$C"
done
