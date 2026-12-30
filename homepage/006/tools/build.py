# 그림이 사람을 찾아갑니다: 전시장과 다섯 방을 짓고 빛을 계산한다.
# Blender -b --factory-startup -P build.py -- preview <출력폴더> [카메라...]   화면 미리보기
# Blender -b --factory-startup -P build.py -- bake <출력폴더> <hub|floor|r0..r4> <a|b>   빛 한 장 저장
# Blender -b --factory-startup -P build.py -- glb <파일>                        모양 저장
# a는 그림이 오기 전, b는 온 뒤. 좌표는 z가 위, 방의 문은 가운데에서 바깥으로 난다.
import bpy, bmesh, sys, os, math
from math import sin, cos, pi, radians
from mathutils import Vector, Matrix

av = sys.argv[sys.argv.index('--') + 1:]
MODE = av[0]
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../img/l')
R, WALL, OC, TOP = 12, 10.6, 4.6, 14.2
HALF, SPRING = 1.5, 2.9           # 아치 문: 폭 3, 가장 높은 곳 4.4
ROOM0, N = 18.0, 5
# 방: 반폭, 길이, 높이, 그림(폭, 높이, 가운데 높이), 작품
ROOMS = [
    dict(k='hospital', hw=4.4, d=9.5, h=4.3, art='kjy16', w=3.0, H=2.318, z=2.35),
    dict(k='screen', hw=4.2, d=9.0, h=3.9, art='knm_song', w=2.3, H=2.3, z=2.15),
    dict(k='prison', hw=3.3, d=8.6, h=4.6, art='oh05', w=2.9, H=2.113, z=2.35),
    dict(k='class', hw=4.8, d=9.5, h=4.3, art='on_KFwlgddU51o', w=2.8, H=2.319, z=2.3),
    dict(k='next', hw=4.4, d=9.5, h=6.2, art=None, w=3.0, H=2.4, z=2.45),
]
ang = lambda i: pi / 2 - i * 2 * pi / N      # 첫 문은 +y, 시계 방향
def M(i):                                    # 방 좌표(문 쪽 y=0, 안쪽으로 +y)를 전체 좌표로
    return Matrix.Rotation(ang(i) - pi / 2, 4, 'Z') @ Matrix.Translation((0, ROOM0, 0))

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
C = bpy.context

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
MATS = {}
def mat(name, color='#ffffff', emit=0, image=None):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
    b.inputs['Base Color'].default_value = lin(color)
    if image:
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(image, check_existing=True)
        m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); m.node_tree.links.new(t.outputs[0], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = emit
    elif emit:
        b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = emit
    MATS[name] = m; return m

GROUP = {}
def put(o, g):
    if g: GROUP.setdefault(g, []).append(o)
    return o
def mesh(name, verts, faces, m, g, mx=None, smooth=False):
    d = bpy.data.meshes.new(name); d.from_pydata([Vector(v) for v in verts], [], faces); d.update()
    o = bpy.data.objects.new(name, d); C.collection.objects.link(o)
    if mx: o.matrix_world = mx
    if m: d.materials.append(m)
    if smooth: d.shade_smooth()
    if g: put(o, g)
    return o
def apply(o):
    C.view_layer.objects.active = o
    for x in C.selected_objects: x.select_set(False)
    o.select_set(True); bpy.ops.object.convert(target='MESH'); return C.object
def box(c, s, m, g, mx=None, rot=0, bevel=.012, tilt=(0, 0)):
    x, y, z = [v / 2 for v in s]
    o = mesh('b', [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)],
             [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, None)
    o.matrix_world = (mx or Matrix()) @ Matrix.Translation(c) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Rotation(tilt[0], 4, 'X') @ Matrix.Rotation(tilt[1], 4, 'Y')
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = min(bevel, min(s) * .45); b.segments = 2; o = apply(o)
    return put(o, g)
def tube(a, b, r, m, g, mx=None, seg=10):
    a, b = Vector(a), Vector(b); d = b - a; q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    v = [(r * cos(2 * pi * k / seg), r * sin(2 * pi * k / seg), z) for z in (0, d.length) for k in range(seg)]
    f = [(k, (k + 1) % seg, seg + (k + 1) % seg, seg + k) for k in range(seg)] + [tuple(range(seg))[::-1], tuple(range(seg, 2 * seg))]
    return mesh('t', v, f, m, g, (mx or Matrix()) @ Matrix.Translation(a) @ q)
def lathe(c, prof, m, g, mx=None, seg=28):
    v = [(r * cos(2 * pi * k / seg), r * sin(2 * pi * k / seg), z) for r, z in prof for k in range(seg)]
    f = [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for i in range(len(prof) - 1) for k in range(seg)]
    return mesh('l', v, f, m, g, (mx or Matrix()) @ Matrix.Translation(c), True)
def ball(c, s, m, g, mx=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14); o = C.object; o.data.shade_smooth(); o.data.materials.append(m)
    o.matrix_world = (mx or Matrix()) @ Matrix.Translation(c) @ Matrix.Diagonal((*s, 1)); return put(o, g)

# ---- 사람. 뼈대에 굵기를 주어 살을 입힌다
def limb(pts, m, g, mx):
    v = [p for p, r in pts['v']]; o = mesh('p', v, [], m, None)
    d = o.data; d.edges.add(len(pts['e']));
    for e, (a, b) in zip(d.edges, pts['e']): e.vertices = (a, b)
    k = o.modifiers.new('s', 'SKIN'); k.use_smooth_shade = True; k.branch_smoothing = .6
    if not d.skin_vertices: C.view_layer.objects.active = o; bpy.ops.object.modifier_add(type='SKIN'); o.modifiers.remove(o.modifiers[-1])
    for i, (p, r) in enumerate(pts['v']): d.skin_vertices[0].data[i].radius = r if isinstance(r, tuple) else (r, r); d.skin_vertices[0].data[i].use_root = i == 0
    q = o.modifiers.new('u', 'SUBSURF'); q.levels = 2; o = solid(apply(o)); o.matrix_world = mx @ o.matrix_world; return put(o, g)
def person(g, mx, at, face=0, pose='sit', seat=.48, size=1, top='#8fa39a', leg='#4a5a57', hair='#2d2a28', skin='#c9a48c', skirt=False, look=0, arm='rest', back=0):
    P = mx @ Matrix.Translation(at) @ Matrix.Rotation(face, 4, 'Z') @ Matrix.Scale(size, 4); s = seat / size
    mt, ml, mh, mk = mat('c' + top, top), mat('c' + leg, leg), mat('c' + hair, hair), mat('c' + skin, skin)
    if pose == 'sit': base, kn, an = s + .1, (.14, .46, s + .07), (.14, .48, .1)
    elif pose == 'floor': base, kn, an = .13, (.3, .3, .16), (.05, .4, .08)
    else: base, kn, an = .92, (.1, .02, .5), (.1, -.02, .08)
    L = lambda y, z: (0, y - back * (z - base), z)
    chest = L(.02, base + .46); neck = L(.035, base + .585)
    limb(dict(v=[(L(0, base), (.17, .13)), (L(-.01, base + .22), (.145, .11)), (chest, (.17, .115)), (neck, .055)], e=[(0, 1), (1, 2), (2, 3)]), mt, g, P)
    sk = skirt and pose == 'stand'
    for q in (-1, 1):                                                   # 다리는 한쪽씩 따로 만들고 골반을 둥글게 잇는다
        toe = (an[0] * q, an[1] + (.17 if pose != 'floor' else .1), .045)
        limb(dict(v=[((.085 * q, .01, base - (.3 if sk else .01)), .07 if sk else .1), ((kn[0] * q, kn[1], kn[2]), .07), ((an[0] * q, an[1], an[2]), .045), (toe, .04)], e=[(0, 1), (1, 2), (2, 3)]), ml, g, P)
    if not sk: ball((0, -.01, base - .005), (.178, .135, .125), ml, g, P)
    sh = Vector(L(.02, base + .52))
    for q in (-1, 1):
        if arm == 'up' and q == 1: el, ha = (.3, .2, base + .62), (.32, .42, base + .84)
        elif arm == 'down': el, ha = (.25, 0, base + .26), (.24, .06, base + .01)
        elif arm == 'work': el, ha = (.27, .16, base + .26), (.14, .42, base + .22)
        else: el, ha = (.25, .1, base + .27), (.13, .33, base + .1)
        limb(dict(v=[((sh.x + .15 * q, sh.y, sh.z), .062), ((el[0] * q, el[1], el[2]), .05), ((ha[0] * q, ha[1], ha[2]), .036)], e=[(0, 1), (1, 2)]), mt, g, P)
        ball((ha[0] * q, ha[1] + .02, ha[2] - .01), (.042, .055, .035), mk, g, P)
    hd = Vector(neck) + Vector((0, .035, .15)); T = P @ Matrix.Translation(hd) @ Matrix.Rotation(look, 4, 'X')
    ball((0, 0, 0), (.095, .112, .13), mk, g, T); ball((0, -.022, .022), (.107, .115, .128), mh, g, T)
    tube(Vector(neck) - Vector((0, 0, .04)), hd, .048, mk, g, P)
    if skirt:
        if pose == 'sit': box((0, .2, base - .01), (.42, .56, .17), mt, g, P, bevel=.08)
        else: lathe((0, 0, 0), [(.285, .36), (.29, .37), (.25, .62), (.2, .88), (.172, 1.0), (.15, 1.06)], mt, g, P)

# ---- 껍데기. 속이 찬 덩어리를 합친 뒤 안팎을 뒤집어 안쪽 면만 남긴다
def arch_prism(i, y0, y1):
    p = [(-HALF, 0), (HALF, 0)] + [(HALF * cos(t * pi / 20), SPRING + HALF * sin(t * pi / 20)) for t in range(21)]
    n = len(p); v = [(x, y, z) for y in (y0, y1) for x, z in p]
    return mesh('arch', v, [tuple(range(n))[::1], tuple(range(n, 2 * n))[::-1]] + [(k, k + n, (k + 1) % n + n, (k + 1) % n) for k in range(n)], None, None, M(i))
def solid(o):
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
def shell():
    seg = 120; prof = [(R, 0), (R, WALL)] + [(OC + (R - OC) * cos(t * pi / 20), WALL + (TOP - .8 - WALL) * sin(t * pi / 20)) for t in range(1, 11)] + [(OC, TOP)]
    v = [(r * cos(2 * pi * k / seg), r * sin(2 * pi * k / seg), z) for r, z in prof for k in range(seg)]
    f = [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for i in range(len(prof) - 1) for k in range(seg)]
    f += [tuple(range(seg))[::-1], tuple(range((len(prof) - 1) * seg, len(prof) * seg))]
    hub = solid(mesh('hub', v, f, None, None))
    add = []
    for i, r in enumerate(ROOMS):
        add.append(solid(arch_prism(i, R - ROOM0 - .4, .02)))
        x, d, h = r['hw'], r['d'], r['h']
        add.append(solid(mesh('room', [(-x, 0, 0), (x, 0, 0), (x, d, 0), (-x, d, 0), (-x, 0, h), (x, 0, h), (x, d, h), (-x, d, h)], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], None, None, M(i))))
        for (cx, cy, cz, sx, sy, sz) in WINDOWS[i]:
            add.append(solid(box((cx, cy, cz), (sx, sy, sz), None, None, M(i), bevel=0)))
    for a in add:
        k = hub.modifiers.new('u', 'BOOLEAN'); k.operation = 'UNION'; k.solver = 'EXACT'; k.object = a; hub = apply(hub); bpy.data.objects.remove(a)
    return hub
