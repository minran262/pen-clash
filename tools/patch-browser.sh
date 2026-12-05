#!/bin/sh
# pen_browser 代理兜底：把 pen_browser 换成 wrapper（带 --proxy-server），原文件保留为 pen_browser.real
# 用法：patch-browser on|off|status
RT="/userdisk/secondary/miniapp/data/mini_app/pkg/8001237796221269/a/assets/browser-runtime"
BIN="$RT/pen_browser"
REAL="$RT/pen_browser.real"
PROXY="http://127.0.0.1:7890"

case "$1" in
  status)
    if [ -f "$REAL" ]; then
      echo "PATCHED (real=$(ls -l "$REAL" | awk '{print $5}')B)"
    else
      echo "ORIGINAL"
    fi
    ;;

  on)
    if [ ! -f "$REAL" ]; then
      mv "$BIN" "$REAL" || { echo "MOVE_FAIL"; exit 2; }
    fi
    cat > "$BIN" <<'EOF'
#!/bin/sh
exec "$(dirname "$0")/pen_browser.real" --proxy-server=http://127.0.0.1:7890 --proxy-bypass-list="127.0.0.1;localhost;::1" "$@"
EOF
    chmod +x "$BIN"
    echo "PATCH_ON"
    ;;

  off)
    if [ -f "$REAL" ]; then
      rm -f "$BIN"
      mv "$REAL" "$BIN"
      chmod +x "$BIN"
      echo "PATCH_OFF"
    else
      echo "ALREADY_ORIGINAL"
    fi
    ;;

  *)
    echo "usage: $0 on|off|status"
    ;;
esac
