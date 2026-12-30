"""작가 영상의 음악과 소리. 녹음이나 음원 없이 나무 막대 소리(마림바)를 계산해 만든다. film.js 와 같은 시간표를 쓴다.
실행: uv run --with numpy python score.py out.wav"""
import sys, wave
import numpy as np
R, LEN = 44100, 77.5
rng = np.random.default_rng(5); dry = np.zeros((int(R * LEN), 2)); wet = np.zeros_like(dry)

def put(sig, t, g=1., pan=0., send=.3):
    i = int(t * R)
    if i < 0 or i >= len(dry): return
    sig = sig[:len(dry) - i]; st = np.stack([sig * np.sqrt((1 - pan) / 2), sig * np.sqrt((1 + pan) / 2)], 1) * g
    dry[i:i + len(sig)] += st; wet[i:i + len(sig)] += st * send
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
memo = {}
def marimba(m):
    if m not in memo:
        f = hz(m); d = 1.1 * (60 / m) ** 1.6; t = np.arange(int(R * min(2.2, d * 3))) / R
        s = np.sin(2 * np.pi * f * t) * np.exp(-t / d * 2.4) + .28 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / d * 9) + .1 * np.sin(2 * np.pi * f * 9.6 * t) * np.exp(-t / d * 26)
        n = rng.normal(size=len(t)) * np.exp(-t * 420) * .22; s = s + np.convolve(n, np.ones(6) / 6, 'same'); s[:40] *= np.linspace(0, 1, 40); memo[m] = s
    return memo[m]
def clack(k=0):
    f = rng.uniform(620, 2300) * (1 - .45 * k); t = np.arange(int(R * .13)) / R
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 62) + .5 * np.sin(2 * np.pi * f * 2.71 * t) * np.exp(-t * 110) + rng.normal(size=len(t)) * np.exp(-t * 520) * .5
    s[:12] *= np.linspace(0, 1, 12); return s
def boom(f0=95, f1=38, d=.9):
    t = np.arange(int(R * d * 2)) / R; f = f1 + (f0 - f1) * np.exp(-t * 16); return np.tanh(1.6 * np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t / d * 3.2)) * np.minimum(1, t * 900)
def band(x, lo, hi):
    F = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / R); F *= 1 / (1 + (q / hi) ** 4) * (1 - 1 / (1 + (q / max(lo, 1)) ** 4)); return np.fft.irfft(F, len(x))
def whoosh(d, up=True, lo=300, hi=5200):
    n = int(R * d); x = rng.normal(size=n); t = np.linspace(0, 1, n); a = band(x, lo, hi * .35); b = band(x, lo * 2.5, hi); env = (t ** 2.6 if up else np.sin(np.pi * t) ** 1.7) * np.minimum(1, (1 - t) * 30); return (a * (1 - t) + b * t) * env * 1.6
def bass(m, d):
    f = hz(m); t = np.arange(int(R * d)) / R; s = np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) + .12 * np.sin(6 * np.pi * f * t); return np.tanh(s * 1.2) * np.minimum(1, t * 120) * np.minimum(1, (d - t) * 14) * np.exp(-t * .9)
def pad(ms, d, g=.05, a=.6, z=.8, bright=900):
    t = np.arange(int(R * d)) / R; env = np.minimum(1, t / a) * np.minimum(1, (d - t) / z)
    for m in ms:
        for c, p in ((-.07, -.6), (.06, .6), (0, 0)):
            f = hz(m + c); s = sum(np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6)) / k for k in (1, 2, 3, 4, 5) if f * k < bright * 3) ; yield band(s, 60, bright) * env * g, p
def pads(ms, t0, d, **k):
    for s, p in pad(ms, d, **k): put(s, t0, 1, p, .5)
def clacks(t0, t1, n, g=.09, k=0, shape=1.):
    for u in rng.random(n) ** shape: put(clack(k), t0 + (t1 - t0) * u, g * rng.uniform(.35, 1), rng.uniform(-.8, .8), .25)
def hit(t, g=1.):
    put(boom(), t, .62 * g, 0, .25); [put(clack(.4), t + rng.uniform(0, .012), .2 * g, rng.uniform(-.5, .5), .5) for _ in range(5)]