# 창과 천장의 빛구멍: 방의 벽 밖으로 조금 튀어나온 상자
WINDOWS = [
    [(4.4 + .15, 4.6, 2.3, .4, 2.6, 2.4)],
    [(-4.2 - .15, 3.4, 1.9, .4, 1.9, 1.9)],
    [(3.3 + .15, 4.6, 3.3, .4, 1.3, .9)],
    [(-4.8 - .15, 2.9, 2.35, .4, 2.0, 2.1), (-4.8 - .15, 5.8, 2.35, .4, 2.0, 2.1)],
    [(0, 5.4, 6.2 + .35, 3.4, 3.4, .8)],
]
LIT = 'a' not in av[2:3]
TINT = ['#e9efec', '#e6ddd0', '#c3cbcc', '#f0e9da', '#f1f3ee']
FLOOR = ['#b9c4bf', '#a5805d', '#8d9596', '#c79d6d', '#dfe3dc']

def split_shell(o):
    mats = {}
    for i in range(N):
        for q, col in (('w', TINT[i]), ('f', FLOOR[i]), ('g', '#ffffff')): mats[(i, q)] = mat(f's{i}{q}', col, (GLASS_B if LIT else GLASS_A)[i] if q == 'g' else 0)
    mats['hub'] = mat('hub', '#eef1ec'); mats['floor'] = mat('hubfloor', '#a9b5ae'); mats['sky'] = mat('sky', '#f4f8ff', 6.2)
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces)
    out = {}
    for f in b.faces:
        c = f.calc_center_median(); r = math.hypot(c.x, c.y)
        if all(math.hypot(v.co.x, v.co.y) < R + .06 for v in f.verts):
            key = ('floor', 'floor') if c.z < .01 else ('sky', 'sky') if c.z > TOP - .01 and f.normal.z > .9 else ('hub', 'hub')
        else:
            i = min(range(N), key=lambda i: -(M(i) @ Vector((0, 4, 0))).normalized().dot(c)); q = M(i).inverted() @ c; rm = ROOMS[i]
            glass = any(abs(q[a] - w[a]) > w[a + 3] / 2 - .02 and abs(q[a]) > [rm['hw'], 99, rm['h']][a] + .2 for w in WINDOWS[i] for a in (0, 2) if all(abs(q[n] - w[n]) < w[n + 3] / 2 + .03 for n in range(3)))
            key = (f'g{i}' if glass else f'r{i}', (i, 'g' if glass else 'f' if c.z < .01 else 'w'))
        out.setdefault(key, []).append([v.co.copy() for v in reversed(f.verts)])
    b.free(); bpy.data.objects.remove(o)
    for (g, k), fs in out.items():
        v, f = [], []
        for vs in fs: f.append(tuple(range(len(v), len(v) + len(vs)))); v += vs
        n = mesh(f'shell_{g}', v, f, mats[k], g); n.visible_shadow = g[0] not in 'gs'; C.view_layer.objects.active = n
        b = bmesh.new(); b.from_mesh(n.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0005); b.to_mesh(n.data); b.free()
        n.data.shade_smooth(); n.data.set_sharp_from_angle(angle=radians(28))

