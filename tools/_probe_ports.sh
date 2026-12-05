#!/bin/sh
BP=$(pidof pen_browser.real | awk '{for(i=1;i<=NF;i++) print $i}' | head -n 1)
echo "browser pid=$BP"
echo "== listening sockets (all) =="
awk 'NR>1 && $4=="0A" {print $2}' /proc/net/tcp
echo "== browser fds -> sockets =="
ls -l /proc/$BP/fd 2>/dev/null | grep -c socket
for p in $(pidof pen_browser.real); do
  n=$(ls -l /proc/$p/fd 2>/dev/null | grep -c socket)
  echo "pid $p sockets=$n"
done
echo "== cmdline flags =="
C=$(tr '\000' ' ' < /proc/$BP/cmdline)
echo "$C" | tr ' ' '\n' | grep -E '^--(proxy|remote|no-proxy|host-resolver|disable-features)' | head -n 12
