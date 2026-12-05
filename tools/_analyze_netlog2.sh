#!/bin/sh
N=/userdisk/penclash/netlog.json
echo "== proxy list resolved =="
grep -a -o '.\{0,80\}RESOLVED_PROXY_LIST.\{0,500\}' "$N" | head -n 2
echo
echo "== config changed =="
grep -a -o '.\{0,60\}PROXY_CONFIG_CHANGED.\{0,600\}' "$N" | head -n 2
echo
echo "== connect jobs =="
grep -a -o '"endpoint_address":"[^"]*"' "$N" | sort | uniq -c | sort -rn | head -n 8
echo
echo "== refused errors context =="
grep -a -o '.\{0,200\}"net_error":-102.\{0,120\}' "$N" | head -n 2