GLASS_A = [.4, .25, 1.1, .35, 1.0]   # bake.py 에도 같은 값이 있다
GLASS_B = [3.2, .3, 3.0, 3.6, 5.2]

def hub_things():
    w, dk, gold = mat('hub', '#eef1ec'), mat('rib', '#8fa89c'), mat('inlay', '#5f7a6e')
    for k in range(16):                                                 # 천창 살
        a = k * pi / 8; tube((0, 0, TOP - .55), (OC * cos(a), OC * sin(a), TOP - .55), .045, dk, 'hub', seg=6)
    lathe((0, 0, TOP - .62), [(.0, 0), (.34, 0), (.34, .14), (0, .14)], dk, 'hub')
    lathe((0, 0, WALL + 2.75), [(OC, 0), (OC - .16, 0), (OC - .16, .3), (OC, .3)], w, 'hub', seg=96)
    # 벽을 따라 올라가는 길. 002의 나선을 이어받는다
    n, a0, turn, z0, z1 = 220, radians(108), 1.45, 5.0, 9.6; sec = [(R + .02, 0), (9.9, 0), (9.9, 1.05), (10.02, 1.05), (10.02, .24), (R + .02, .24)]; v, f = [], []
    for k in range(n + 1):
        t = k / n; a = a0 + t * turn * 2 * pi; z = z0 + (z1 - z0) * t
        v += [(r * cos(a), r * sin(a), z + h) for r, h in sec]
    q = len(sec)
    for k in range(n):
        for j in range(q): f.append((k * q + j, k * q + (j + 1) % q, (k + 1) * q + (j + 1) % q, (k + 1) * q + j))
    f += [tuple(range(q))[::-1], tuple(range(n * q, n * q + q))]
    o = solid(mesh('ramp', v, f, w, 'hub')); o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=radians(30))
    walkers = [(.12, 0, '#7f9a90', False), (.3, .5, '#d9d0b6', True), (.52, -.4, '#54706a', False), (.56, .2, '#9c4f42', True), (.8, .1, '#8b8f9c', False)]
    for t, tw, col, sk in walkers:
        a = a0 + t * turn * 2 * pi; person('hub', Matrix(), (10.55 * cos(a), 10.55 * sin(a), z0 + (z1 - z0) * t + .24), a + pi / 2 + tw, 'stand', top=col, skirt=sk, arm='down', look=.12)
    for i in range(N):                                                  # 문틀
        for q in (-1, 1): box((q * (HALF + .06), R - ROOM0 - .03, SPRING / 2), (.12, .16, SPRING), dk, 'hub', M(i), bevel=.01)
        v, f = [], []
        for k in range(25):
            t = k * pi / 24; v += [(r * cos(t), y, SPRING + r * sin(t)) for r, y in ((HALF, R - ROOM0 - .11), (HALF + .12, R - ROOM0 - .11), (HALF + .12, R - ROOM0 + .05), (HALF, R - ROOM0 + .05))]
        for k in range(24):
            for j in range(4): f.append((k * 4 + j, k * 4 + (j + 1) % 4, k * 4 + 4 + (j + 1) % 4, k * 4 + 4 + j))
        solid(mesh('ar', v, f, dk, 'hub', M(i)))
    for r in (3.2, 8.6): lathe((0, 0, .004), [(r + .07, 0), (r, 0)], gold, 'floor', seg=120)
    for i in range(N): box((0, (3.27 + 8.6) / 2 - ROOM0, .003), (.07, 5.33, .006), gold, 'floor', M(i), bevel=0)
    for i, (rr, da, tw, col, sk) in enumerate([(6.6, .5, 0, '#6d8a80', False), (6.75, .62, .3, '#b5503f', True), (9.4, 2.9, 1.2, '#8b8f9c', False), (5.6, 4.35, -.6, '#a9b7a4', True)]):
        person('hub', Matrix(), (rr * cos(da), rr * sin(da), 0), da + pi / 2 + tw, 'stand', top=col, skirt=sk, arm='down', look=.3, size=1 if i != 1 else .94)

