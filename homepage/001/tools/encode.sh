#!/usr/bin/env bash
# films.py가 뽑은 프레임을 웹용 영상과 정지 화면으로 만든다. 사용법: encode.sh <프레임 폴더>
set -euo pipefail
O="$1"; P="$(cd "$(dirname "$0")/.." && pwd)"; F="ffmpeg -v error -y"
# 프레임 수를 먼저 확인한다
for s in hall:312 rooms:336 close:240 white:168; do n=$(find "$O/${s%:*}" -name '*.jpg' | wc -l | tr -d ' '); [ "$n" = "${s#*:}" ] || { echo "${s%:*} 프레임이 모자랍니다: $n / ${s#*:}" >&2; exit 1; }; done
mkdir -p "$P/video" "$P/img/room"
X="-c:v libx264 -preset slow -pix_fmt yuv420p -movflags +faststart -an"
# 처음과 끝을 어둠으로 이어 되풀이될 때 끊기지 않게 한다
$F -framerate 24 -i "$O/hall/%04d.jpg" -vf "fade=in:0:14:color=0x0a1512,fade=out:290:22:color=0x0a1512,noise=alls=3:allf=t" $X -crf 24 "$P/video/hall.mp4" &
$F -framerate 24 -i "$O/close/%04d.jpg" $X -crf 23 "$P/video/close.mp4" &
$F -framerate 24 -i "$O/white/%04d.jpg" -vf "fade=in:0:12:color=0xf4f7f3,fade=out:154:14:color=0xf4f7f3" $X -crf 23 "$P/video/white.mp4" &
wait
# 스크롤로 앞뒤로 감으므로 열쇠 프레임을 촘촘히 둔다
$F -framerate 24 -i "$O/rooms/%04d.jpg" -vf "scale=1440:-2" $X -crf 25 -g 4 -bf 0 "$P/video/rooms.mp4"
i=0; for y in 2012 2013 2015 2016 2017 2018 2019 2020 2021 2022 2023 2024 2025 2026; do $F -i "$O/rooms/$(printf %04d $((i*24+6))).jpg" -vf scale=1440:-1 -q:v 5 "$P/img/room/$y.jpg"; i=$((i+1)); done
$F -i "$O/hall/0100.jpg" -q:v 4 "$P/img/hall.jpg"; $F -i "$O/close/0030.jpg" -q:v 5 "$P/img/close.jpg"; $F -i "$O/white/0150.jpg" -q:v 5 "$P/img/white.jpg"
ls -la "$P/video"
