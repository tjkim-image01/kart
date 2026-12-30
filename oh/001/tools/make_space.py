"""작품 사진의 선을 3D 조각으로 바꿔 space-data.js 를 만든다.

원리: 조각의 앞면은 모두 '정면에 선 눈'에서 뻗은 시선 위에 있다. 깊이(1/거리)만 다르므로
어디에 떠 있든 정면에서 보면 원작과 정확히 겹친다.

실행: uv run --with numpy --with "opencv-python-headless<5" --with shapely --with mapbox-earcut python tools/make_space.py
"""
import heapq, json, math, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import cv2, numpy as np, mapbox_earcut as earcut
from shapely.geometry import Polygon, MultiPolygon, Point
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
F = 1.5                      # 초점거리. 그림 가로를 1로 둔다
rng = np.random.default_rng(7)

def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]

def vectorize(mask, eps=.8, least=10):
    cs, hi = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    if hi is None: return MultiPolygon()
    ap = lambda c: cv2.approxPolyDP(c, eps, True)[:, 0].astype(float) + .5
    for i, c in enumerate(cs):
        if hi[0][i][3] >= 0 or cv2.contourArea(c) < least: continue
        o = ap(c)
        if len(o) < 3: continue
        holes, j = [], hi[0][i][2]
        while j >= 0:
            if cv2.contourArea(cs[j]) >= 5 and len(ap(cs[j])) >= 3: holes.append(ap(cs[j]))
            j = hi[0][j][0]
        out.append(Polygon(o, holes).buffer(0))
    return unary_union(out)

