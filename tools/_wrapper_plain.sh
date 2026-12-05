#!/bin/sh
DIR=$(cd "$(dirname "$0")" && pwd)
exec "$DIR/pen_browser.real" --proxy-server=http://127.0.0.1:7890 --proxy-bypass-list="127.0.0.1;localhost;::1" "$@"
