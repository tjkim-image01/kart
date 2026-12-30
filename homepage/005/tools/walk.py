# 지난 전시 영상: 방 앞에 섰다가 다음 방으로 걸어가기를 되풀이한다. 전시장은 001/tools/films.py의 rooms 장면을 그대로 짓고 카메라만 새로 건다.
# 쓰는 법: Blender -b --factory-startup -P walk.py -- <작품폴더(jpg)> <출력폴더> [시작 끝 간격]
# 방 i 앞에 서는 순간은 i * LEG 번째 프레임(0부터), 곧 i * LEG / FPS 초. app.js의 LEG와 같아야 한다.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); a = sys.argv[sys.argv.index('--') + 1:]
OUT_DIR, SPAN = a[1], [int(x) for x in a[2:5]] if len(a) >= 5 else None
sys.argv = ['walk', '--', 'rooms', a[0], a[1]]
src = open(os.path.join(HERE, '../../001/tools/films.py')).read()
exec(compile(src[:src.index('os.makedirs(OUT')], 'films.py', 'exec'))
RATE, LEG = 30, 75
S.render.fps = RATE; S.render.resolution_x, S.render.resolution_y = 1440, 810; S.eevee.taa_render_samples = 10; S.frame_end = (N - 1) * LEG
c.animation_data_clear(); os.makedirs(OUT_DIR, exist_ok=True)
for f in range(SPAN[0], min(SPAN[1], S.frame_end + 1), SPAN[2]) if SPAN else range(S.frame_end + 1):
    p = os.path.join(OUT_DIR, f'{f:04d}.jpg')
    if os.path.exists(p): continue
    k, u = divmod(f, LEG); u /= LEG
    c.location = (0, D * (k + .5 - .5 * math.cos(math.pi * u)) + .55, 1.62); c.rotation_euler = (math.radians(91.2), 0, 0)
    S.render.filepath = p; bpy.ops.render.render(write_still=True)
print('DONE')
