#!/bin/sh
# 等「元素周期表」主浏览器（LVGL / pen_browser）起来，记录进程树与关键环境变量
LOG=/userdisk/penclash/browser_probe.log
: > "$LOG"
echo "start $(date)" >> "$LOG"
i=0
while [ "$i" -lt 300 ]; do
  PIDS=""
  for p in /proc/[0-9]*; do
    [ -r "$p/cmdline" ] || continue
    C=$(tr '\0' ' ' < "$p/cmdline" 2>/dev/null)
    case "$C" in
      *pen_browser*|*browser-supervisor*|*browser-runtime*) PIDS="$PIDS ${p#/proc/}" ;;
    esac
  done
  if [ -n "$PIDS" ]; then
    echo "FOUND at $(date)" >> "$LOG"
    for pid in $PIDS; do
      echo "=== pid=$pid" >> "$LOG"
      echo "cmd: $(tr '\0' ' ' < /proc/$pid/cmdline)" >> "$LOG"
      echo "ppid: $(awk '{print $4}' /proc/$pid/stat 2>/dev/null)" >> "$LOG"
      echo "env:" >> "$LOG"
      tr '\0' '\n' < /proc/$pid/environ 2>/dev/null | grep -i -E 'proxy|DISPLAY|HOME|PATH' >> "$LOG"
    done
    echo "--- ps ---" >> "$LOG"
    ps | grep -E 'pen_browser|browser-supervisor|miniapp|runDictPen' >> "$LOG"
    echo "--- mounts ---" >> "$LOG"
    grep -E 'runDictPen|browser' /proc/mounts >> "$LOG"
    echo "--- done ---" >> "$LOG"
    exit 0
  fi
  i=$((i+1))
  sleep 1
done
echo "timeout no browser" >> "$LOG"
