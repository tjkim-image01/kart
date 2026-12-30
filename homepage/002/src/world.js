// 나선 전시장. 길 하나가 둥근 벽을 따라 올라간다. 위치는 모두 각도 a(라디안)와 반지름 r로 잰다.
import * as T from 'three';
import D from './data.js';

export const R = 14, I = 9.2, RISE = 5.6, ROOM = 5.2, EYE = 1.62;
const TAU = Math.PI * 2;
export const height = (a) => (a / TAU) * RISE;
export const at = (a, r, y = 0) => new T.Vector3(Math.cos(a) * r, height(a) + y, Math.sin(a) * r);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// 1. 걸 자리를 먼저 잰다. 해마다 표지판 하나, 이어서 그림
const byId = Object.fromEntries(D.works.map((w) => [w.id, w]));
export const spots = [], years = [];
export let LEN, END, TOP;
// 장면을 만들기 전에 표지판만 있는 해도 포함할 수 있다.
export function arrange(rooms) {
  spots.length = years.length = 0;
  let s = 5.4;
  rooms.forEach((room, k) => {
    const from = s, sign = { room, k, s: s + 1.7 }; s += 4.7;
    for (const id of D.hang[room.y] || []) { const w = byId[id], H = Math.min(1.8, 2.6 / w.r), W = H * w.r; spots.push({ w, W, H, s: s + W / 2, year: k, i: spots.length }); s += W + 1.55; }
    s += .9; years.push({ ...sign, from, to: s });
  });
  LEN = s + 1.2; END = LEN / R; TOP = height(END) + 6.4;
  spots.forEach((p) => { p.a = p.s / R; p.tint = new T.Color(p.w.c); }); years.forEach((y) => { y.a = y.s / R; });
}
arrange(D.rooms);

// 2. 색. 아래는 밤, 위는 낮
const ramp = ['#17362f', '#28594c', '#6d9f8d', '#c6dbcf', '#f4f7f3'].map((h) => new T.Color(h));
const tone = (t, out = new T.Color()) => { const q = Math.min(3.999, clamp(t, 0, 1) * 4), g = Math.floor(q); return out.copy(ramp[g]).lerp(ramp[g + 1], q - g); };
const amb = (t) => mix(.2, .97, t ** 1.15);
const floorTone = (t) => new T.Color('#2a2926').lerp(new T.Color('#c9cbc3'), t ** 1.1);

// 벽에 번지는 조명. 그림 둘레가 밝고 위로 조금 더 길다
const near = (x) => { const out = []; for (const p of spots) if (Math.abs(p.s - x) < 4) out.push(p); return out; };
const pool = (list, x, y) => { let v = 0; for (const p of list) { const dx = (x - p.s) / (p.W / 2 + .85), up = y - EYE, dy = up / (p.H / 2 + (up > 0 ? .95 : 1.5)); v = Math.max(v, (1 - smooth(.62, 1.04, Math.hypot(dx, dy))) * mix(.5, 1, smooth(-1.4, 1.5, up))); } return v; };

export const lit = { value: 0 };
const paint = () => new T.ShaderMaterial({
  uniforms: { uLit: lit }, vertexColors: false,
  vertexShader: 'attribute vec3 base;attribute vec3 glow;attribute float along;varying vec3 vB;varying vec3 vG;varying float vS;void main(){vB=base;vG=glow;vS=along;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform float uLit;varying vec3 vB;varying vec3 vG;varying float vS;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){gl_FragColor=vec4(vB+vG*(1.-smoothstep(uLit-2.5,uLit+1.,vS)),1.);\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/160.;}',
});

class Shell { // 여러 면을 한 덩어리로 모은다
  constructor() { this.p = []; this.b = []; this.g = []; this.s = []; this.i = []; }
  grid(nu, nv, fn, flip) { const o = this.p.length / 3;
    for (let u = 0; u <= nu; u++) for (let v = 0; v <= nv; v++) { const { p, c, g, s = 0 } = fn(u / nu, v / nv); this.p.push(p.x, p.y, p.z); this.b.push(c.r, c.g, c.b); g ? this.g.push(g.r, g.g, g.b) : this.g.push(0, 0, 0); this.s.push(s); }
    for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) { const a = o + u * (nv + 1) + v, b = a + nv + 1; flip ? this.i.push(a, b, a + 1, b, b + 1, a + 1) : this.i.push(a, a + 1, b, b, a + 1, b + 1); } }
  mesh(m) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('base', new T.Float32BufferAttribute(this.b, 3)); g.setAttribute('glow', new T.Float32BufferAttribute(this.g, 3)); g.setAttribute('along', new T.Float32BufferAttribute(this.s, 1)); g.setIndex(this.i); g.computeBoundingSphere(); const o = new T.Mesh(g, m); o.matrixAutoUpdate = false; return o; }
}

