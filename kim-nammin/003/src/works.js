/* 그림: 땅에 깔린 점이 일어나 그림이 되고, 다가서면 원작 사진이 되고, 더 나아가면 깊이가 열려 지나갈 수 있다 */
import * as T from 'three';
import { U, COMMON, PUT, FRAG } from './world.js';
import { STOPS } from './stops.js';

const VS = COMMON + PUT + /* glsl */`
attribute vec2 uv2; attribute vec4 r; uniform sampler2D map, dep; uniform vec2 wh; uniform float form, open, show, cell; uniform vec3 at, nor;
void main(){
  vec4 D = texture2D(dep, uv2); if (D.g < .5 || show < .003) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec3 right = vec3(nor.z, 0., -nor.x); vec2 l = vec2((uv2.x - .5) * wh.x, (.5 - uv2.y) * wh.y);
  float d = r.x*.3 + ns(uv2*4.)*.35 + (1. - uv2.y)*.25, f = clamp(form*1.9 - d, 0., 1.); f = f*f*(3. - 2.*f);
  vec3 home = at + right*l.x + vec3(0., l.y, 0.);
  float an = 6.2832*2.*ns(uv2*2.4 + r.yz*.2 + time*.03), fl = sin(3.14159*f);
  vec3 lie = at + right*(r.y - .5)*wh.x*3.4 + nor*(r.z - .5)*17.; lie.y = land(lie.xz) + .05 + r.w*r.w*1.5;
  vec3 w = mix(lie, home, f) + (right*cos(an) + vec3(0., 1., 0.)*sin(an) + nor*sin(an*1.7)) * fl * (1. + 3.*r.w);
  float o = open, z = (D.r - .4) * 11. * o; w += nor*z; w += (right*l.x + vec3(0., l.y, 0.)) * o * (.12 + .5*D.r);
  w += (right*cos(an) + vec3(0., 1., 0.)*sin(an)) * o * (.12 + .7*r.w*r.w);
  vec3 v = w - cam; float q = length(v); w += v/(q + .001) * smoothstep(3.4, 0., q) * 2.6 * o;
  vec3 c = texture2D(map, uv2).rgb; float mv = max(1. - f, min(1., o*1.6)); c = mix(c, c*1.25 + .03, mv);
  put(w, mix(cell*1.75, cell*(.75 + r.w*1.1), clamp(mv*1.5, 0., 1.)), show * mix(.95, .6 + .4*r.y, mv) * mix(.35, 1., f), c); }`;

export function buildWorks(scene, N) {
  const uv = new Float32Array(N * N * 2), r = new Float32Array(N * N * 4); for (let i = 0; i < N * N; i++) { uv[i * 2] = (i % N + .5) / N; uv[i * 2 + 1] = (Math.floor(i / N) + .5) / N; for (let k = 0; k < 4; k++) r[i * 4 + k] = Math.random(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * N * 3), 3)); g.setAttribute('uv2', new T.BufferAttribute(uv, 2)); g.setAttribute('r', new T.BufferAttribute(r, 4));
  const TL = new T.TextureLoader(), tex = (src, mip) => { const t = TL.load(src); t.flipY = false; t.generateMipmaps = !!mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = 4; return t; };
  const blend = { transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
  const list = STOPS.map((s, i) => {
    const u = { map: { value: null }, full: { value: null }, dep: { value: null }, wh: { value: new T.Vector2(s.W, s.H) }, form: { value: 0 }, open: { value: 0 }, show: { value: 0 }, photo: { value: 0 }, cell: { value: s.W / N }, at: { value: s.c }, nor: { value: s.n } };
    const p = new T.Points(g, new T.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: VS, fragmentShader: FRAG.replace('ADD', '1.0'), ...blend })); p.frustumCulled = false; p.visible = false; p.renderOrder = 10 - i * .1;
    const m = new T.Mesh(new T.PlaneGeometry(s.W, s.H), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = vec2(uv.x, 1. - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'precision highp float; varying vec2 v; uniform sampler2D full, dep; uniform float photo; void main(){ float a = photo * smoothstep(.25, .75, texture2D(dep, v).g); vec2 e = min(v, 1. - v) / fwidth(v); a *= clamp(min(e.x, e.y), 0., 1.); gl_FragColor = vec4(texture2D(full, v).rgb * a, a); }', ...blend }));
    m.position.copy(s.c); m.rotation.y = Math.atan2(s.n.x, s.n.z); m.visible = false; m.renderOrder = 10.05 - i * .1; m.userData.i = i; scene.add(p, m);
    return { s, u, p, m, on: 0, load() { if (this.on) return this.on; this.on = 1; u.map.value = tex(`img/${s.id}-s.webp`); u.dep.value = tex(`img/${s.id}-d.png`); u.full.value = tex(`img/${s.id}.webp`, true); return 1; } };
  });
  const v = new T.Vector3(), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  return { list,
    /* 관람객의 자리만 보고 그림의 상태를 정한다. dist는 그 그림을 보기 좋은 거리 */
    update(cam, dist) { list.forEach((o) => { v.subVectors(cam, o.s.c); const d = v.length(), k = v.dot(o.s.n) / dist[o.s.id], side = Math.sqrt(Math.max(0, d * d - Math.pow(v.dot(o.s.n), 2))) / dist[o.s.id]; if (d < 115) o.load();
      const f = k > 0 ? 1 - ss(1.3, 3.1, d / dist[o.s.id]) : 1, op = o.s.side ? Math.max(1 - ss(-.1, .45, k), 0) * .8 : 1 - ss(.22, .93, k), here = d < 86 && k > -1.3;
      o.u.form.value = f; o.u.open.value = op; const ph = f >= 1 && op <= 0 ? 1 : f > .97 && op < .05 ? Math.min(ss(.97, 1, f), 1 - ss(0, .05, op)) : 0; o.u.photo.value = ph; o.u.show.value = here ? (1 - ss(-.2, -1.2, k) * 0) * (k < 0 ? 1 - ss(0, 1.2, -k) : 1) * (ph === 1 ? 0 : 1) : 0;
      o.p.visible = here && ph < 1; o.m.visible = ph > 0; o.face = k > .3 && side < 1.5 ? k : 9; }); } };
}
