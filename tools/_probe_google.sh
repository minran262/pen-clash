#!/bin/sh
C=/bin/curl
echo "== through proxy =="
$C -x http://127.0.0.1:7890 -sS -o /dev/null -w 'google=%{http_code} t=%{time_total}\n' --max-time 15 https://www.google.com/generate_204
$C -x http://127.0.0.1:7890 -sS -o /dev/null -w 'gstatic=%{http_code} t=%{time_total}\n' --max-time 15 https://www.gstatic.com/generate_204
echo "== direct =="
$C -sS -o /dev/null -w 'direct=%{http_code}\n' --max-time 8 https://www.gstatic.com/generate_204
echo "== mounts =="
/bin/grep -c runDictPen /proc/mounts
echo "== browser =="
ps | grep pen_browser | grep -v grep | sed 's/^\(.\{0,110\}\).*/\1/'