export function build(scene) {
  const M = paint(), cuts = [0, ...years.slice(1).map((y) => y.from / R), END];
  for (let k = 0; k < years.length; k++) {
    const a0 = cuts[k], a1 = cuts[k + 1], n = Math.ceil(((a1 - a0) * R) / .22), sh = new Shell(), ang = (u) => a0 + (a1 - a0) * u;
    let lastU = -1, list = [];
    const around = (u) => { if (u !== lastU) { lastU = u; list = near(ang(u) * R); } return list; };
    // 벽
    sh.grid(n, 24, (u, v) => { const a = ang(u), t = a / END, y = v * ROOM, c = tone(t), e = pool(around(u), a * R, y), f = amb(t) * (.86 + .14 * v), g = c.clone().multiplyScalar(e * mix(1.15, .2, t)); return { p: at(a, R, y), c: c.multiplyScalar(f), g, s: a * R }; }, true);
    // 바닥. 벽 가까이에는 그림 색이 옅게 비친다
    sh.grid(n, 10, (u, v) => { const a = ang(u), t = a / END, r = mix(I, R, v), c = floorTone(t).multiplyScalar(amb(t) * mix(.8, 1, v)), g = new T.Color(0, 0, 0); for (const p of around(u)) { const k2 = (1 - smooth(0, p.W / 2 + 1, Math.abs(a * R - p.s))) * smooth(R - 3.4, R - .2, r); if (k2 > 0) g.add(p.tint.clone().multiplyScalar(k2 * mix(.42, .07, t))); } return { p: at(a, r), c, g, s: a * R }; }, true);
    // 천장
    sh.grid(Math.ceil(n / 4), 3, (u, v) => { const a = ang(u), t = a / END; return { p: at(a, mix(I, R, v), ROOM), c: tone(t).multiplyScalar(amb(t) * mix(.78, .5, v)) }; });
    // 난간. 안쪽 면은 천창 빛을 받는다
    const m = Math.ceil(n / 3), rail = (a, k2) => tone(a / END).multiplyScalar(amb(a / END) * k2);
    sh.grid(m, 1, (u, v) => ({ p: at(ang(u), I + .16, v * 1.05), c: rail(ang(u), mix(.62, .9, v)) }));
    sh.grid(m, 1, (u, v) => ({ p: at(ang(u), I + .16 * v, 1.05), c: rail(ang(u), 1.18) }), true);
    sh.grid(m, 4, (u, v) => { const a = ang(u), y = a < TAU ? mix(-height(a), 1.05, v) : mix(-(RISE - ROOM), 1.05, v); return { p: at(a, I, y), c: tone(a / END + .1).multiplyScalar(mix(.2, 1, smooth(0, TOP, height(a) + y)) * mix(.8, 1.08, v)) }; }, true);
    scene.add(sh.mesh(M));
  }
  // 처음과 끝의 벽, 천창 둘레, 1층 바닥
  const ex = new Shell(), day = new T.Color('#f4f7f3');
  ex.grid(1, 1, (u, v) => ({ p: at(0, mix(I, R, u), v * ROOM), c: tone(0).multiplyScalar(mix(.2, .3, v)) }), true);
  ex.grid(1, 1, (u, v) => ({ p: at(END, mix(I, R, u), v * ROOM), c: day.clone().multiplyScalar(mix(.9, .97, v)) }));
  ex.grid(140, 1, (u, v) => { const a = END - TAU + TAU * u, p = at(a, I, ROOM); p.y = mix(p.y, TOP, v); return { p, c: day.clone().multiplyScalar(mix(.82, .98, v)) }; }, true);
  ex.grid(96, 12, (u, v) => { const r = I * v, a = TAU * u; return { p: new T.Vector3(Math.cos(a) * r, .001, Math.sin(a) * r), c: new T.Color('#1d3a32').multiplyScalar(mix(1.5, .3, smooth(0, .8, v))) }; }, true);
  scene.add(ex.mesh(M));
  // 천창
  const sky = new Shell(); sky.grid(96, 6, (u, v) => { const r = I * v, a = TAU * u; return { p: new T.Vector3(Math.cos(a) * r, TOP, Math.sin(a) * r), c: new T.Color('#fdfff8').multiplyScalar(mix(1, .9, v)) }; }); scene.add(sky.mesh(M));
  const rib = new T.InstancedMesh(new T.BoxGeometry(I, .34, .07), new T.MeshBasicMaterial({ color: '#b9cbc0' }), 24), o = new T.Object3D();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; o.position.set((Math.cos(a) * I) / 2, TOP - .17, (Math.sin(a) * I) / 2); o.rotation.y = -a; o.updateMatrix(); rib.setMatrixAt(i, o.matrix); } scene.add(rib);
}