def bars(mask, need, minlen, maxthick, limit, gap=7, step=.5, stop=.97):
    """mask 안에 들어가는 길고 곧은 막대를 긴 것부터 고른다. 반 크기에서 찾는다."""
    m = cv2.resize(mask, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA) > 100
    left = cv2.resize(need, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA) > 100
    H, W = m.shape; D = int(math.hypot(W, H)) + 4; L = minlen / 2
    src = m.astype(np.uint8); heap = []
    def pts(cx, cy, a, l, off=0.):
        s = np.arange(-l / 2, l / 2 + .5); c, n = math.cos(a), math.sin(a)
        x = np.rint(cx + s * c - off * n).astype(int); y = np.rint(cy + s * n + off * c).astype(int)
        ok = (x >= 0) & (y >= 0) & (x < W) & (y < H); return x, y, ok
    def frac(g, *a):
        x, y, ok = pts(*a); return g[y[ok], x[ok]].sum() / len(x)
    for deg in np.arange(0, 180, step):
        a = math.radians(deg); c, s = math.cos(a), math.sin(a)
        M = np.array([[c, s, D / 2 - c * W / 2 - s * H / 2], [-s, c, D / 2 + s * W / 2 - c * H / 2]])
        r = cv2.warpAffine(src, M, (D, D), flags=cv2.INTER_NEAREST)
        r = cv2.morphologyEx(r, cv2.MORPH_CLOSE, np.ones((1, gap), np.uint8)); r[:, 0] = r[:, -1] = 0
        d = np.diff(r.astype(np.int8).ravel()); a0, a1 = np.where(d == 1)[0] + 1, np.where(d == -1)[0] + 1
        k = a1 - a0 >= L
        for b0, b1 in zip(a0[k], a1[k]):
            y = b0 // D; x = (b0 % D + (b1 - b0) / 2) - D / 2; yy = y - D / 2
            heapq.heappush(heap, (-(b1 - b0), W / 2 + c * x - s * yy, H / 2 + s * x + c * yy, a, float(b1 - b0)))
    out, total = [], max(1, left.sum())
    while heap and len(out) < limit and left.sum() > (1 - stop) * total:
        sc, cx, cy, a, l = heapq.heappop(heap)
        x, y, ok = pts(cx, cy, a, l); now = left[y[ok], x[ok]].sum()
        if now < L * .7: continue
        if now < -sc * .97: heapq.heappush(heap, (-float(now), cx, cy, a, l)); continue
        best = None
        for da in (0, -.3, .3, -.8, .8, -1.6, 1.6):
            b = a + math.radians(da)
            if frac(m, cx, cy, b, l) < .9: continue
            t = [0, 0]
            for i, sg in enumerate((-1, 1)):
                while t[0] + t[1] < maxthick / 2 and frac(m, cx, cy, b, l, sg * (t[i] + 1)) > .93: t[i] += 1
            if best is None or t[0] + t[1] > best[0]: best = (t[0] + t[1], b, t)
        if best is None: continue
        th, b, t = best; off = (t[1] - t[0]) / 2
        cx, cy = cx - off * math.sin(b), cy + off * math.cos(b)
        c, s = math.cos(b), math.sin(b); hl, ht = l / 2 + 1.5, (th + 1) / 2 + 1
        q = np.array([[cx + i * hl * c - j * ht * s, cy + i * hl * s + j * ht * c] for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        paint = np.zeros((H, W), np.uint8); cv2.fillPoly(paint, [np.rint(q).astype(np.int32)], 1); left &= paint == 0
        out.append(dict(q=Polygon(q * 2), a=b, l=l * 2, t=(th + 1) * 2, c=(cx * 2, cy * 2)))
    return out

class Work:
    def __init__(s, name, ink):
        s.img = cv2.imread(str(ROOT / 'img' / (name + '.webp'))); s.H, s.W = s.img.shape[:2]
        s.name, s.pieces, s.ids = name, [], {}
        s.mask = (ink(cv2.GaussianBlur(s.img, (3, 3), 0).astype(int)) * 255).astype(np.uint8)
        s.shape = vectorize(s.mask); s.deep = cv2.erode(s.mask, np.ones((3, 3), np.uint8))
        s.ink = s.color(s.deep)
    def color(s, m):
        px = s.img[m > 0]; return [int(v) for v in np.median(px, 0)[::-1]]
    def n(s, x, y): return (x - s.W / 2) / s.W, -(y - s.H / 2) / s.W
    def gid(s, plane): return s.ids.setdefault(tuple(plane), len(s.ids))
    def flat(s, w): return (0., 0., w)
    def through(s, a, wa, b, wb):
        """a 에서 b 로 가며 깊이가 바뀌는 면. 막대 방향으로만 기운다."""
        (ax, ay), (bx, by) = s.n(*a), s.n(*b); dx, dy = bx - ax, by - ay; k = (wb - wa) / (dx * dx + dy * dy)
        return (k * dx, k * dy, wa - k * (dx * ax + dy * ay))
    def upright(s, a, wa, b, wb):
        ax, bx = s.n(*a)[0], s.n(*b)[0]; k = (wb - wa) / (bx - ax); return (k, 0., wa - k * ax)
    def add(s, geom, plane, depth, kind, least=6, color=None):
        for p in polys(geom):
            p = p.simplify(1.4)
            for p in polys(p.buffer(0)):
                if p.area < least: continue
                rings = [np.array(r.coords)[:-1] for r in (p.exterior, *p.interiors)]
                v = np.concatenate(rings); ends = np.cumsum([len(r) for r in rings]).astype(np.uint32)
                tri = earcut.triangulate_float64(v, ends)
                s.pieces.append(dict(v=np.rint(v * 2).astype(int).ravel().tolist(), e=ends.tolist(), t=tri.tolist(),
                    p=[round(float(x), 4) for x in plane], g=s.gid(plane), d=round(depth, 4), k=kind, **({'c': color} if color else {})))
    def data(s, **kw): return dict(w=s.W, h=s.H, f=F, ink=s.ink, pieces=s.pieces, **kw)
    def report(s):
        r = np.zeros((s.H, s.W), np.uint8)
        for p in s.pieces:
            if p['k'] == 'ghost': continue
            v = np.array(p['v']).reshape(-1, 2) / 2
            for i in range(0, len(p['t']), 3): cv2.fillConvexPoly(r, np.rint(v[p['t'][i:i + 3]] * 8 - 4).astype(np.int32), 255, shift=3)
        a, b = s.mask > 0, r > 0
        print(f"{s.name}: 조각 {len(s.pieces)}, 삼각형 {sum(len(p['t']) for p in s.pieces) // 3}, 원작과 겹침 {(a & b).sum() / (a | b).sum():.3f}")
        return r

def chairs_yellow():
    w = Work('w06', lambda i: (i[..., 2] < 140) & (i[..., 1] < 145)); M = w.shape
    used = []
    def chair(A, B, C, D, scale, faces, dep):
        # 앉는 면은 평행사변형: A + C = B + D 를 풀면 네 귀의 거리가 나온다
        (ax, ay), (bx, by), (cx, cy), (dx, dy) = (w.n(*q) for q in (A, B, C, D))
        a, c, d = np.linalg.solve([[1, 1, -1], [ax, cx, -dx], [ay, cy, -dy]], [1, bx, by])
        wA, wB, wC, wD = (scale / q for q in (a, 1, c, d)); print('  의자 깊이', [round(float(q), 3) for q in (wA, wB, wC, wD)])
        P = np.array([[*w.n(*q), 1] for q in (A, B, D)]); top = tuple(np.linalg.solve(P, [wA, wB, wD]))
        planes = dict(top=top, front=w.upright(A, wA, B, wB), side=w.upright(B, wB, C, wC), back=w.upright(A, wA, D, wD), far=w.upright(D, wD, C, wC))
        taken = Polygon()
        for name, poly in faces:
            q = Polygon(poly).buffer(0).difference(taken); taken = taken.union(q); used.append(q)
            w.add(M.intersection(q), planes[name], dep[name], name)
    chair((413, 612), (838, 642), (978, 465), (658, 459), 1.06, [
        ('top', [(408, 604), (436, 588), (436, 570), (650, 456), (986, 456), (986, 482), (846, 652), (410, 652)]),
        ('back', [(300, 60), (450, 60), (680, 110), (662, 500), (436, 640), (433, 1000), (374, 1000), (312, 420)]),
        ('front', [(370, 648), (812, 650), (812, 1140), (738, 1140), (738, 1006), (520, 1010), (370, 1045)]),
        ('side', [(812, 640), (986, 470), (986, 890), (940, 940), (850, 1000), (835, 1140), (812, 1140)])],
        dict(top=.022, back=.03, front=.03, side=.03))
    chair((1143, 684), (1235, 803), (1533, 757), (1412, 672), .94, [
        ('top', [(1136, 679), (1440, 676), (1534, 736), (1534, 762), (1235, 808), (1136, 700)]),
        ('far', [(1370, 385), (1560, 345), (1630, 365), (1630, 520), (1575, 755), (1549, 868), (1534, 868), (1530, 736), (1430, 680), (1380, 680)]),
        ('front', [(1132, 690), (1222, 790), (1221, 1000), (1160, 1078), (1130, 1078)]),
        ('side', [(1221, 780), (1540, 750), (1549, 868), (1549, 1040), (1300, 1135), (1215, 1135)])],
        dict(top=.022, far=.03, front=.026, side=.03))
    rest = M.difference(unary_union(used).buffer(.3))
    rm = np.zeros_like(w.mask)
    for p in polys(rest):
        cv2.fillPoly(rm, [np.rint(np.array(r.coords)).astype(np.int32) for r in (p.exterior, *p.interiors)], 255)
    fat = cv2.dilate(cv2.morphologyEx(rm, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))), np.ones((5, 5), np.uint8)) & rm
    blobs = [p for p in polys(vectorize(fat)) if p.area > 90]
    near = [.72, 1.3, .8, 1.18, .66, 1.24, .76, 1.1]
    groups = sorted(polys(unary_union([p.buffer(6) for p in blobs])), key=lambda q: -q.area)
    for i, g in enumerate(groups):
        x0, y0, x1, y1 = g.bounds; b = near[i % 8]; pl = w.through((x0, y0), b * .93, (x1 + 1, y1 + 1), b * 1.07)
        for p in blobs:
            if g.contains(p.representative_point()): w.add(p.buffer(.4).intersection(rest), pl, .02, 'slab')
    thin = cv2.subtract(rm, cv2.dilate(fat, np.ones((3, 3), np.uint8)))
    sticks = bars(rm, thin, 70, 9, 60, gap=13, stop=.99); fatg = unary_union(blobs)
    for i, b in enumerate(sticks):
        h = b['l'] / 2; c, s = math.cos(b['a']), math.sin(b['a']); (x, y) = b['c']
        lean = rng.uniform(.18, .42) * (1 if i % 2 else -1) * min(1, b['l'] / 400); mid = [1.12, .84, 1.22, .92][i % 4]
        for o in sticks[:i]:
            turn = abs((b['a'] - o['a'] + math.pi / 2) % math.pi - math.pi / 2); ex, ey = x - o['c'][0], y - o['c'][1]
            if turn < .035 and abs(-ex * math.sin(o['a']) + ey * math.cos(o['a'])) < 14 and math.hypot(ex, ey) < (b['l'] + o['l']) / 2 + 90: b['p'] = o['p']; break
        else: b['p'] = w.through((x - h * c, y - h * s), mid - lean / 2, (x + h * c, y + h * s), mid + lean / 2)
        w.add(b['q'].intersection(rest).difference(fatg), b['p'], .006, 'line', 4)
    over = rest.difference(unary_union([b['q'] for b in sticks] + [fatg.buffer(.5)]))
    for p in polys(over):
        if p.area > 14 and sticks: w.add(p, min(sticks, key=lambda b: b['q'].distance(p))['p'], .006, 'line')
    # 뒤에 선 옅은 그림자 의자들: 조명 얼룩과 섞여 있어 윤곽은 사진을 보고 손으로 땄다
    clean = cv2.dilate(w.mask, np.ones((7, 7), np.uint8)) == 0; every = np.zeros_like(w.mask)
    ghosts = [
        [(126, 222), (182, 195), (232, 212), (234, 243), (450, 287), (450, 632), (738, 640), (728, 1072), (690, 1088), (651, 1072), (651, 985), (380, 985), (380, 800), (195, 812)],
        [(60, 802), (118, 765), (155, 778), (155, 803), (380, 845), (640, 870), (638, 1200), (555, 1200), (555, 1087), (375, 1048), (355, 1236), (122, 1236)],
        [(1333, 130), (1535, 72), (1540, 42), (1585, 24), (1642, 52), (1605, 330), (1590, 620), (1548, 885), (1535, 1040), (1500, 1062), (1458, 1040), (1458, 890), (1220, 890), (1220, 1060), (1185, 1077), (1152, 1062), (1152, 900), (1055, 870), (1040, 480), (1350, 470)],
        [(1800, 240), (1762, 258), (1775, 612), (1450, 618), (1545, 885), (1543, 1210), (1588, 1225), (1628, 1208), (1628, 1045), (1800, 1015)]]
    for i, g in enumerate(ghosts):
        one = np.zeros_like(w.mask); cv2.fillPoly(one, [np.array(g, np.int32)], 255); every |= one
        w.add(Polygon(g).buffer(0), w.flat([.62, .68, .60, .57][i]), .0, 'ghost', color=w.color(((one > 0) & clean).astype(np.uint8)))
    paper = w.color(((every == 0) & clean).astype(np.uint8))
    return w, w.data(bg=paper, wall=.54, pivot=.92)

