#!/bin/sh
T=/usr/bin/runDictPen
i=0
while [ $i -lt 12 ]; do
  /bin/mountpoint -q $T || break
  /usr/bin/killall -9 runDictPen 2>/dev/null
  kill -9 $(pidof miniapp) 2>/dev/null
  /bin/umount -l $T 2>/dev/null
  i=$((i+1))
  sleep 0.3
done
echo "final_mounts=$(/bin/grep -c $T /proc/mounts)"
