#!/bin/sh
N=/userdisk/penclash/netlog.json
python3 - "$N" <<'PY' 2>/dev/null || echo "NO_PYTHON"
import json, sys, collections
p = sys.argv[1]
d = json.load(open(p))
events = d.get("events", [])
types = d.get("constants", {}).get("logEventTypes", {})
num2name = {}
for k, v in types.items():
    num2name[v] = k
pc = collections.Counter()
for e in events:
    t = num2name.get(e.get("type"), str(e.get("type")))
    params = e.get("params") or {}
    if t.startswith(("SOCKET", "CONNECT_JOB", "PROXY_", "URL_REQUEST", "HOST_RESOLVER")) or "proxy" in json.dumps(params).lower():
        key = (t, json.dumps({k: params[k] for k in list(params)[:4]})[:120])
        pc[key] += 1
for (t, prm), c in pc.most_common(18):
    print(c, t, prm)
PY
