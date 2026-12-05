#!/bin/sh
echo "== misc =="
grep -i tun /proc/misc || echo NO_TUN_MISC
echo "== modules =="
ls /sys/module | grep -i tun || echo NO_TUN_MODULE
echo "== modules dir =="
ls /lib/modules/$(uname -r) 2>/dev/null | head -n 10 || echo NO_MODULES
echo "== dev =="
ls -l /dev/net 2>/dev/null || echo NO_DEV_NET
echo "== insmod? =="
ls /sbin/insmod /bin/insmod 2>/dev/null || echo NO_INSMOD
echo "== capabilities =="
grep Cap /proc/self/status
