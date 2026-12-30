# 불이 켜지는 전시장: 가상 전시장을 짓고 영상 프레임을 뽑는다.
# 쓰는 법: Blender -b --factory-startup -P films.py -- <장면> <작품폴더> <출력폴더> [시작 끝 간격]
# 장면: hall(첫 화면) | rooms(열네 개의 방) | close(가까이) | white(하얀 벽)
import bpy, sys, os, math, random, glob
from mathutils import Vector

av = sys.argv[sys.argv.index('--') + 1:]
SCENE, ART, OUT = av[0], av[1], av[2]
RANGE = [int(x) for x in av[3:6]] if len(av) >= 6 else None
FPS = 24
random.seed(14)

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'BLENDER_EEVEE'
S.render.resolution_x, S.render.resolution_y = 1600, 900
S.render.fps = FPS
S.eevee.taa_render_samples = 24
S.eevee.use_raytracing = True
S.eevee.ray_tracing_options.resolution_scale = '2'
S.eevee.use_shadows = True
S.view_settings.view_transform = 'Standard'
S.render.image_settings.file_format = 'JPEG'
S.render.image_settings.quality = 94
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True
BG = W.node_tree.nodes['Background']


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


def mat(name, color, rough=.9, spec=.3, image=None, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = spec
    if image:
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(image, check_existing=True)
        t.interpolation = 'Cubic'
        m.node_tree.links.new(t.outputs[0], b.inputs['Base Color'])
        if emit:
            m.node_tree.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    else:
        b.inputs['Base Color'].default_value = color
        if emit:
            b.inputs['Emission Color'].default_value = color; b.inputs['Emission Strength'].default_value = emit
    return m


def box(name, loc, size, m, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object
    o.name = name; o.scale = size; bpy.ops.object.transform_apply(location=False, scale=True)
    if bevel:
        k = o.modifiers.new('b', 'BEVEL'); k.width = bevel; k.segments = 2
    o.data.materials.append(m); return o


FRAME = None


def painting(path, x, y, z, rot, maxw, maxh, emit=.0, deep=.05):
    """벽에서 앞으로 나온 캔버스 한 점. rot: 그림이 바라보는 쪽(도)."""
    img = bpy.data.images.load(path, check_existing=True); iw, ih = img.size
    k = min(maxw / iw, maxh / ih); w, h = iw * k, ih * k
    a = math.radians(rot); out = Vector((math.sin(a), -math.cos(a), 0))
    p = Vector((x, y, z))
    body = box('canvas', p + out * deep / 2, (w, deep, h), FRAME); body.rotation_euler.z = a
    bpy.ops.mesh.primitive_plane_add(size=1, location=p + out * (deep + .002), rotation=(math.pi / 2, 0, a))
    f = bpy.context.object; f.scale = (w, h, 1)
    f.data.materials.append(mat('p', None, .62, .25, path, emit)); return w, h, out


def spot(loc, target, power, size=46, blend=.75, color=(1, .86, .68), soft=.06):
    d = bpy.data.lights.new('s', 'SPOT'); d.energy = power; d.spot_size = math.radians(size); d.spot_blend = blend
    d.color = color; d.shadow_soft_size = soft
    o = bpy.data.objects.new('s', d); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return d


def area(loc, target, power, sx, sy, color=(1, 1, 1)):
    d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.size = sx; d.size_y = sy; d.energy = power; d.color = color
    o = bpy.data.objects.new('a', d); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return d


def key(o, path, f, v, idx=-1):
    if idx >= 0: getattr(o, path)[idx] = v
    else: setattr(o, path, v)
    o.keyframe_insert(path, index=idx, frame=f)


def camera(lens=28):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o; return o


def look(o, at): o.rotation_euler = (Vector(at) - o.location).to_track_quat('-Z', 'Y').to_euler()


def linear(o):
    for l in o.animation_data.action.layers:
        for st in l.strips:
            for bag in st.channelbags:
                for c in bag.fcurves:
                    for k in c.keyframe_points: k.interpolation = 'LINEAR'


def art(n): return os.path.join(ART, n + '.jpg')


def everything(): return sorted(glob.glob(os.path.join(ART, '*.jpg')))


FRAME = mat('frame', srgb('#20221f'), .5, .4)

if SCENE == 'hall':
    # 긴 벽 앞을 옆으로 걷는다. 불이 한 점씩 켜진다.
    S.frame_start, S.frame_end = 1, 312
    BG.inputs[0].default_value = srgb('#16302b'); BG.inputs[1].default_value = .035
    wall = mat('wall', srgb('#2c5047'), .95, .15); floor = mat('floor', srgb('#2b2a27'), .24, .5); ceil = mat('ceil', srgb('#0d1614'), 1, 0)
    box('wall', (12, 4.1, 2.5), (60, .2, 5), wall); box('floor', (12, 0, -.05), (60, 12, .1), floor); area((12, -1, 4.9), (12, 2, 0), 150, 40, 2, (.75, .95, .88)); box('ceil', (12, 0, 5.05), (60, 12, .1), ceil)
    line = [('knm_song', 2.1, 2.1), ('oh14', 1.7, 2.4), ('kjy15', 2.7, 2.1), ('knm_o153', 1.8, 1.8), ('oh03', 2.7, 2.0), ('kjy12', 2.3, 2.0),
            ('oh15', 1.7, 2.4), ('knm_b153', 1.9, 1.9), ('kjy5', 2.1, 2.1), ('oh13', 1.7, 2.4)]
    x = 0; xs = []
    for i, (n, w, h) in enumerate(line):
        x += w / 2; pw, ph, _ = painting(art(n), x, 4.0, 1.85, 0, w, h); xs.append(x)
        L = spot((x, 1.5, 4.7), (x, 4.0, 1.8), 0, 54, .8)
        on = 10 + i * 24
        key(L, 'energy', max(1, on), 0); key(L, 'energy', on + 5, 300); key(L, 'energy', on + 9, 130); key(L, 'energy', on + 24, 430)
        x += w / 2 + 1.15
    box('bench', (xs[4] - .4, 1.5, .42), (2.2, .5, .08), mat('wood', srgb('#5b4632'), .5), .02)
    for s in (-1, 1): box('leg', (xs[4] - .4 + s * .9, 1.5, .2), (.06, .42, .4), FRAME)
    c = camera(30)
    for f, cx, cy, tx in ((1, -.6, -2.6, 2.4), (312, xs[-2] - 2.6, -3.3, xs[-2] + .1)):
        c.location = (cx, cy, 1.62); look(c, (tx, 4, 1.72)); c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_euler', frame=f)
    linear(c)

elif SCENE == 'rooms':
    # 한 줄로 이어진 열네 개의 방. 뒤로 갈수록 벽이 밝아진다.
    YEARS = [2012, 2013, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]
    D, WD, HT, DW, DH = 7.0, 8.0, 4.6, 1.9, 2.9
    N = len(YEARS); STEP = 24
    S.frame_start, S.frame_end = 1, N * STEP
    BG.inputs[0].default_value = srgb('#9fb8ae'); BG.inputs[1].default_value = .02
    ramp = [srgb(h) for h in ('#17362f', '#2f6456', '#7fae9c', '#cfe0d6', '#f4f7f3')]
    pool = [os.path.basename(p)[:-4] for p in everything()]
    first = ['kjy15', 'oh14', 'on_4-uCHECb4Oo', 'oh15', 'kjy12', 'knm_o153', 'oh03', 'kjy5', 'knm_b153', 'oh13', 'kjy16', 'knm_wild10', 'oh08', 'kjy9',
             'knm_dream', 'oh11', 'kjy18', 'knm_straw', 'oh06', 'knm_wild', 'oh12', 'kjy2', 'knm_bless', 'oh02', 'kjy14', 'oh07', 'on_OOfZyZNoKKk', 'oh09']
    rest = [p for p in pool if p not in first]; random.shuffle(rest)
    font = bpy.data.fonts.load('/System/Library/Fonts/Helvetica.ttc') if os.path.exists('/System/Library/Fonts/Helvetica.ttc') else None
    r = 0
    for i, yr in enumerate(YEARS):
        t = i / (N - 1); q4 = min(3.999, t * 4); g = int(q4); u = q4 - g
        col = tuple(ramp[g][k] + (ramp[g + 1][k] - ramp[g][k]) * u for k in range(3)) + (1,)
        wall = mat(f'w{i}', col, .95, .12); y0, y1 = i * D, (i + 1) * D; ym = (y0 + y1) / 2
        fl = mat(f'f{i}', tuple(x * (.35 + .5 * t) + .01 for x in (.30, .25, .19)) + (1,), .3, .45)
        box('floor', (0, ym, -.05), (WD, D, .1), fl); box('ceil', (0, ym, HT + .05), (WD, D, .1), wall)
        for s in (-1, 1): box('side', (s * (WD / 2 + .1), ym, HT / 2), (.2, D, HT), wall)
        sw = (WD - DW) / 2; last = i == N - 1
        if last: box('end', (0, y1, HT / 2), (WD, .3, HT), wall)
        else:
            for s in (-1, 1): box('face', (s * (DW / 2 + sw / 2), y1, HT / 2), (sw, .3, HT), wall)
            box('lintel', (0, y1, (DH + HT) / 2), (DW, .3, HT - DH), wall)
        # 문 위의 해
        bpy.ops.object.text_add(location=(0, y1 - .16, DH + .42), rotation=(math.pi / 2, 0, 0)); tx = bpy.context.object
        tx.data.body = str(yr); tx.data.size = .86; tx.data.align_x = 'CENTER'; tx.data.extrude = .008
        if font: tx.data.font = font
        ink = srgb('#f1f6d8') if t < .42 else srgb('#17362f')
        tx.data.materials.append(mat(f't{i}', ink, .6, .2, emit=.35 if t < .42 else 0))
        lum = 1.15 - .7 * t
        for s in (-1, 1):
            n = first[r % len(first)]; r += 1
            px = s * (DW / 2 + sw / 2 + .06); painting(art(n), px, y1 - .15, 1.72, 0, 1.75 if last else 2.05, 2.05)
            spot((px * .92, y1 - 2.6, HT - .15), (px, y1 - .15, 1.7), 330 * lum, 52)
            for q in (.3, .72):
                n = rest.pop() if rest else random.choice(pool)
                painting(art(n), s * WD / 2, y0 + D * q, 1.72, 90 * s * -1 if s < 0 else -90, 1.9, 1.75)
                spot((s * (WD / 2 - 2.3), y0 + D * q, HT - .15), (s * WD / 2, y0 + D * q, 1.7), 260 * lum, 50)
        if last:
            painting(art('knm_song'), 0, y1 - .15, 1.62, 0, 2.3, 2.3); spot((0, y1 - 2.6, HT - .15), (0, y1 - .15, 1.6), 150, 52)
        area((0, ym, HT - .06), (0, ym, 0), 14 + 330 * t ** 1.5, WD * .8, D * .8, (1, .98, .95))
    c = camera(24)
    for i in range(N + 1):
        f = 1 + i * STEP; end = i == N
        c.location = (0, i * D - 1.2 - (1.6 if end else 0), 1.62); c.rotation_euler = (math.radians(91.2), 0, 0)
        c.keyframe_insert('location', frame=f)
    linear(c)

elif SCENE == 'close':
    # 붓자국 가까이. 비스듬히 스치는 네 번의 컷.
    S.frame_start, S.frame_end = 1, 240
    BG.inputs[0].default_value = srgb('#16302b'); BG.inputs[1].default_value = .12
    for i, n in enumerate(('kjy12', 'knm_o153', 'oh03', 'knm_song')):
        X = i * 30; w, h, _ = painting(art(n), X, 0, 0, 0, 4, 4, .0)
        spot((X - 3.2, -2.4, 2.6), (X, 0, 0), 520, 80, 1, (1, .93, .84)); area((X + 1, -4, 1), (X, 0, 0), 95, 3, 3, (.8, .95, 1))
        c = camera(50); c.data.dof.use_dof = True; c.data.dof.aperture_fstop = .55
        e = bpy.data.objects.new('focus', None); S.collection.objects.link(e); c.data.dof.focus_object = e
        f0, f1 = 1 + i * 60, 60 + i * 60; s = -1 if i % 2 else 1
        for f, k in ((f0, 0), (f1, 1)):
            c.location = (X - s * (1.75 - .5 * k), -1.15 - .12 * k, -.35 + .25 * k); at = (X - s * (.25 - .6 * k), 0, -.05 + .1 * k); look(c, at); e.location = at
            c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_euler', frame=f); e.keyframe_insert('location', frame=f)
        linear(c); linear(e); m = S.timeline_markers.new(f'c{i}', frame=f0); m.camera = c
    S.camera = S.timeline_markers[0].camera

elif SCENE == 'white':
    # 하얀 벽에 모두 걸고 뒤로 물러난다.
    S.frame_start, S.frame_end = 1, 168
    BG.inputs[0].default_value = (1, 1, 1, 1); BG.inputs[1].default_value = .28
    wall = mat('wall', srgb('#eef2ee'), .95, .1); box('wall', (0, 4.1, 4), (60, .2, 12), wall)
    box('floor', (0, -2, -.05), (60, 16, .1), mat('floor', srgb('#a9aca4'), .25, .4)); FR = everything(); random.shuffle(FR)
    rows = [1.25, 3.0, 4.75, 6.5]; per = math.ceil(len(FR) / 4)
    for j, z in enumerate(rows):
        row = FR[j * per:(j + 1) * per]; dims = []
        for p in row:
            im = bpy.data.images.load(p, check_existing=True); k = min(1.9 / im.size[0], 1.4 / im.size[1]); dims.append(im.size[0] * k)
        x = -(sum(dims) + .32 * (len(row) - 1)) / 2
        for p, d in zip(row, dims): painting(p, x + d / 2, 4.0, z + .1, 0, 1.9, 1.4); x += d + .32
    area((0, -3, 11), (0, 4, 3), 1900, 40, 5)
    c = camera(30)
    for f, y, z, tz in ((1, -.6, 2.6, 3.1), (168, -8.4, 2.3, 3.5)):
        c.location = (0, y, z); look(c, (0, 4, tz)); c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_euler', frame=f)
    linear(c)

os.makedirs(OUT, exist_ok=True)
frames = range(RANGE[0], min(RANGE[1], S.frame_end) + 1, RANGE[2]) if RANGE else range(1, S.frame_end + 1)
for f in frames:
    p = os.path.join(OUT, f'{f:04d}.jpg')
    if os.path.exists(p): continue
    S.frame_set(f)
    S.render.filepath = p; bpy.ops.render.render(write_still=True)
print('DONE', SCENE, len(list(frames)))
