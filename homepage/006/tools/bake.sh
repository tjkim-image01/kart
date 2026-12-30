#!/usr/bin/env bash
# 장면을 짓고 빛 열두 장을 계산해 img/light 에 넣는다. 20분쯤 걸린다. 사용법: tools/bake.sh <임시폴더>
set -e; T="$1"; D="$(cd "$(dirname "$0")/.." && pwd)"; B=/Applications/Blender.app/Contents/MacOS/Blender; mkdir -p "$T" "$D/img/light"
$B -b --factory-startup -P "$D/tools/build.py" -- glb "$T/b.glb" >/dev/null 2>&1; cp "$T/b.glb" "$D/src/space.glb"
one() {   # 상태(a 그림이 오기 전, b 온 뒤) 묶음 크기 표본
  $B -b "$T/b.blend" -P "$D/tools/bake.py" -- "$2" "$3" "$4" "$T/$2$1.png" $([ $1 = a ] && echo a) 2>&1 | grep -i "BAKED\|error"; cwebp -quiet -q 88 -m 6 "$T/$2$1.png" -o "$D/img/light/$2$1.webp"; }
one b r0 2048 112; one b hub 4096 80; one b floor 2048 112; one a r0 1024 112; for g in r1 r2 r3 r4; do one b $g 2048 112; one a $g 1024 112; done; echo DONE
