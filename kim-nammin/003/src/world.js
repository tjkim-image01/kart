/* 점으로 지은 세상: 하늘, 땅, 풀과 꽃과 별, 물고기 153마리 */
import * as T from 'three';
import { WORLDS, EDGE, STOPS, START, END, pathX } from './stops.js';

const vec = (h) => new T.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
const K = WORLDS.length, SPANZ = START - END;
const pathTex = (() => { const n = 512, d = new Float32Array(n * 4); for (let i = 0; i < n; i++) d[i * 4] = pathX(START - (i + .5) / n * SPANZ); const t = new T.DataTexture(d, n, 1, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; })();

export const U = { /* 모든 점이 함께 쓰는 값 */
  time: { value: 0 }, proj: { value: 800 }, focus: { value: 14 }, aper: { value: 90 }, dpr: { value: 1 }, cam: { value: new T.Vector3() }, fog: { value: 64 },
  edge: { value: EDGE }, pTop: { value: WORLDS.map((w) => vec(w.top)) }, pHor: { value: WORLDS.map((w) => vec(w.hor)) }, pA: { value: WORLDS.map((w) => vec(w.a)) }, pB: { value: WORLDS.map((w) => vec(w.b)) }, pS: { value: WORLDS.map((w) => vec(w.s)) }, pAmp: { value: WORLDS.map((w) => w.amp) },
  path: { value: pathTex }, glow: { value: 0 },
  quiet: { value: new T.Vector4(0, 0, .1, .1) }, hush: { value: 0 }  /* 글이 놓인 자리: 점이 비켜 준다 */
};
export const COMMON = /* glsl */`
precision highp float;
uniform float time, proj, focus, aper, dpr, fog, glow, hush; uniform vec4 quiet; uniform vec3 cam; uniform float edge[${K}], pAmp[${K}]; uniform vec3 pTop[${K}], pHor[${K}], pA[${K}], pB[${K}], pS[${K}]; uniform sampler2D path;
float h1(vec2 q){ vec3 p = fract(vec3(q.xyx) * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float ns(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float wt(int i, float z){ return smoothstep(edge[i] + 13., edge[i] - 13., z); }
vec3 pick(vec3 p[${K}], float z){ vec3 c = p[0]; for (int i = 1; i < ${K}; i++) c = mix(c, p[i], wt(i, z)); return c; }
float amp(float z){ float c = pAmp[0]; for (int i = 1; i < ${K}; i++) c = mix(c, pAmp[i], wt(i, z)); return c; }
float sea(float z){ return wt(4, z) * (1. - wt(5, z)); }
float land(vec2 q){ float px = texture2D(path, vec2((${START.toFixed(1)} - q.y) / ${SPANZ.toFixed(1)}, .5)).r, d = abs(q.x - px), a = amp(q.y);
  float r = 1. - abs(ns(q*.045 + 3.) * 2. - 1.); float y = (ns(q*.05) * .7 + r*r*.9 + ns(q*.16)*.16) * a * smoothstep(3., 34., d) + ns(q*.22) * .5 - .25;
  y += sea(q.y) * (sin(q.x*.32 + time*.5) * .3 + sin(q.y*.27 - time*.4) * .3); return y; }`;
export const PUT = /* glsl */`
varying vec4 vc; varying float vs;
void put(vec3 w, float size, float alpha, vec3 col){
  vec4 mv = viewMatrix * vec4(w, 1.); float z = max(-mv.z, .05), px = size * proj / z, coc = abs(1./z - 1./focus) * aper * dpr, s = px + coc;
  s = min(s, 90. * dpr); float a = alpha * mix(1., px*px / (s*s), .93) * min(1., px*px*1.1 + .06);
  a *= smoothstep(.35, 1.8, z) * exp(-pow(z / fog, 2.4)); gl_Position = projectionMatrix * mv; gl_PointSize = max(1., s); vc = vec4(col, min(a, 1.)); vs = clamp(coc / (px + .01), 0., 1.);
  vec2 nd = gl_Position.xy / gl_Position.w; float qd = length(max(abs(nd - quiet.xy) - quiet.zw, 0.)); vc.a *= (1. - hush * .93 * smoothstep(.2, 0., qd)) * mix(.3, 1., smoothstep(-.96, -.8, nd.y)) * mix(.4, 1., smoothstep(.96, .84, nd.y));
  if (a < .004) gl_Position = vec4(2., 2., 2., 1.); }`;
export const FRAG = /* glsl */`precision mediump float; varying vec4 vc; varying float vs;
void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., mix(.35, .72, vs), r) * vc.a; gl_FragColor = vec4(vc.rgb * a, a * ADD); }`;
const points = (attrs, vs, more = {}, add = '0.12') => {
  const g = new T.BufferGeometry(); for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new T.BufferAttribute(a, n));
  const m = new T.ShaderMaterial({ uniforms: { ...U, ...more }, vertexShader: COMMON + PUT + vs, fragmentShader: FRAG.replace('ADD', add), transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  const p = new T.Points(g, m); p.frustumCulled = false; return p;
};
const R = (() => { let s = 20261230; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
const rr = (a, b) => a + (b - a) * R(), TAU = Math.PI * 2;

export function buildWorld(scene, Q) {
  /* 하늘 */
  const sky = new T.Mesh(new T.SphereGeometry(400, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthTest: false, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }',
    fragmentShader: COMMON + `varying vec3 d; void main(){ vec3 v = normalize(d); float z = cam.z + v.z * 13.; vec3 t = pick(pTop, z), h = pick(pHor, z);
      float y = v.y, g = exp(-max(y, 0.) * 5.2) , cl = ns(v.xz / (abs(y) + .35) * 2.2 + time*.012) * ns(v.zx / (abs(y) + .35) * 4.7 - time*.009);
      vec3 c = mix(t, h, g * .8) + h * cl * .42 * smoothstep(-.05, .5, y); if (y < 0.) c = mix(h * .8, t * .5, smoothstep(0., -.35, y));
      c += (h1(gl_FragCoord.xy + fract(time) * 60.) - .5) / 160.; gl_FragColor = vec4(c, 1.); }` })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  /* 하늘의 별 */
  { const n = 5200 * Q | 0, a = new Float32Array(n * 3), r = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const t = R() * TAU, band = R() < .5; let y = band ? (Math.sin(t + .8) * .42 + .42 + (R() + R() - 1) * .22) : R(); y = Math.max(.02, Math.min(.99, y)); const q = Math.sqrt(1 - y * y); a.set([Math.cos(t) * q, y, Math.sin(t) * q], i * 3); r.set([R(), R(), R()], i * 3); }
    const s = points({ position: [a, 3], r: [r, 3] }, `attribute vec3 r; void main(){ vec3 w = cam + position * 60.; vec3 c = mix(pick(pS, cam.z), pick(pHor, cam.z) * 2.2, r.z * .7); float tw = .55 + .45 * sin(time * (.4 + r.x) + r.y * 40.); vec4 mv = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mv; float s = (1. + r.x*r.x*r.x*4.2) * dpr; gl_PointSize = s; vc = vec4(c, (.25 + .6 * r.y) * tw * (1. - sea(cam.z) * .8) * smoothstep(0., .16, position.y)); vs = 0.; }`, {}, '0.0'); s.renderOrder = -9; scene.add(s); }

  /* 땅: 관람객을 따라다니는 점의 바다. 가까운 층은 촘촘하고 먼 층은 성기다. top은 바다의 수면 */
  const ground = (n, L, size, top) => { n = n * Q | 0; const p = new Float32Array(n * 3), r = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set([R() * L, 0, R() * L], i * 3); r.set([R(), R(), R()], i * 3); }
    const g = points({ position: [p, 3], r: [r, 3] }, `attribute vec3 r; uniform float L, sz, top; void main(){ vec2 q = cam.xz + mod(position.xz - cam.xz + L*.5, L) - L*.5; float ed = length(q - cam.xz) / (L*.5); if (ed > 1. || q.y < ${END.toFixed(1)}) { gl_Position = vec4(2.); return; }
      float y, a = 1., big = step(.985, r.x); vec3 A = pick(pA, q.y), B = pick(pB, q.y), c;
      if (top > .5) { a = sea(q.y) * .8; y = 21. + sin(q.x*.21 + time*.6)*.9 + sin(q.y*.17 + time*.45)*1.1 + ns(q*.3 + time*.2)*1.4; float cr = pow(ns(q*.24 + time*.12), 3.) * 3.4; c = mix(A, pick(pS, q.y), clamp(cr, 0., 1.)); a *= .16 + cr; }
      else { y = land(q); float e = 1.1, sl = land(q + vec2(e, 0.)) - y; float m = smoothstep(.35, .72, ns(q*.09 + 7.)); c = mix(A, B, m) * (.62 + clamp(sl, -.4, .9)); c = mix(c, pick(pS, q.y), big); y += big * r.y * 1.6 * (.5 + .5*sin(time*.5 + r.z*30.));
        float d = distance(q, cam.xz), wv = exp(-pow((d - mod(time*5.5, 80.)) / 2.2, 2.)); c += pick(pS, q.y) * wv * .3 * step(.5, r.y); a = mix(.62, 1., r.z) * (1. + big * (.6 + .6*sin(time*(1. + r.y) + r.z*40.))); a *= mix(1., .5, sea(q.y)) + sea(q.y) * pow(ns(q*.4 + time*.25), 3.) * 2.; }
      put(vec3(q.x, y, q.y), sz * (.6 + r.y*.8) * (1. + big*1.4), a * smoothstep(1., .72, ed), c); }`, { L: { value: L }, sz: { value: size }, top: { value: top ? 1 : 0 } }); g.renderOrder = -5; scene.add(g); return g; };
  const layers = [ground(105000, 46, .05), ground(120000, 190, .12), ground(26000, 120, .13, true)];

  /* 풀과 꽃과 별: anchor는 땅에 닿는 자리. y는 그 자리의 땅에서 잰 높이 */
  const sway = `attribute vec3 col; attribute vec2 anchor; attribute vec4 k; /* 크기, 흔들림, 박자, 떠오름 */
    void main(){ vec3 w = position; w.y += land(anchor); float s = k.y * (.35 + max(position.y, 0.) * .12);
    w.x += sin(time*.7 + k.z + position.y*.35) * s; w.z += cos(time*.55 + k.z*1.3 + position.y*.3) * s * .7; w.y += sin(time*.45 + k.z) * k.w;
    vec3 v = w - cam; float l = length(v); w += v / (l + .001) * smoothstep(3., 0., l) * 1.6; put(w, k.x, .86, col * (1. + .25*sin(time*.6 + k.z*3.))); }`;
  const patch = (world, build) => { const P = [], C = [], A = [], G = []; const dot = (x, y, z, c, ax, az, size, sw = 0, ph = 0, fl = 0, lum = 1) => { P.push(x, y, z); C.push(c.x * lum, c.y * lum, c.z * lum); A.push(ax, az); G.push(size, sw, ph, fl); };
    const z0 = world ? EDGE[world] : 46, z1 = world < K - 1 ? EDGE[world + 1] : END + 6; const spot = (near, far, zz = rr(z1, z0)) => { const x = pathX(zz) + (R() < .5 ? -1 : 1) * (near + (far - near) * Math.pow(R(), 1.5)); return [x, zz]; };
    build(dot, spot, z0, z1); const p = points({ position: [new Float32Array(P), 3], col: [new Float32Array(C), 3], anchor: [new Float32Array(A), 2], k: [new Float32Array(G), 4] }, sway); p.geometry.computeBoundingSphere(); p.geometry.boundingSphere.radius += 14; p.frustumCulled = true; p.renderOrder = -4; scene.add(p); };
  const V = vec, mixc = (a, b, t) => a.clone().lerp(b, t), n = (v) => Math.max(1, Math.round(v * Q));
  const ball = (r) => { const u = R() * 2 - 1, t = R() * TAU, q = Math.sqrt(1 - u * u); return [Math.cos(t) * q * r, u * r, Math.sin(t) * q * r]; };

  /* 푸른 밤: 늘어진 보랏빛 풀 */
  patch(0, (dot, spot) => { const a = V('#4b34a0'), b = V('#c9b8f2'); for (let i = 0; i < n(44); i++) { const [x, z] = spot(7, 34), H = rr(3.5, 9), ph = R() * 9; for (let f = 0; f < 13; f++) { const t = R() * TAU, len = rr(.5, 1) * H * .75; for (let j = 0; j < 58; j++) { const u = j / 58, rad = u * len, y = H * (.35 + .65 * u) + H * .25 * Math.sin(u * 2.4) - u * u * H * .95; dot(x + Math.cos(t) * rad + rr(-.06, .06), Math.max(.1, y), z + Math.sin(t) * rad + rr(-.06, .06), mixc(a, b, u * u + rr(0, .2)), x, z, .07, .5, ph + f); } } }
    const g = V('#e8b95e'); for (let i = 0; i < n(1500); i++) { const [x, z] = spot(0, 30); dot(x, rr(.3, 15), z, g, x, z, rr(.03, .1), .4, R() * 9, .6); } });
  /* 진홍의 별: 높이가 다른 흰 점과 분홍 둘레 */
  patch(1, (dot, spot) => { const w = V('#fff6f2'), p = V('#e0246a'); for (let i = 0; i < n(620); i++) { const [x, z] = spot(2.5, 40), y = rr(.6, 20), ph = R() * 9, s = rr(.09, .2); dot(x, y, z, w, x, z, s * 1.3, 0, ph, .35, 1.2); for (let j = 0; j < 16; j++) { const [a, b, c] = ball(s * rr(1.3, 2.4)); dot(x + a, y + b, z + c, p, x, z, .055, 0, ph, .35); } } });
  /* 꿈꾸는 들: 풀잎, 떠오르는 낟알, 푸른 뿌리 */
  patch(2, (dot, spot) => { const a = V('#2f6a2a'), b = V('#c4ec7c'), g = V('#f0c67a'), r = V('#6fd0de'); for (let i = 0; i < n(9000); i++) { const [x, z] = spot(1.2, 26), H = rr(.4, 1.9), dx = rr(-.35, .35), dz = rr(-.35, .35), ph = x * .3 + z * .2; for (let j = 0; j < 6; j++) { const u = j / 5; dot(x + dx * u * u, H * u, z + dz * u * u, mixc(a, b, u), x, z, .045, .55, ph); } }
    for (let i = 0; i < n(560); i++) { const [x, z] = spot(.5, 26), y = rr(.4, 13), ph = R() * 9; for (let j = 0; j < 9; j++) { const [p, q, s] = ball(.13); dot(x + p * 1.5, y + q, z + s, g, x, z, .06, .3, ph, .7); } }
    for (let i = 0; i < n(190); i++) { let [x, z] = spot(1, 26), y = rr(.1, 3), t = R() * TAU; const ax = x, az = z; for (let j = 0; j < 130; j++) { t += rr(-.4, .4); x += Math.cos(t) * .085; z += Math.sin(t) * .085; y += rr(-.05, .055); dot(x, y, z, r, ax, az, .035, .12, i, .1, rr(.5, 1.1)); } } });
  /* 부채의 달: 구슬 고리 */
  patch(3, (dot, spot) => { const cs = ['#38c9c2', '#f3ead2', '#7a4fc0', '#e0a94e', '#d8425a'].map(V); for (let i = 0; i < n(76); i++) { const [x, z] = spot(6, 32), y = rr(1.5, 19), r = rr(.5, 3), tx = rr(-1, 1), tz = rr(-1, 1), c = cs[i % 5], ph = R() * 9, m = Math.round(r * 62); for (let q = 0; q < 3; q++) for (let j = 0; j < m; j++) { const t = j / m * TAU, rad = r * (1 - q * .16); dot(x + Math.cos(t) * rad, y + Math.sin(t) * rad * tx, z + Math.sin(t) * rad * (1 - Math.abs(tx) * .6) + Math.cos(t) * tz * .5, q === 1 ? cs[1] : c, x, z, .06 - q * .01, .1, ph, .5); } } });
  /* 바다: 물풀과 물방울 */
  patch(4, (dot, spot) => { const a = V('#0b5a5c'), b = V('#8ce0c8'), g = V('#d9b45a'), w = V('#dff5f5'); for (let i = 0; i < n(230); i++) { const [x, z] = spot(5, 34), H = rr(3, 13), ph = R() * 9, c = i % 5 ? b : g; for (let j = 0; j < 105; j++) { const u = j / 105, t = u * 11 + ph; dot(x + Math.sin(t) * .3 + rr(-.14, .14) * (1 - u), H * u, z + Math.cos(t) * .3, mixc(a, c, u), x, z, .06, 1.5, ph); } }
    for (let i = 0; i < n(1300); i++) { const [x, z] = spot(0, 30); dot(x, rr(.5, 20), z, w, x, z, rr(.03, .1), .5, R() * 9, 1.4, .8); } });
  /* 꽃밭: 둥근 꽃송이와 물방울 */
  patch(5, (dot, spot, z0, z1) => { const cs = ['#a83a5c', '#e6c3b0', '#fff0e0', '#7f2444', '#f0c06a', '#d58c7c', '#8d6cb4'].map(V), gr = V('#6aa83a'); for (let i = 0; i < n(760); i++) { const [x, z] = spot(2.2, 32), r = rr(.32, 1.15), up = R() < .16 ? rr(3, 12) : rr(.4, 2.1), c = cs[i * 3 % 7], ph = R() * 9, tilt = rr(-.5, .5), m = 60 + r * 130 | 0; for (let j = 0; j < m; j++) { const u = j / m, t = u * 34, q = Math.pow(u, .62) * r, y = (1 - u * u) * r * .62 * (1 + .16 * Math.sin(t * 2.5)); dot(x + Math.cos(t) * q, up + y + Math.cos(t) * q * tilt, z + Math.sin(t) * q, mixc(c, cs[2], (Math.sin(t * 2.5) * .5 + .5) * .5), x, z, .075, .18, ph, up > 2.5 ? .5 : .05); } if (up < 2.5) for (let j = 0; j < 9; j++) dot(x, up * j / 9, z, gr, x, z, .05, .18, ph); }
    const m = V('#b03a5a'); for (let i = 0; i < n(330); i++) { const [x, z] = spot(2, 24, rr(z0 - 34, z0 + 4)), y = rr(2, 17), s = rr(.18, .5), ph = R() * 9; for (let j = 0; j < 26; j++) { const u = R(), t = R() * TAU, q = Math.sin(u * Math.PI) * (1 - u) * s; dot(x + Math.cos(t) * q, y + u * s * 2.2, z + Math.sin(t) * q, mixc(m, cs[1], u), x, z, .06, .1, ph, .5); } } });
  /* 작은 별: 고리를 두른 별, 나무, 유리 덮개 */
  patch(6, (dot, spot, z0, z1) => { const pk = V('#e58c94'), hi = V('#ffd2c0'), te = V('#2fa9a8'), gr = V('#6fb52c'), br = V('#c58a45');
    for (let i = 0; i < 15; i++) { const zz = z0 + (z1 - z0) * (i + .5) / 15, sg = i % 2 ? 1 : -1, r = [2.4, 1.3, 3.6, 1.8, 4.6][i % 5], x = pathX(zz) + sg * (r + rr(8, 19)), y = rr(5, 16), ph = R() * 9, m = n(r * r * 330); for (let j = 0; j < m; j++) { const [a, b, c] = ball(r), band = Math.sin(b / r * 7 + a / r * 2 + ph) * .5 + .5; dot(x + a, y + b, zz + c, mixc(i % 3 ? pk : te, i % 3 ? te : hi, band * band), x, zz, .08, 0, ph, .5, .45 + .6 * R()); }
      if (i % 3 === 0) for (let j = 0; j < n(1500); j++) { const t = R() * TAU, q = r * rr(1.5, 2.1); dot(x + Math.cos(t) * q, y + Math.sin(t) * q * .28, zz + Math.sin(t) * q, hi, x, zz, .055, 0, ph, .5); }
      if (i % 3 === 1) { for (let j = 0; j < n(900); j++) { const [a, b, c] = ball(1); dot(x + a * r * .8, y + r * 1.75 + b * r * .42, zz + c * r * .8, mixc(gr, hi, R() * .3), x, zz, .075, 0, ph, .5); } for (let j = 0; j < n(320); j++) { const t = R() * TAU; dot(x + Math.cos(t) * r * .3, y + r * (.92 + R() * .6), zz + Math.sin(t) * r * .3, br, x, zz, .07, 0, ph, .5); } }
      if (i % 5 === 3) { for (let j = 0; j < n(700); j++) { const t = R() * TAU, u = R(), q = r * .55; dot(x + Math.cos(t) * q * Math.sqrt(1 - Math.pow(u, 4)), y + r * .9 + u * r * 1.2, zz + Math.sin(t) * q * Math.sqrt(1 - Math.pow(u, 4)), V('#e8fbf8'), x, zz, .04, 0, ph, .5); } for (let j = 0; j < n(160); j++) { const [a, b, c] = ball(r * .16); dot(x + a, y + r * 1.6 + b, zz + c, V('#f0265a'), x, zz, .07, 0, ph, .5); } } }
    for (let i = 0; i < n(1600); i++) { const [x, z] = spot(0, 36); dot(x, rr(.5, 20), z, hi, x, z, rr(.03, .11), .3, R() * 9, .6); } });

  /* 마지막 하늘: 일곱 세상의 색이 한데 감아 도는 품 */
  { const N = 34000 * Q | 0, P = new Float32Array(N * 3), C = new Float32Array(N * 3), F = new Float32Array(N * 4), z = STOPS.at(-1), o = z.c.clone().addScaledVector(z.n, -58).add(new T.Vector3(0, 50, 0));
    for (let i = 0; i < N; i++) { const u = Math.pow(R(), .62), arm = i % 7, w = WORLDS[arm]; P.set([u * 34 + 1.6, (R() + R() - 1) * (1.2 + 5 * (1 - u)), R()], i * 3); F.set([arm / 7 * TAU + u * 5.2 + (R() + R() + R() - 1.5) * .34, u, R(), R() < .02 ? .5 : rr(.08, .2)], i * 4); const c = mixc(V(R() < .5 ? w.s : w.a), V('#fff0dc'), Math.pow(1 - u, 2) * .8 + .12); C.set([c.x * 1.25, c.y * 1.25, c.z * 1.25], i * 3); }
    const p = points({ position: [P, 3], f: [F, 4], col: [C, 3] }, `attribute vec4 f; attribute vec3 col; uniform vec3 ctr, nn; void main(){ float t = f.x + time * .05 * (1.6 - f.y); vec3 rt = vec3(nn.z, 0., -nn.x), up = normalize(vec3(0., .82, 0.) + nn * .57), fw = cross(rt, up);
      vec3 w = ctr + (rt * cos(t) + up * sin(t)) * position.x + fw * position.y; put(w, f.w, .85 * (.7 + .3 * sin(time * (.5 + f.z) + f.z * 40.)), col); }`, { ctr: { value: o }, nn: { value: z.n } });
    p.geometry.boundingSphere = new T.Sphere(o, 40); p.frustumCulled = true; p.renderOrder = -6; scene.add(p); }

  /* 물고기 153마리: 바다의 세 그림을 둘러싸고 돈다 */
  { const M = Math.max(60, 150 * Q | 0), N = 153 * M, L = new Float32Array(N * 3), F = new Float32Array(N * 4), E = new Float32Array(N * 3), O = new Float32Array(N * 3); let i = 0;
    const seaStops = STOPS.filter((s) => s.world === 4); for (let f = 0; f < 153; f++) { const s = seaStops[f % 3], v = [rr(7.5, 21), rr(1.4, 15), rr(.05, .13) * (R() < .82 ? 1 : -1), R() * TAU], size = rr(.8, 2.3), warm = f % 3 === 0 && R() < .5; for (let j = 0; j < M; j++, i++) { const u = R(), eye = j < 5; let bx, by, bz; if (eye) { bx = .72 + rr(-.03, .03); by = .07 + rr(-.03, .03); bz = j % 2 ? .1 : -.1; } else if (u < .8) { bx = rr(-.7, 1); const q = Math.sqrt(Math.max(0, 1 - Math.pow((bx - .15) / .87, 2))) * .27, t = R() * TAU; by = Math.cos(t) * q; bz = Math.sin(t) * q * .5; } else { const t = R(); bx = -.68 - t * .42; by = (R() < .5 ? 1 : -1) * t * .36 * R(); bz = 0; } L.set([bx * size, by * size, bz * size], i * 3); F.set(v, i * 4); O.set([s.c.x, s.c.y - 5, s.c.z], i * 3); const c = eye ? V(j % 2 ? '#e02038' : '#5060ff') : warm ? mixc(V('#ff8a4a'), V('#fff3ea'), R()) : mixc(V('#7fc8e6'), V('#ffffff'), R()); E.set([c.x, c.y, c.z], i * 3); } }
    const p = points({ position: [L, 3], f: [F, 4], col: [E, 3], o: [O, 3] }, `attribute vec4 f; attribute vec3 col, o; void main(){ float t = f.w + time * f.z, s = sign(f.z), rad = f.x + sin(t*2. + f.w)*1.6; vec3 fw = vec3(-sin(t), 0., cos(t)) * s, sd = vec3(cos(t), 0., sin(t)); vec3 l = position; l.z += sin(time*3.4 + f.w*7. - l.x*1.9) * .16 * (1. - smoothstep(-1.4, 1.6, l.x));
      vec3 w = o + sd*rad*vec3(1., 1., 1.25) + vec3(0., f.y + sin(time*.3 + f.w*3.)*.9, 0.) + fw*l.x + vec3(0., l.y, 0.) + sd*l.z; vec3 v = w - cam; float d = length(v); w += v/(d+.001)*smoothstep(4.5, 0., d)*3.; put(w, .062, .9, col); }`);
    p.geometry.boundingSphere = new T.Sphere(new T.Vector3((seaStops[0].c.x + seaStops[2].c.x) / 2, 8, (seaStops[0].c.z + seaStops[2].c.z) / 2), 75); p.frustumCulled = true; p.renderOrder = -3; scene.add(p); }
  return { thin(f) { layers.forEach((l) => l.geometry.setDrawRange(0, l.geometry.attributes.position.count * f | 0)); } };
}
