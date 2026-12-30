#!/usr/bin/env bash
# 스크롤용 영상의 각 방은 24프레임이며, 6번째 프레임이 img/room 정지 사진이다.
# 한 방마다 정면 15프레임(0.5초), 전진 23프레임. app.js는 전체 길이를 14등분한다.
set -euo pipefail
cd "$(dirname "$0")/.."
# 정면에만 14프레임을 더한다. 마지막 그림에서 첫 방까지 10프레임을 겹쳐 잇는다.
ffmpeg -v error -y -i video/rooms.mp4 -filter_complex "
  [0:v]settb=1/30,setpts='N+14*floor((N+18)/24)',fps=30,split[head][hall];
  [hall]trim=start_frame=5,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop=5[end];
  [head]trim=end_frame=5,tpad=start_mode=clone:start=5[start];
  [end][start]xfade=transition=fade:duration=0.333333:offset=17.4[out]
" -map '[out]' -an -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -g 38 -sc_threshold 0 -movflags +faststart video/rooms-flow.mp4