def curtain(g, mx, x0, x1, y, z0, z1, m, along='x', n=16, dep=.07):
    v, f = [], []; k = n * 8
    for j in range(k + 1):
        t = j / k; a = x0 + (x1 - x0) * t; o = y + dep * sin(t * n * 2 * pi)
        v += [((a, o, z) if along == 'x' else (o, a, z)) for z in (z0, z1)]
    f = [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(k)]
    o = mesh('cur', v, f, m, None, mx, True); t = o.modifiers.new('s', 'SOLIDIFY'); t.thickness = .015; put(apply(o), g)
def window_bars(g, mx, w, m, nx, nz, r=.02):
    cx, cy, cz, sx, sy, sz = w; s = 1 if cx > 0 else -1; x = cx - s * .05
    for k in range(1, nx): y = cy - sy / 2 + sy * k / nx; tube((x, y, cz - sz / 2), (x, y, cz + sz / 2), r, m, g, mx, 8)
    for k in range(1, nz): z = cz - sz / 2 + sz * k / nz; tube((x, cy - sy / 2, z), (x, cy + sy / 2, z), r, m, g, mx, 8)
def chair(g, mx, at, face, m, s=1, seat=.46):
    P = mx @ Matrix.Translation(at) @ Matrix.Rotation(face, 4, 'Z') @ Matrix.Scale(s, 4); t = .045
    for x in (-.2, .2):
        box((x, .19, seat / 2), (t, t, seat), m, g, P); box((x, -.2, .5), (t, t, 1.0), m, g, P)
        box((x, 0, seat * .45), (t * .7, .36, t * .7), m, g, P)
    box((0, 0, seat), (.46, .45, .045), m, g, P, bevel=.015)
    for z in (.66, .8, .94): box((0, -.2, z), (.38, .03, .07), m, g, P)

