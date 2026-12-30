"""작품 15점의 선과 면을 막대로 떼어 lines-data.js 를 만든다. 홈페이지와 영상이 이 막대로 의자를 짓는다.

실행: uv run --with numpy --with "opencv-python-headless<5" python tools/make_lines.py [검사용 그림을 둘 폴더]
막대 하나 = [가운데 x, y, 길이, 두께, 각도, 색 번호]. x, y, 길이, 두께는 그림 너비를 10000으로 둔 값, 각도는 0.01도.
"""
import json, math, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import cv2, numpy as np

ROOT = Path(__file__).resolve().parent.parent
SIZE = 640           # 긴 변을 이 크기로 줄여서 찾는다
# bg: 바탕으로 볼 색. back: 뒤에 선 그림자. ink: 선. 물감 색은 작품 사진에서 뽑았다
WORKS = {
    'w01': dict(bg=['#928E86', '#7E7D7C', '#A6A39C'], back=['#4F5052', '#636363'], ink=['#121315']),
    'w02': dict(bg=['#DEDADD', '#C0BEC0', '#ADABAD', '#8A898B'], back=[], ink=['#1C1C1F']),
    'w03': dict(bg=['#E3E1E7', '#C4C1C6', '#AAA7AC'], back=['#5E5E61', '#838086'], ink=['#0F1012', '#E0408A']),
    'w04': dict(bg=['#D7DEDE', '#C0C5C7', '#B2B6B8', '#8D9195'], back=[], ink=['#18191C']),
    'w05': dict(bg=['#D8D119', '#BFBB1E'], back=['#9DA525'], ink=['#253178']),
    'w06': dict(bg=['#E5EA3B', '#D8DE40', '#BEC64C'], back=[], ink=['#28306A']),
    'w07': dict(bg=['#CFC70B', '#BAB311', '#9C9A2C'], back=[], ink=['#2A2A56']),
    'w08': dict(bg=['#E1E121'], back=['#147360'], ink=['#57C7C2']),
    'w09': dict(bg=['#28473D', '#1C362C'], back=['#4D6D46'], ink=['#C5C726']),
    'w10': dict(bg=['#29483E', '#1C3830'], back=['#4C6F47'], ink=['#C5C726']),
    'w11': dict(bg=['#0C5632'], back=['#516F48'], ink=['#5FBEDB', '#D3C742']),
    'w12': dict(bg=['#274840', '#1E3B34'], back=['#44613A', '#607D45'], ink=['#BDC32F']),
    'w13': dict(bg=['#51103C'], back=[], ink=['#C4317F', '#EBE139', '#6AB4D8']),
    'w14': dict(bg=['#FBFB04'], back=[], ink=['#690657']),
    'w15': dict(bg=['#9A0219'], back=[], ink=['#D5974D', '#FBF8F2', '#C80D21', '#F2332F']),
}
rgb = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def lab(colors):
    return cv2.cvtColor(np.array([colors], np.uint8), cv2.COLOR_RGB2LAB)[0].astype(np.float32)


