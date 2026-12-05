#!/bin/sh
# 后台观察：pen_browser 是否带 --proxy-server、以及 core.log 里的 google 流量
OUT=/userdisk/penclash/watch2.log
: > "$OUT"
i=0
while [ $i -lt 120 ]; do
  i=$((i+1))
  for p in /proc/[0-9]*; do
    pid=${p#/proc/}
    if [ -r "$p/cmdline" ]; then
      cmd=$(tr '\0' ' ' < "$p/cmdline" 2>/dev/null)
      case "$cmd" in
        *pen_browser*)
          echo "[$i] pid=$pid ppid=$(cut -d' ' -f4 /proc/$pid/stat 2>/dev/null) cmd=$(echo "$cmd" | cut -c1-140)" >> "$OUT"
          echo "    proxy_args=$(echo "$cmd" | grep -c -- '--proxy-server')" >> "$OUT"
          ;;
      esac
    fi
  done
  grep -a google /userdisk/penclash/core.log 2>/dev/null | tail -n 1 >> "$OUT"
  sleep 5
done
echo "WATCH_DONE" >> "$OUT"