def rooms():
    white, steel, oak = mat('white', '#f3f3ee'), mat('steel', '#a9b1b1'), mat('oak', '#b78a5c')
    # 0 병원
    g, m = 'r0', M(0); sheet, mint, blue = mat('sheet', '#f4f4ef'), mat('mint', '#9fc2b4'), mat('blanket', '#a8bfc6')
    B = m @ Matrix.Translation((-.9, 4.3, 0)) @ Matrix.Rotation(radians(90), 4, 'Z')
    box((0, 0, .42), (.98, 2.1, .1), steel, g, B); box((0, 0, .56), (.94, 2.04, .2), sheet, g, B, bevel=.07); box((0, .55, .665), (.98, .95, .05), blue, g, B, bevel=.02)
    for x in (-.45, .45):
        for y in (-.95, .95): tube((x, y, .06), (x, y, .42), .025, steel, g, B); ball((x, y, .05), (.05, .05, .05), steel, g, B)
    box((0, -1.06, .72), (.98, .04, .62), white, g, B); box((0, 1.06, .62), (.98, .04, .42), white, g, B); box((0, -.76, .74), (.62, .4, .15), sheet, g, B, bevel=.07)
    person(g, m, (-.85, 4.62, 0), 0, 'sit', .66, top='#c9d8d2', leg='#c9d8d2', hair='#c9c6bf', look=-.06, back=-.05)
    tube((-2.35, 4.2, .05), (-2.35, 4.2, 2.05), .016, steel, g, m); tube((-2.5, 4.2, 2.0), (-2.2, 4.2, 2.0), .012, steel, g, m); box((-2.47, 4.2, 1.8), (.13, .04, .24), sheet, g, m, bevel=.02)
    for a in range(5): tube((-2.35, 4.2, .06), (-2.35 + .28 * cos(a * 1.256), 4.2 + .28 * sin(a * 1.256), .04), .014, steel, g, m)
    curtain(g, m, .9, 3.6, -3.0, .35, 2.7, mint, 'y', 20); tube((-3.0, .6, 2.74), (-3.0, 5.9, 2.74), .018, steel, g, m)
    chair(g, m, (.95, 5.0, 0), radians(14), oak); person(g, m, (.95, 5.0, 0), radians(14), 'sit', .47, top='#4d6b86', leg='#4a4f58', look=-.04, skirt=True)
    box((2.2, 7.9, .4), (.55, .5, .8), white, g, m); lathe((2.2, 7.9, .8), [(.05, 0), (.075, .08), (.05, .2), (.06, .24)], mint, g, m)
    window_bars(g, m, WINDOWS[0][0], white, 2, 2, .03); curtain(g, m, 2.4, 3.3, 4.25, .5, 3.7, sheet, 'y', 8, .05); curtain(g, m, 5.95, 6.8, 4.25, .5, 3.7, sheet, 'y', 8, .05)
    # 1 화면 앞
    g, m = 'r1', M(1); cloth, rug, dark = mat('sofa', '#7d8f88'), mat('rug', '#d8c7ae'), mat('dark', '#1c2422')
    box((0, 5.0, .012), (4.4, 3.4, .024), rug, g, m, bevel=0); X = m @ Matrix.Translation((-.7, 3.6, 0))
    box((0, 0, .27), (2.3, .9, .34), cloth, g, X, bevel=.07); box((0, -.4, .6), (2.3, .22, .62), cloth, g, X, bevel=.09)
    for x in (-1.17, 1.17): box((x, 0, .4), (.22, .92, .5), cloth, g, X, bevel=.08)
    person(g, m, (-1.15, 3.72, 0), 0, 'sit', .45, top='#d6cfc0', leg='#51606b', look=-.05); person(g, m, (.25, 5.1, .02), .25, 'floor', top='#c4523f', leg='#56656a', size=.74, look=-.18)
    box((1.9, 5.6, .24), (.95, .6, .05), oak, g, m); [box((1.9 + x, 5.6 + y, .11), (.05, .05, .22), oak, g, m) for x in (-.4, .4) for y in (-.24, .24)]; lathe((1.8, 5.6, .265), [(.035, 0), (.045, .09)], white, g, m)
    box((3.75, 6.9, 1.05), (.75, 1.5, .04), oak, g, m)
    for z in (.03, .55, 1.05, 1.55, 2.05): box((3.85, 6.9, z), (.62, 1.7, .04), oak, g, m)
    for y in (6.07, 7.73): box((3.85, y, 1.04), (.62, .04, 2.06), oak, g, m)
    cols = ['#6f8a80', '#c9b48f', '#8d5f4c', '#dcd7cb', '#53676f', '#a5907a']; y = 6.14; j = 0
    for z in (.05, .57, 1.07, 1.57):
        y = 6.14
        while y < 7.4: t = .035 + .03 * ((j * 7) % 5) / 5; hh = .27 + .1 * ((j * 3) % 4) / 4; box((3.78, y + t / 2, z + hh / 2), (.24, t * .92, hh), mat('bk' + str(j % 6), cols[j % 6]), g, m, bevel=0); y += t; j += 1
    tube((-3.3, 6.9, .02), (-3.3, 6.9, 1.7), .018, dark, g, m); lathe((-3.3, 6.9, 0), [(0, .03), (.17, .03), (.17, 0)], dark, g, m); lathe((-3.3, 6.9, 1.55), [(.24, 0), (.16, .34)], mat('shade', '#ffd9a0', 1.2 if LIT else 1.0), g, m)
    w = ROOMS[1]; b = .09; Y = w['d'] - .06; mon = mat('bezel', '#151b1a')
    box((0, Y, w['z']), (w['w'] + 1.5, .1, w['H'] + .22), mon, g, m, bevel=.03)
    box((0, Y - .22, .28), (3.6, .5, .5), oak, g, m, bevel=.02)
    window_bars(g, m, WINDOWS[1][0], white, 2, 2, .025)
    # 2 교도소
    g, m = 'r2', M(2); iron, conc = mat('iron', '#55605f'), mat('conc', '#aab1b1')
    for z in (.45, 1.65): box((-2.75, 5.2, z), (.95, 2.1, .06), iron, g, m); box((-2.75, 5.2, z + .1), (.9, 2.0, .14), mat('pad', '#b9bdb2'), g, m, bevel=.05)
    for x in (-3.2, -2.29):
        for y in (4.18, 6.22): tube((x, y, 0), (x, y, 2.05), .025, iron, g, m)
    for x, a in ((-1.62, 0), (1.62, 0)):
        for k in range(8): xx = (x / abs(x)) * (HALF + .12 + k * .22); tube((xx, .55, 0), (xx, .55, 4.55), .022, iron, g, m)
    for z in (.9, 2.6): box((-2.35, .55, z), (1.75, .05, .07), iron, g, m); box((2.35, .55, z), (1.75, .05, .07), iron, g, m)
    D = m @ Matrix.Translation((-HALF, .6, 0)) @ Matrix.Rotation(radians(78), 4, 'Z')
    for k in range(8): tube((.1 + k * .36, 0, .1), (.1 + k * .36, 0, 2.75), .022, iron, g, D)
    for z in (.1, 1.1, 2.75): box((1.36, 0, z), (2.62, .05, .06), iron, g, D)
    window_bars(g, m, WINDOWS[2][0], iron, 7, 1, .022)
    lathe((-.75, 4.0, 0), [(.19, 0), (.17, .42), (.2, .44), (.2, .47), (0, .47)], conc, g, m); person(g, m, (-.75, 4.0, 0), 0, 'sit', .47, top='#7d8a92', leg='#6b777f', look=-.06, back=-.04)
    lathe((.85, 4.5, 0), [(.19, 0), (.17, .42), (.2, .44), (.2, .47), (0, .47)], conc, g, m); person(g, m, (.85, 4.5, 0), radians(8), 'sit', .47, top='#8a9298', leg='#6b777f', hair='#5a5550', look=-.02, back=-.08)
    box((2.55, 6.6, .72), (.9, 1.5, .05), oak, g, m); [tube((2.55 + x, 6.6 + y, 0), (2.55 + x, 6.6 + y, .7), .022, iron, g, m) for x in (-.38, .38) for y in (-.66, .66)]
    for k in range(3): box((2.45 + .08 * k, 6.2 + k * .4, .75), (.3, .22, .006), white, g, m, rot=.3 * k - .2, bevel=0)
    lathe((2.75, 7.15, .745), [(.04, 0), (.045, .11)], mint, g, m); [tube((2.75, 7.15, .76), (2.75 + .05 * cos(k * 2), 7.15 + .05 * sin(k * 2), .98), .005, oak, g, m, 5) for k in range(4)]
    # 3 교실
    g, m = 'r3', M(3); paint = [mat('kr', '#c8745c'), mat('kg', '#7fa287'), mat('kb', '#6f93b0'), mat('ky', '#dcb85c')]
    kids = [(-1.75, 4.4, 'floor', '#e07b35', 'rest', .1), (-.75, 4.9, 'floor', '#6f93b0', 'up', .05), (.35, 4.5, 'floor', '#dcb85c', 'rest', -.05), (1.35, 5.0, 'floor', '#7fa287', 'rest', -.12), (-.25, 3.5, 'floor', '#c8745c', 'rest', 0)]
    for x, y, p, c, a, f in kids: lathe((x, y, 0), [(.3, 0), (.3, .035), (0, .04)], paint[(int(y * 10)) % 4], g, m); person(g, m, (x, y, .03), f, p, top=c, leg='#5a6670', size=.76, arm=a, look=-.2)
    person(g, m, (2.75, 6.2, 0), radians(62), 'stand', top='#e6dccb', leg='#55606a', skirt=True, arm='up', look=-.02)
    for q, (x, y) in enumerate(((3.3, 2.6), (3.3, 4.2))):
        box((x, y, .5), (1.0, 1.1, .04), oak, g, m, bevel=.02); [tube((x + a, y + b, 0), (x + a, y + b, .49), .022, white, g, m) for a in (-.42, .42) for b in (-.46, .46)]; chair(g, m, (x - .75, y, 0), radians(-90), paint[q], .72)
        for k in range(3): box((x - .1 + .2 * (k % 2), y - .3 + .3 * k, .525), (.28, .2, .006), white, g, m, rot=.5 * k, bevel=0)
    for w in WINDOWS[3]: window_bars(g, m, w, white, 2, 2, .03)
    box((-4.45, 4.4, .35), (.55, 6.2, .7), oak, g, m)
    for k in range(5): lathe((-4.42, 1.9 + k * 1.2, .7), [(.07, 0), (.1, .16), (.085, .17)], paint[k % 4], g, m); [ball((-4.42 + .06 * cos(j * 1.3), 1.9 + k * 1.2 + .06 * sin(j * 1.3), .95 + .035 * j), (.075, .075, .09), mat('leafy', '#7a9b74'), g, m) for j in range(4)]
    # 4 다음 자리
    g, m = 'r4', M(4); yel = mat('yellow', '#e7d13f'); chair(g, m, (0, 4.6, 0), 0, yel, 1.12); box((2.6, 3.0, .4), (.5, 1.9, .08), oak, g, m); [box((2.6, 3.0 + y, .18), (.44, .06, .36), oak, g, m) for y in (-.75, .75)]
    lathe((0, 4.6, .002), [(1.3, 0), (1.25, 0)], mat('ringy', '#c9b22c'), g, m, seg=80)

