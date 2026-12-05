#!/bin/sh
# 观察 pen_browser 启动：记录其 env 里的 proxy 变量数量，并在之后两次采样 mihomo /connections
LOG=/userdisk/penclash/browser_probe2.log
: > "$LOG"
echo "watch start $(date)" >> "$LOG"
i=0
while [ "$i" -lt 240 ]; do
  PID=""
  for p in /proc/[0-9]*; do
    [ -r "$p/cmdline" ] || continue
    C=$(tr '\0' ' ' < "$p/cmdline" 2>/dev/null)
    case "$C" in
      *pen_browser*) PID=${p#/proc/}; break ;;
    esac
  done
  if [ -n "$PID" ]; then
    echo "FOUND pid=$PID $(date)" >> "$LOG"
    echo "cmd: $(tr '\0' ' ' < /proc/$PID/cmdline)" >> "$LOG"
    echo "ppid: $(awk '{print $4}' /proc/$PID/stat 2>/dev/null)" >> "$LOG"
    echo "proxy_env_count: $(tr '\0' '\n' < /proc/$PID/environ 2>/dev/null | grep -ci proxy)" >> "$LOG"
    tr '\0' '\n' < /proc/$PID/environ 2>/dev/null | grep -i proxy >> "$LOG"
    sleep 12
    /bin/curl -sS --max-time 5 http://127.0.0.1:9090/connections -o /tmp/pc_conn1.json
    echo "conn1:" >> "$LOG"
    head -c 700 /tmp/pc_conn1.json >> "$LOG"
    echo "" >> "$LOG"
    sleep 10
    /bin/curl -sS --max-time 5 http://127.0.0.1:9090/connections -o /tmp/pc_conn2.json
    echo "conn2:" >> "$LOG"
    head -c 700 /tmp/pc_conn2.json >> "$LOG"
    echo "" >> "$LOG"
    echo "--- done ---" >> "$LOG"
    exit 0
  fi
  i=$((i+1))
  sleep 1
done
echo "timeout: no pen_browser" >> "$LOG"
