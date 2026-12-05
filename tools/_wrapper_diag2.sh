#!/bin/sh
DIR=$(cd "$(dirname "$0")" && pwd)
exec "$DIR/pen_browser.real" --proxy-server=http://127.0.0.1:7890 --disable-quic \
  --remote-debugging-port=9222 --remote-allow-origins=* \
  --log-net-log=/userdisk/penclash/netlog.json --net-log-capture-mode=Everything "$@"