def run(notes, t0, t1, step, g=.2, acc=4):
    i, t = 0, t0
    while t < t1 - 1e-6: put(marimba(notes[i % len(notes)]), t, g * (1.25 if i % acc == 0 else rng.uniform(.62, .85)), .35 * np.sin(i * 1.7), .28); i += 1; t = t0 + i * step
def kick(t0, t1, step=.5, g=.4):
    for t in np.arange(t0, t1 - 1e-6, step): put(boom(120, 46, .32), t, g, 0, .05)
def tick(t0, t1, step=.25, g=.05):
    for i, t in enumerate(np.arange(t0, t1 - 1e-6, step)): put(clack(-.4), t, g * (1.4 if i % 2 else .7), .3 if i % 2 else -.3, .15)

Dm, Bb, F, C, Gm, A = [50, 57, 62, 65, 69, 72], [46, 58, 62, 65, 70, 74], [53, 57, 60, 65, 69, 72], [48, 55, 60, 64, 67, 72], [43, 55, 62, 65, 70, 74], [45, 57, 61, 64, 69, 73]
arp = lambda c: [c[1], c[3], c[4], c[2], c[5], c[3], c[4], c[2]]
# 1. 선 사이로: 점점 빨라지는 나무 소리, 5초에 맞춰진다
put(whoosh(4.9), 0, .34, 0, .3); clacks(.2, 4.6, 150, .08, 0, .6); hit(0, .7); pads(Dm[:4], 0, 5.4, g=.035)
t, k = .5, 0
while t < 4.75: put(marimba([62, 65, 69, 72, 74, 69][k % 6]), t, .1 + .03 * t, .4 * (-1) ** k, .3); k += 1; t += max(.125, .5 - t * .085)
hit(5, 1.1); [put(marimba(m), 5, .3, 0, .5) for m in (50, 62, 69, 74)]
# 2. 이름
put(whoosh(1.2, False), 5.9, .3); clacks(6.3, 7.5, 50, .09); hit(7.5, .8); run(arp(Dm), 6, 9, .25, .2); run(arp(Bb), 9, 12, .25, .2); pads(Dm[1:5], 6, 3.4, g=.03); pads(Bb[1:5], 9, 3.4, g=.03); tick(8, 12)
for t, m in ((7.5, 38), (9, 34), (10.5, 34)): put(bass(m, 1.4), t, .3, 0, .05)
put(whoosh(1.1), 11, .24)
# 3. 세우다, 잇다
for i, t in enumerate(np.arange(12.5, 15.4, .5)): put(boom(150, 60, .3), t, .36, 0, .2); put(clack(.5), t, .2, 0, .4)
clacks(12.5, 15.3, 60, .08); clacks(15.6, 17.8, 70, .08); run(arp(F), 12, 14, .25, .19); run(arp(C), 14, 16, .25, .19); run(arp(Gm), 16, 18, .125, .15); run(arp(A), 18, 20, .25, .2); pads(F[1:5], 12, 2.3, g=.03); pads(C[1:5], 14, 2.3, g=.03); pads(Gm[1:5], 16, 2.3, g=.035); pads(A[1:5], 18, 2.4, g=.035)
for t, m in ((12, 41), (14, 36), (16, 43), (18, 45)): put(bass(m, 1.9), t, .3, 0, .05)
hit(18.1, 1.)
# 4. 흔들리다, 무너지다
for i, t in enumerate(np.arange(20.2, 22.4, .07)): put(clack(.2), t, .04 + .13 * ((t - 20.2) / 2.2) ** 2, rng.uniform(-.7, .7), .2)
for s, p in pad([50, 51, 57, 58], 2.5, .05, 1.6, .1, 700): put(s, 20, 1, p, .3)
put(whoosh(2.3), 20.1, .3); hit(22.4, .9); clacks(22.5, 24.7, 260, .2, .3, 1.5); hit(23.2, .9); put(boom(70, 30, 1.6), 23.6, .7, 0, .5)
for s, p in pad([38, 45], 5.4, .05, 1.5, 1.2, 300): put(s, 24.8, 1, p, .6)
scale = [50, 53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77, 79]
for i in range(26): put(marimba(scale[i // 2]), 28 + 1.72 * (i / 26) ** .85, .12 + .006 * i, -.7 + 1.4 * i / 26, .5)
put(whoosh(1.5), 28.6, .34)
# 5. 다시 짓다: 3초마다 화음이 바뀐다
for k, (c, b) in enumerate(((Dm, 38), (Bb, 34), (F, 41), (C, 36), (Gm, 43), (A, 45))):
    t = 30 + k * 3; hit(t, .7); hit(t + 1.45, .55); run(arp(c), t, t + 3, .125, .15 + .008 * k); run([c[5], c[4]], t, t + 3, .75, .16, 1); pads(c[1:5], t, 3.3, g=.03 + .003 * k, a=.2); clacks(t + .15, t + 1.3, 46, .08); put(whoosh(.8, False), t - .25, .2)
    for j, m in ((0, b), (.75, b), (1.5, b + 7), (2.25, b)): put(bass(m, .7), t + j, .34, 0, .04)
kick(30, 48); tick(30, 48, .25, .06)
# 6. 수직과 수평: 넓게
hit(48, 1.); pads([50, 57, 62, 64, 69], 48, 3.8, g=.045); pads([46, 58, 62, 65, 69], 51.5, 3.9, g=.045); run([62, 69, 74, 76], 48, 51.5, .25, .16); run([58, 65, 70, 74], 51.5, 55, .25, .16); put(bass(38, 3.4), 48, .32); put(bass(34, 3.4), 51.5, .32); clacks(48.3, 49.9, 40, .08); hit(53.1, .8)
# 7. 전시장
for t0, c, b in ((55, F, 41), (58, C, 36)):
    run(arp(c), t0, t0 + 3, .25, .19); pads(c[1:5], t0, 3.3, g=.035); [put(bass(b, .8), t0 + j, .32) for j in (0, 1.5)]
kick(55, 61, 1., .32); tick(55, 61, .25, .05); put(whoosh(.9, False), 57.5, .25)
for t in np.arange(58.1, 59.8, .09): put(marimba(84), t, .035, .5, .2)
# 8. 벽
hit(61, .9); put(whoosh(4), 61, .22); clacks(61, 63.7, 120, .1); kick(61, 66.5); tick(61, 66.5, .125, .045)
for t0, c, b in ((61, Bb, 34), (64, C, 36)):
    run(arp(c), t0, t0 + 3, .125, .19); pads(c[1:5] + [c[5] + 12], t0, 3.2, g=.04, bright=1500); [put(bass(b, .7), t0 + j, .36) for j in (0, .75, 1.5, 2.25)]
hit(65, .8)
# 9. 빈 의자
clacks(67.2, 68.9, 40, .07); hit(67, .6); pads([50, 57, 62, 65], 67, 5.2, g=.035); [put(marimba(m), t, .24, 0, .6) for t, m in ((69, 62), (69.5, 65), (70, 69), (70.5, 67), (71, 65), (71.5, 62))]; put(whoosh(1.4), 72.05, .3); clacks(72.1, 73.5, 70, .1); put(bass(34, 1.4), 72, .3)
hit(73.5, 1.2); [put(marimba(m), 73.5 + i * .02, .32, 0, .7) for i, m in enumerate((41, 53, 60, 67, 69, 77))]; pads([53, 57, 60, 67], 73.45, 3.4, g=.05, a=.05, z=2.2)

n = int(R * 2.4); t = np.arange(n) / R; m = len(dry) + n; ir = rng.normal(size=(n, 2)) * np.exp(-t * 2.9)[:, None] * np.minimum(1, t * 60)[:, None]
for c in (0, 1): ir[:, c] = band(ir[:, c], 180, 5200)
rev = np.fft.irfft(np.fft.rfft(wet, m, axis=0) * np.fft.rfft(ir / np.sqrt((ir ** 2).sum(0)), m, axis=0), m, axis=0)[:len(dry)]
x = dry + rev * .75; x = x[:int(76 * R)]; x[-int(.5 * R):] *= np.linspace(1, 0, int(.5 * R))[:, None] ** 2
x = np.tanh(x / np.percentile(np.abs(x), 99.9) * .95); x *= .89 / np.abs(x).max()
with wave.open(sys.argv[1], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32767).astype('<i2').tobytes())
for a in range(0, 76, 4): print(a, round(20 * np.log10(np.sqrt((x[a * R:(a + 4) * R] ** 2).mean()) + 1e-9), 1), end=' | ')