def art_and_lights():
    for i, r in enumerate(ROOMS):
        m = M(i); y = r['d'] - (.12 if i == 1 else .03)
        if LIT:
            w, h, z = r['w'] / 2, r['H'] / 2, r['z']
            if r['art']:
                o = mesh('art', [(-w, y, z - h), (w, y, z - h), (w, y, z + h), (-w, y, z + h)], [(0, 1, 2, 3)], mat('art' + r['art'], image=os.path.join(ART, r['art'] + '.webp'), emit=[2.6, 4.2, 2.7, 3.0, 0][i]), None, m)
                uv = o.data.uv_layers.new(name='u'); [setattr(uv.data[k], 'uv', c) for k, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; o['tmp'] = 1
            d = bpy.data.lights.new('spot', 'SPOT'); d.energy = [380, 60, 420, 400, 260][i]; d.color = (1, .93, .82); d.spot_size = radians(74); d.spot_blend = 1; d.shadow_soft_size = .25
            o = bpy.data.objects.new('spot', d); C.collection.objects.link(o); p = Vector((0, r['d'] - 3.1, r['h'] - .15)); o.matrix_world = m @ Matrix.Translation(p) @ (Vector((0, r['d'], r['z'] - .2)) - p).to_track_quat('-Z', 'Y').to_matrix().to_4x4()
            d = bpy.data.lights.new('fill', 'AREA'); d.energy = [60, 60, 75, 60, 14][i]; d.size = 3; d.color = (1, .95, .88)
            o = bpy.data.objects.new('fill', d); C.collection.objects.link(o); o.matrix_world = m @ Matrix.Translation((0, 4, r['h'] - .06))
    # 창으로 드는 해
    if LIT:
        for i, w, e in ((0, WINDOWS[0][0], 900), (2, WINDOWS[2][0], 700), (3, WINDOWS[3][0], 700), (3, WINDOWS[3][1], 700)):
            d = bpy.data.lights.new('sun', 'SPOT'); d.energy = e * 11; d.spot_size = radians(40); d.shadow_soft_size = .06; d.color = (1, .9, .74)
            o = bpy.data.objects.new('sun', d); C.collection.objects.link(o); s = 1 if w[0] > 0 else -1; p = Vector((w[0] + s * 6, w[1] - 2.2, w[2] + 4.6)); o.matrix_world = M(i) @ Matrix.Translation(p) @ (Vector(w[:3]) - p).to_track_quat('-Z', 'Y').to_matrix().to_4x4()
    d = bpy.data.lights.new('beam', 'SPOT'); d.energy = 42000; d.spot_size = radians(40); d.shadow_soft_size = .5; d.spot_blend = .25; d.color = (1, .95, .86)
    o = bpy.data.objects.new('beam', d); C.collection.objects.link(o); p = Vector((-7.5, -8.5, TOP + 13)); o.matrix_world = Matrix.Translation(p) @ (Vector((0, 0, TOP - .5)) - p).to_track_quat('-Z', 'Y').to_matrix().to_4x4()

W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = lin('#223a33'); W.node_tree.nodes['Background'].inputs[1].default_value = .12

split_shell(shell()); hub_things(); rooms(); art_and_lights()
def joined(g):
    for x in C.selected_objects: x.select_set(False)
    for o in GROUP[g]: o.select_set(True)
    C.view_layer.objects.active = GROUP[g][0]; bpy.ops.object.join(); o = C.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.name = g; o.data.name = g; GROUP[g] = [o]
    return o
def cycles(n):
    S.render.engine = 'CYCLES'; p = C.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    S.cycles.device = 'GPU'; S.cycles.samples = n; S.cycles.max_bounces = 7; S.cycles.diffuse_bounces = 6; S.cycles.sample_clamp_indirect = 8; S.cycles.use_denoising = True
S.view_settings.view_transform = 'Standard'

if MODE == 'preview':
    cycles(48); S.render.resolution_x, S.render.resolution_y = 800, 500; S.render.image_settings.file_format = 'JPEG'
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); C.collection.objects.link(cam); S.camera = cam; cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = radians(56)
    def look(p, t, mx=Matrix()): p, t = Vector(p), Vector(t); cam.matrix_world = mx @ Matrix.Translation(p) @ (t - p).to_track_quat('-Z', 'Y').to_matrix().to_4x4()
    V = {'hub': lambda: look((0, -10.4, 1.7), (0, 6, 4.4)), 'up': lambda: look((3, -5, 1.6), (0, 1, 13)), 'over': lambda: look((0, -38, 40), (0, 0, 0))}
    for i in range(N): V[f'r{i}'] = lambda i=i: look((1.15 if i != 2 else .9, .5, 1.62), (-.1, ROOMS[i]['d'], 1.75), M(i))
    for v in av[2:]:
        if v in V: V[v](); S.render.filepath = os.path.join(av[1], f"{v}{'b' if LIT else 'a'}.jpg"); bpy.ops.render.render(write_still=True)