def cross_lemon():
    w = Work('w14', lambda i: (i[..., 1] < 135)); M = w.shape
    bs = bars(w.mask, w.mask, 90, 44, 130, gap=5, step=1.5, stop=.98)
    solid = M.buffer(1.5, join_style=2).buffer(-1.5, join_style=2)   # 선이 스친 자리의 잔 톱니를 메운다
    for i, b in enumerate(bs):
        c, s = math.cos(b['a']), math.sin(b['a']); up = abs(s) > .8; flat = abs(c) > .9; h = b['l'] / 2; (x, y) = b['c']
        # 수직은 앞뒤로 줄지어 서고, 수평은 그 사이를 지난다
        mid = (1.0 + .34 * math.sin(i * 2.4)) if up else (1.0 + .30 * math.cos(i * 1.9)) if flat else (1.0 + .4 * math.sin(i * 3.3))
        lean = 0 if b['t'] > 14 else rng.uniform(-.22, .22)
        b['p'] = w.through((x - h * c, y - h * s), mid - lean / 2, (x + h * c, y + h * s), mid + lean / 2)
        w.add(b['q'].intersection(solid), b['p'], min(.035, max(.007, b['t'] / w.W)), 'up' if up else 'flat' if flat else 'line', 8)
    for p in polys(M.difference(unary_union([b['q'] for b in bs]))):
        if p.area > 16: w.add(p, min(bs, key=lambda b: b['q'].distance(p))['p'], .008, 'line')
    return w, w.data(bg=w.color(cv2.bitwise_not(cv2.dilate(w.mask, np.ones((9, 9), np.uint8)))), wall=0, pivot=1.0)

