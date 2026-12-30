#!/usr/bin/env bash
# 3D 갤러리를 이 컴퓨터에서 켠다. 사용법: bin/start.sh [포트]   (기본 8792)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; RUN="$ROOT/.run"; PORT="${1:-8792}"
mkdir -p "$RUN"
# 001 관리 화면에서 고친 해설이 있으면 가져온다.
SRC="$ROOT/../001/audio"
if [ -f "$SRC/guide.js" ] && ! cmp -s "$SRC/guide.js" "$ROOT/audio/guide.js"; then cp "$SRC"/*.mp3 "$SRC/guide.js" "$ROOT/audio/"; echo "001의 새 해설을 가져왔습니다."; fi
if [ -f "$RUN/server.pid" ] && ps -p "$(cat "$RUN/server.pid")" -o command= 2>/dev/null | grep -qF "$ROOT/bin/serve.py"; then
  echo "이미 켜져 있습니다.  http://localhost:$(cat "$RUN/server.port")/"; exit 0; fi
if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then echo "포트 $PORT 를 다른 프로그램이 쓰고 있습니다. 다른 번호로 켜세요: bin/start.sh 8793" >&2; exit 1; fi
nohup python3 "$ROOT/bin/serve.py" "$PORT" >"$RUN/server.log" 2>&1 </dev/null &
echo $! >"$RUN/server.pid"; echo "$PORT" >"$RUN/server.port"
for _ in $(seq 1 25); do curl -sfo /dev/null "http://127.0.0.1:$PORT/" && { echo "3D 갤러리  http://localhost:$PORT/"; echo "끄기       bin/stop.sh"; exit 0; }; sleep 0.2; done
echo "켜지지 않았습니다. 기록: $RUN/server.log" >&2; exit 1