elif MODE == 'glb':
    for g in [k for k in GROUP]:
        o = joined(g); uv = o.data.uv_layers
        while len(uv): uv.remove(uv[0])
        if g[0] in 'gs': continue
        uv.new(name='lm'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=radians(60), island_margin=.0012, area_weight=0, margin_method='FRACTION'); bpy.ops.object.mode_set(mode='OBJECT')
        # 사람은 가까이서 보이므로 빛 그림에서 자리를 더 넓게 준다
        k = {i for i, sl in enumerate(o.material_slots) if sl.material.name.startswith('c#')}; u = o.data.uv_layers['lm'].data
        for p in o.data.polygons:
            if p.material_index in k:
                for j in p.loop_indices: u[j].uv = u[j].uv * (1.5 if g == 'hub' else 2.2)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
        bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0012, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
        print('UV', g, len(o.data.polygons))
    for m in bpy.data.materials: m.use_nodes and None
    blend = av[1].replace('.glb', '.blend'); bpy.ops.wm.save_as_mainfile(filepath=blend)
    for x in bpy.data.objects: x.select_set(False)
    for g in GROUP:
        o = GROUP[g][0]; o.select_set(True); o.data.materials.clear()
    bpy.ops.export_scene.gltf(filepath=av[1], use_selection=True, export_normals=False, export_materials='NONE', export_yup=True, export_apply=True)