const wrap = (g, text, max) => { const out = ['']; for (const w of text.split(' ')) { const t = out.at(-1) ? `${out.at(-1)} ${w}` : w; g.measureText(t).width > max && out.at(-1) ? out.push(w) : (out[out.length - 1] = t); } return out; };
const face = '"Wanted Sans Variable","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const board = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, aniso) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; };
const place = (m, a, r, y) => { m.position.copy(at(a, r, y)); m.rotation.y = -a - Math.PI / 2; m.updateMatrix(); m.matrixAutoUpdate = false; };
export const inkAt = (t) => (t > .5 ? '#10201c' : '#eef4ea');

export function hang(scene, aniso) {
  const box = new T.BoxGeometry(1, 1, 1), sides = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: '#111815' }), spots.length), o = new T.Object3D(), plane = new T.PlaneGeometry(1, 1);
  // 이름표 100장은 그림판 하나에 모아 한 번에 그린다
  const CW = 340, CH = 150, COL = 6, ROW = Math.ceil(spots.length / COL), [c, g] = board(COL * CW, ROW * CH), pos = [], uv = [], idx = [];
  spots.forEach((p, i) => {
    const sag = Math.sqrt(R * R - (p.W * p.W) / 4) - .05, m = new T.Mesh(plane, new T.MeshBasicMaterial({ color: p.w.c }));
    place(m, p.a, sag - .035, EYE); m.scale.set(p.W, p.H, 1); m.updateMatrix(); m.userData.spot = p; p.mesh = m; p.k = 0; scene.add(m);
    o.position.copy(at(p.a, sag, EYE)); o.rotation.set(0, -p.a - Math.PI / 2, 0); o.scale.set(p.W, p.H, .066); o.updateMatrix(); sides.setMatrixAt(i, o.matrix);
    const X = (i % COL) * CW, Y = Math.floor(i / COL) * CH, t = p.a / END; g.fillStyle = inkAt(t); g.textBaseline = 'top';
    g.font = `650 27px ${face}`; g.fillText(p.w.who, X + 6, Y + 8); g.font = `450 22px ${face}`;
    const title = p.w.v ? '2022년 온라인전' : p.w.t; wrap(g, title, CW - 14).slice(0, 2).forEach((l, j) => g.fillText(l, X + 6, Y + 46 + j * 28));
    const la = (p.s + p.W / 2 + .48) / R, w = .68, h = w * (CH / CW), q = at(la, R - .03, .98), tx = -Math.sin(la), tz = Math.cos(la), n = pos.length / 3;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push(q.x + (tx * sx * w) / 2, q.y + (sy * h) / 2, q.z + (tz * sx * w) / 2);
    const u0 = X / c.width, u1 = (X + CW) / c.width, v1 = 1 - Y / c.height, v0 = 1 - (Y + CH) / c.height; uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  });
  sides.name = 'sides'; scene.add(sides);
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); lg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); lg.setIndex(idx);
  scene.add(new T.Mesh(lg, new T.MeshBasicMaterial({ map: tex(c, aniso), transparent: true, depthWrite: false })));
  // 해 표지판
  years.forEach((y) => { const [b, k] = board(1024, 800), t = y.a / END; k.fillStyle = inkAt(t); k.textBaseline = 'alphabetic'; k.font = `640 400px ${face}`; k.letterSpacing = '-20px'; k.fillText(y.room.y, -14, 330); k.letterSpacing = '-2px'; k.font = `600 68px ${face}`; const l = wrap(k, y.room.title, 1000); l.forEach((x, j) => k.fillText(x, 4, 440 + j * 82)); k.letterSpacing = '0px'; k.font = `450 38px ${face}`; wrap(k, `${y.room.date}  ${y.room.place}`, 990).slice(0, 3).forEach((x, j) => k.fillText(x, 6, 440 + l.length * 82 + j * 52));
    const m = new T.Mesh(plane, new T.MeshBasicMaterial({ map: tex(b, aniso), transparent: true, depthWrite: false })); m.scale.set(3.2, 2.5, 1); place(m, y.a, R - .13, 1.95); m.scale.set(3.2, 2.5, 1); m.updateMatrix(); m.userData.year = y.k; y.mesh = m; scene.add(m); });
  // 1층 바닥 글자
  const [f, h] = board(1024, 1024); h.fillStyle = '#dfe9df'; h.textAlign = 'center'; h.font = `680 250px ${face}`; h.letterSpacing = '-8px'; h.fillText('KCAF', 512, 560); h.letterSpacing = '0px'; h.font = `480 46px ${face}`; h.fillText('대한민국 크리스천 아트피스트', 512, 650);
  const fl = new T.Mesh(new T.PlaneGeometry(11, 11), new T.MeshBasicMaterial({ map: tex(f, aniso), transparent: true, opacity: .8, depthWrite: false })); fl.rotation.x = -Math.PI / 2; fl.position.y = .02; scene.add(fl);
  // 마지막 벽의 글
  const [e, z] = board(1024, 512); z.fillStyle = '#10201c'; z.font = `640 88px ${face}`; z.letterSpacing = '-3px'; ['진정한 예술은', '하나님께로부터 나온다'].forEach((x, i) => z.fillText(x, 10, 180 + i * 116));
  const em = new T.Mesh(plane, new T.MeshBasicMaterial({ map: tex(e, aniso), transparent: true, depthWrite: false })); em.position.copy(at(END - .003, (R + I) / 2, 2)); em.scale.set(4, 2, 1); em.rotation.y = -END + Math.PI; em.updateMatrix(); scene.add(em);
}

