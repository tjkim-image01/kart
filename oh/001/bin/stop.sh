#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; F="$ROOT/.run/server.pid"
if [ -f "$F" ] && ps -p "$(cat "$F")" -o command= 2>/dev/null | grep -qF "$ROOT/admin/server.py"; then kill "$(cat "$F")"; echo "껐습니다."; else echo "켜져 있지 않습니다."; fi
rm -f "$F" "$ROOT/.run/server.port"