def make(job):
    fn, dbg = job; t = time.time(); w, d = fn(); w.report(); print(f'  {time.time() - t:.1f}초', d['ink'], d['bg'], flush=True)
    if dbg:
        v = np.full((w.H, w.W, 3), 255, np.uint8)
        for p in sorted(w.pieces, key=lambda p: p['k'] != 'ghost'):
            q = np.array(p['v']).reshape(-1, 2) / 2; col = tuple(int(x) for x in rng.integers(0, 200, 3)) if p['k'] != 'ghost' else (190, 230, 230)
            for i in range(0, len(p['t']), 3): cv2.fillConvexPoly(v, np.rint(q[p['t'][i:i + 3]]).astype(np.int32), col)
        cv2.imwrite(f'{dbg}/dbg-{w.name}.png', v)
    return w.name, d

if __name__ == '__main__':
    dbg = sys.argv[1] if len(sys.argv) > 1 else None
    with ProcessPoolExecutor(2) as ex: out = dict(ex.map(make, [(chairs_yellow, dbg), (cross_lemon, dbg)]))
    f = ROOT / 'space-data.js'
    f.write_text('/* tools/make_space.py 가 만든 파일. 직접 고치지 않는다 */\nwindow.OSPACE=' + json.dumps(out, separators=(',', ':')) + ';\n'); print(f.name, f.stat().st_size // 1024, 'KB')