def bars(mask, minlen, maxthick, limit, step, stop=.965):
    """mask 를 덮는 곧은 막대를 큰 것부터 고른다. 각도마다 그림을 돌려 가로로 이어진 줄을 찾는다."""
    H, W = mask.shape; D = int(math.hypot(W, H)) + 4
    m = mask.astype(np.uint8); left = m.copy(); total = max(1, int(m.sum())); cand = []
    for deg in np.arange(0, 180, step):
        a = math.radians(deg); c, s = math.cos(a), math.sin(a)
        M = np.array([[c, s, D / 2 - c * W / 2 - s * H / 2], [-s, c, D / 2 + s * W / 2 - c * H / 2]])
        r = cv2.warpAffine(m, M, (D, D), flags=cv2.INTER_NEAREST); r[:, 0] = r[:, -1] = 0
        d = np.diff(r.astype(np.int8).ravel()); a0, a1 = np.where(d == 1)[0] + 1, np.where(d == -1)[0] + 1
        k = a1 - a0 >= minlen; b0, n = a0[k], (a1 - a0)[k]
        y = b0 // D - D / 2; x = b0 % D + n / 2 - D / 2
        cand.append(np.stack([n, W / 2 + c * x - s * y, H / 2 + s * x + c * y, np.full(len(n), a)], 1))
    cand = np.concatenate(cand) if cand else np.zeros((0, 4))
    cand = cand[np.argsort(-cand[:, 0])]; out = []
    # 거의 같은 자리, 같은 각도의 후보는 가장 긴 것 하나만 남긴다
    key = np.stack([cand[:, 1] // 3, cand[:, 2] // 3, np.degrees(cand[:, 3]) // 4, np.log2(np.maximum(cand[:, 0], 1)) // .5], 1).astype(np.int64)
    key = ((key[:, 0] * 1000 + key[:, 1]) * 50 + key[:, 2]) * 30 + key[:, 3]
    cand = cand[np.sort(np.unique(key, return_index=True)[1])]

    def share(g, cx, cy, a, l, off=0.):
        t = np.arange(-l / 2, l / 2 + .5, 1 if l < 60 else 2); c, s = math.cos(a), math.sin(a)
        x = np.rint(cx + t * c - off * s).astype(int); y = np.rint(cy + t * s + off * c).astype(int)
        ok = (x >= 0) & (y >= 0) & (x < W) & (y < H)
        return g[y[ok], x[ok]].sum() / len(t)

    for l, cx, cy, a in cand:
        if len(out) >= limit or left.sum() < (1 - stop) * total: break
        if share(left, cx, cy, a, l) < .72: continue
        t = [0, 0]
        for i, sg in enumerate((-1, 1)):
            while t[0] + t[1] < maxthick and share(m, cx, cy, a, l, sg * (t[i] + 1)) > .93: t[i] += 1
        off = (t[1] - t[0]) / 2; th = t[0] + t[1] + 1
        if th > l * 1.05: continue                                # 짧은 쪽은 옆 방향 막대가 맡는다
        cx, cy = cx - off * math.sin(a), cy + off * math.cos(a)
        box = cv2.boxPoints(((cx, cy), (l + .6, th + .6), math.degrees(a)))
        cv2.fillPoly(left, [np.rint(box).astype(np.int32)], 0)
        out.append((cx, cy, l + .6, th + .2, math.degrees(a)))
    # 남은 작은 칸(바둑판 무늬)은 덩어리째 네모로 바꾼다
    n, ids, st, _ = cv2.connectedComponentsWithStats(left, connectivity=4); rest = []
    for i in range(1, n):
        if st[i][4] < 9: continue
        p = np.argwhere(ids[st[i][1]:st[i][1] + st[i][3], st[i][0]:st[i][0] + st[i][2]] == i)[:, ::-1] + st[i][:2]
        (cx, cy), (w, h), g = cv2.minAreaRect(p.astype(np.float32))
        if st[i][4] > .5 * (w + 1) * (h + 1): rest.append((st[i][4], (cx, cy, w + 1, h + 1, g)) if w >= h else (st[i][4], (cx, cy, h + 1, w + 1, g + 90)))
    rest.sort(key=lambda r: -r[0])
    return out + [r for _, r in rest[:max(0, limit - len(out)) + 160]]


def make(job):
    name, w = job
    im = cv2.imread(str(ROOT.parent / '001/img' / f'{name}.webp')); H0, W0 = im.shape[:2]; k = SIZE / max(H0, W0)
    im = cv2.resize(im, (round(W0 * k), round(H0 * k)), interpolation=cv2.INTER_AREA); H, W = im.shape[:2]
    px = cv2.cvtColor(cv2.bilateralFilter(im, 5, 22, 5), cv2.COLOR_BGR2LAB).astype(np.float32)
    names = [*w['bg'], *w['back'], *w['ink']]; near = lab([rgb(h) for h in names])
    d = np.stack([((px - q) ** 2).sum(2) for q in near]); who = d.argmin(0); nb, nk = len(w['bg']), len(w['back'])
    out, pal = [], [*w['back'], *w['ink']]; draw = np.full((H, W, 3), rgb(w['bg'][0])[::-1], np.uint8)
    ink_any = who >= nb + nk
    for i in range(nb, len(names)):
        g = (who == i).astype(np.uint8); shadow = i < nb + nk
        if shadow:                                                # 그림자는 앞의 선에 가린 자리까지 이어 큰 면으로
            g = cv2.morphologyEx(g, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
            g = cv2.morphologyEx(g | (ink_any & (cv2.dilate(g, np.ones((7, 7), np.uint8)) > 0)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
            bs = bars(g, 45, 100, 26, 3., .9)[:26]
        else:
            thick = 200 if name == 'w15' else 34
            bs = bars(g, 11, thick, 460 if len(w['ink']) == 1 else 260, 2.)
        if name == 'w15' and names[i] == '#FBF8F2':               # 흰 등판은 네모 하나로 둔다
            x0, y0, x1, y1 = .338 * W, .331 * W, .669 * W, .683 * W
            bs = [((x0 + x1) / 2, (y0 + y1) / 2, y1 - y0, x1 - x0, 90.)] + [b for b in bs if not (x0 - 6 < b[0] < x1 + 6 and y0 - 6 < b[1] < y1 + 6)]
        for cx, cy, l, t, a in bs:
            out.append([round((cx + .5) / W * 1e4 - 5000), round((H / 2 - cy - .5) / W * 1e4), round(l / W * 1e4), round(t / W * 1e4), round(-a * 100) % 18000, i - nb])
            cv2.fillPoly(draw, [np.rint(cv2.boxPoints(((cx, cy), (l, t), a)) * 8).astype(np.int32)], rgb(names[i])[::-1], cv2.LINE_AA, 3)
    got = np.abs(cv2.cvtColor(draw, cv2.COLOR_BGR2LAB).astype(np.float32)[None] - near[:, None, None]).sum(3).argmin(0) >= nb + nk
    iou = (got & ink_any).sum() / (got | ink_any).sum()
    if len(sys.argv) > 1: cv2.imwrite(f'{sys.argv[1]}/lines-{name}.png', np.hstack([im, draw]))
    print(f'{name}: 막대 {len(out)}개, 선이 겹치는 정도 {iou:.2f}', flush=True)
    return name, dict(w=W0, h=H0, bg=w['bg'][0], back=nk, pal=pal, bars=[v for b in out for v in b])


ONLY = sys.argv[2:]   # 작품 번호를 적으면 그것만 시험한다(파일은 만들지 않는다)
if __name__ == '__main__':
    with ProcessPoolExecutor(5) as ex: data = dict(ex.map(make, [(k, v) for k, v in WORKS.items() if not ONLY or k in ONLY]))
    if ONLY: sys.exit()
    f = ROOT / 'lines-data.js'
    f.write_text('/* tools/make_lines.py 가 만든 파일. 직접 고치지 않는다 */\nwindow.OLINES=' + json.dumps(data, separators=(',', ':')) + ';\n')
    print(f.name, f.stat().st_size // 1024, 'KB')
