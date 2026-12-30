#!/usr/bin/env bash
# 홈페이지 미리보기와 오디오 가이드 관리 화면을 이 컴퓨터에서 켠다.
# 사용법: bin/start.sh [포트]   (기본 8793)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; RUN="$ROOT/.run"; PORT="${1:-8793}"
mkdir -p "$RUN"
show() { echo "홈페이지   http://localhost:$1/"; echo "관리 화면  http://localhost:$1/admin/"; echo "끄기       bin/stop.sh"; }
running() { ps -p "$1" -o command= 2>/dev/null | grep -qF "$ROOT/admin/server.py"; }
if [ -f "$RUN/server.pid" ] && running "$(cat "$RUN/server.pid")"; then echo "이미 켜져 있습니다."; show "$(cat "$RUN/server.port")"; exit 0; fi
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null || { echo "ffmpeg 가 필요합니다: brew install ffmpeg" >&2; exit 1; }
if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then echo "포트 $PORT 를 다른 프로그램이 쓰고 있습니다. 다른 번호로 켜세요: bin/start.sh 8794" >&2; exit 1; fi
if ! "$ROOT/.venv/bin/python" -c 'import edge_tts' 2>/dev/null; then
  echo "처음 한 번 음성 도구를 설치합니다."
  python3 -m venv "$ROOT/.venv"; "$ROOT/.venv/bin/pip" install -q --disable-pip-version-check edge-tts
fi
nohup "$ROOT/.venv/bin/python" "$ROOT/admin/server.py" "$PORT" >"$RUN/server.log" 2>&1 </dev/null &
echo $! >"$RUN/server.pid"; echo "$PORT" >"$RUN/server.port"
for _ in $(seq 1 25); do curl -sfo /dev/null "http://127.0.0.1:$PORT/" && { show "$PORT"; exit 0; }; sleep 0.2; done
echo "켜지지 않았습니다. 기록: $RUN/server.log" >&2; tail -5 "$RUN/server.log" >&2; exit 1
