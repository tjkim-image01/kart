#!/usr/bin/env bash
# 목록에 쓰는 미리보기 그림을 찍는다. 런처가 켜져 있어야 한다.
# 사용법: bin/shots.sh              그림이 없는 사이트만
#         bin/shots.sh oh/001 ...   지정한 사이트를 다시
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; PORT="$(cat "$ROOT/.run/server.port" 2>/dev/null)" || { echo "먼저 런처를 켜세요: bin/start.sh" >&2; exit 1; }
command -v agent-browser >/dev/null && command -v ffmpeg >/dev/null || { echo "agent-browser 와 ffmpeg 가 필요합니다." >&2; exit 1; }
if [ $# -eq 0 ]; then
  for f in "$ROOT"/../*/[0-9][0-9][0-9]/index.html; do s="$(basename "$(dirname "$(dirname "$f")")")/$(basename "$(dirname "$f")")"; [ -f "$ROOT/img/${s/\//-}.jpg" ] || set -- "$@" "$s"; done
fi
[ $# -gt 0 ] || { echo "새로 찍을 사이트가 없습니다."; exit 0; }
TMP="$(mktemp -d)"; B=(agent-browser --session kart-launcher-shots); trap '"${B[@]}" close >/dev/null 2>&1 || true; rm -rf "$TMP"' EXIT
"${B[@]}" set viewport 1440 900 >/dev/null
for s in "$@"; do
  "${B[@]}" open "http://localhost:$PORT/$s/" >/dev/null; "${B[@]}" wait 5000 >/dev/null
  "${B[@]}" screenshot "$TMP/a.png" >/dev/null
  ffmpeg -v error -y -i "$TMP/a.png" -vf scale=1200:-1 -q:v 4 "$ROOT/img/${s/\//-}.jpg"; echo "$s"
done
