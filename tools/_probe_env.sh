#!/bin/sh
MP=$(pidof miniapp)
echo "miniapp=$MP"
tr '\0' '\n' < /proc/$MP/environ 2>/dev/null | grep -E '^(LD_LIBRARY_PATH|PATH)=' | cut -c1-200
RT=/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269/a/assets/browser-runtime
LIBS=$(dirname "$RT")
echo "libs dir guess=$LIBS"
ls "$LIBS" 2>/dev/null | head -n 5