// 가운데 떠 있는 이름 388개
export function names(scene) {
  const list = Object.entries(D.who), N = list.length, CW = 256, CH = 64, COL = 8, ROW = Math.ceil(N / COL), [c, g] = board(COL * CW, ROW * CH);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 46px ${face}`;
  const geo = new T.InstancedBufferGeometry(); geo.index = new T.PlaneGeometry(1, .25).index; geo.setAttribute('position', new T.PlaneGeometry(1, .25).attributes.position); geo.setAttribute('uv', new T.PlaneGeometry(1, .25).attributes.uv); geo.instanceCount = N;
  const pos = new Float32Array(N * 3), off = new Float32Array(N * 2), glow = new Float32Array(N), size = new Float32Array(N);
  const P = list.map(([n, ys], i) => { const X = i % COL, Y = Math.floor(i / COL); g.fillText(n, X * CW + CW / 2, Y * CH + CH / 2); off.set([X / COL, 1 - (Y + 1) / ROW], i * 2); const c2 = Object.keys(ys).length; size[i] = .84 + c2 * .1;
    const h = ((i * 137) % N) / N; return { ys, a: i * 2.39996, r: 1.4 + 5.2 * Math.sqrt(((i * 61) % N) / N), home: 3 + h * (TOP - 5), h, y: 3 + h * (TOP - 5), v: .5 + ((i * 29) % 17) / 17 }; });
  const ap = new T.InstancedBufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage), ag = new T.InstancedBufferAttribute(glow, 1).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('pos', ap); geo.setAttribute('glow', ag); geo.setAttribute('off', new T.InstancedBufferAttribute(off, 2)); geo.setAttribute('size', new T.InstancedBufferAttribute(size, 1));
  const tx = tex(c, 4), m = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: tx }, cell: { value: new T.Vector2(1 / COL, 1 / ROW) }, top: { value: TOP }, fade: { value: 1 } },
    vertexShader: 'attribute vec3 pos;attribute vec2 off;attribute float glow;attribute float size;uniform vec2 cell;varying vec2 vU;varying float vG;varying float vY;varying float vD;void main(){vU=off+uv*cell;vG=glow;vY=pos.y;vec4 c=viewMatrix*vec4(pos,1.);vD=-c.z;c.xy+=position.xy*size*(1.+glow*.2);gl_Position=projectionMatrix*c;}',
    fragmentShader: 'uniform sampler2D map;uniform float top;uniform float fade;varying vec2 vU;varying float vG;varying float vY;varying float vD;void main(){float a=texture2D(map,vU).a;float d=smoothstep(.49,.52,vY/top);vec3 on=mix(vec3(.84,.80,.15),vec3(.006,.03,.022),d),no=mix(vec3(.5,.66,.58),vec3(.05,.13,.1),d);gl_FragColor=vec4(mix(no,on,vG),a*mix(.2,1.,vG)*smoothstep(1.6,4.6,vD)*mix(1.,.5,smoothstep(7.,20.,vD))*fade);\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
  // 그해 이름은 지금 눈높이로 모인다
  return { mesh: m, step(dt, time, year, eyeY, still) { const k = 1 - Math.exp(-dt * 1.6); for (let i = 0; i < N; i++) { const p = P[i], on = year && year in p.ys ? 1 : 0, goal = on ? clamp(eyeY + (p.h - .5) * 7.4, 1.4, TOP - .8) : p.home; p.y += (goal - p.y) * k * p.v; glow[i] += (on - glow[i]) * k * 1.4; const a = p.a + (still ? 0 : time * .018 * (1.4 - p.r / 9)); pos[i * 3] = Math.cos(a) * p.r; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = Math.sin(a) * p.r; } ap.needsUpdate = ag.needsUpdate = true; } };
}
