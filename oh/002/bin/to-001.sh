#!/usr/bin/env bash
# 3D 갤러리를 001 홈페이지 첫 화면에 넣을 사본(001/gallery)으로 옮긴다. 갤러리를 고친 뒤에 한 번 돌린다.
# 작품 사진과 해설은 옮기지 않고 001의 img/, audio/ 를 함께 쓴다.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; TO="$ROOT/../001/gallery"
mkdir -p "$TO"
rsync -a --delete "$ROOT/src" "$ROOT/lib" "$TO/"
cp "$ROOT/style.css" "$TO/style.css"
sed -e 's#<html lang="ko">#<html lang="ko" data-media="../" data-home="../">#' -e 's#src="audio/guide.js"#src="../audio/guide.js"#' "$ROOT/index.html" >"$TO/index.html"
grep -q 'data-media="../"' "$TO/index.html" && grep -q 'src="../audio/guide.js"' "$TO/index.html" || { echo "index.html 의 주소를 바꾸지 못했습니다." >&2; exit 1; }
echo "001/gallery 를 새로 맞췄습니다."
