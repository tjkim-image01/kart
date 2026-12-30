"""그림마다 깊이 지도를 만든다. 밝을수록 관람객에게 가깝다. 사용법: python depth.py (numpy, scipy, pillow 필요)
R 깊이, G 보이는 정도(부채의 흰 바탕은 0). ../img/<id>-d.png 로 저장한다."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../img/')
N = 256


def load(i):
    return np.asarray(Image.open(f'{P}{i}.webp').convert('RGB').resize((N, N), Image.LANCZOS)).astype(float) / 255


def blur(a, s): return nd.gaussian_filter(a, s)


def norm(a):
    lo, hi = np.percentile(a, 1), np.percentile(a, 99); return np.clip((a - lo) / (hi - lo + 1e-6), 0, 1)


def body(m):
    """가장 큰 덩어리를 골라 가운데가 불룩한 몸으로."""
    m = nd.binary_opening(blur(m.astype(float), 1.5) > .5, iterations=2); l, n = nd.label(m)
    if n: m = l == 1 + np.argmax(nd.sum(m, l, range(1, n + 1)))
    m = nd.binary_fill_holes(m); d = nd.distance_transform_edt(m); return m, np.sqrt(d / max(d.max(), 1))


Y, X = np.mgrid[0:N, 0:N] / (N - 1)
out = {}
for k in range(1, 17):
    i = f'w{k:02d}'; c = load(i); r, g, b = c[..., 0], c[..., 1], c[..., 2]; L = c.mean(2); sat = c.max(2) - c.min(2)
    fine = norm(L - blur(L, 6)); vis = np.ones((N, N))
    if k in (6, 7, 8):
        mask = {8: (g > .5) & (b > .45) & (r < .75) & (g - r > .06), 7: (g > r * .85), 6: (r > g * .92) & (r > .45)}[k]
        m, d = body(mask); z = np.where(m, .62 + .34 * d, .10 + .30 * norm(blur(L, 5)) + .16 * fine)
    elif k in (1, 2):   # 가운데의 잔이 가장 깊어, 두 얼굴 사이로 지나간다
        side = np.clip(np.abs(X - .5) * 2, 0, 1); z = .06 + .62 * side ** .8 + .22 * norm(blur(sat, 2)) + .1 * fine; z += .22 * np.clip((Y - .7) / .3, 0, 1)
    elif k in (3, 5): z = .12 + .6 * norm(blur(L, 3)) + .22 * fine
    elif k == 4:
        m, d = body((b < r * .86) & (sat < .5) & (L < .66)); z = np.where(m, .66 + .3 * d, .15 + .45 * norm(blur(sat, 3)) + .15 * fine)
    elif k in (9, 10, 11):
        bg = nd.binary_opening(L > .985, iterations=1); l, n = nd.label(L > .97); edge = set(np.unique(np.r_[l[0], l[-1], l[:, 0], l[:, -1]])) - {0}
        vis = 1. - np.isin(l, list(edge)); vis = nd.binary_erosion(vis > .5, iterations=1).astype(float); vis[:6] = 0; vis[-6:] = 0; z = .35 + .3 * norm(blur(sat, 2)) + .2 * fine
    elif k == 12: z = .05 + .85 * Y ** 1.3 + .16 * fine
    elif k == 13:
        m, d = body((L > .70) & (Y > .45) & (Y < .8)); z = np.where(m, .6 + .2 * d, np.where(Y > .68, .3 + .7 * (Y - .68) / .32, .08 + .1 * fine))
    elif k == 14:
        m, d = body((g > r * .8) & (sat > .2)); z = np.where(m, .62 + .34 * d, .12 + .2 * fine + .1 * Y)
    elif k == 15:
        m, d = body(((r > .6) & (g < .3)) | ((g > r) & (g > b) & (L < .5))); z = np.where(m, .8 + .16 * d, .15 + .3 * norm(blur(L, 4)) + .25 * fine)
    else:
        m, d = body(g > r); z = np.where(m, .6 + .3 * d, .12 + .25 * fine)
    a = np.clip(blur(z, .8), 0, 1)
    if k in (9, 10, 11):   # 부채는 오려 낸 테두리가 매끈하도록 크게 다시 딴다
        B = 1024; im = np.asarray(Image.open(f'{P}{i}.webp').convert('RGB').resize((B, B), Image.LANCZOS)).astype(float).mean(2) / 255
        l, n = nd.label(im > .965); edge = set(np.unique(np.r_[l[0], l[-1], l[:, 0], l[:, -1]])) - {0}; big = ~np.isin(l, list(edge)); big[:24] = 0; big[-24:] = 0
        big = nd.binary_opening(nd.binary_fill_holes(big), iterations=5); l, n = nd.label(big); big = l == 1 + np.argmax(nd.sum(big, l, range(1, n + 1)))
        vis = np.clip((blur(big.astype(float), 5) - .5) * 2.2 + .12, 0, 1); a = nd.zoom(a, B / N, order=1)
    Image.fromarray(np.dstack([a * 255, vis * 255, np.zeros_like(a)]).astype('uint8')).save(f'{P}{i}-d.png'); out[k] = (a * vis)[::len(a) // N, ::len(a) // N]
if os.environ.get('SHEET'):
    Image.fromarray((np.vstack([np.hstack([out[r * 8 + q + 1] for q in range(8)]) for r in range(2)]) * 255).astype('uint8')).save(os.environ['SHEET'])
