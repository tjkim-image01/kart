// 긴 잔칫상이 놓인 전시장. d는 입구에서 안쪽으로 걸어간 거리(m)이고 z = -d 이다.
import * as T from 'three';
import D from './data.js';

export const HW = 6.6, WALL = 7.7, VAULT = 3.7, D0 = -7, D1 = 60, T0 = 6, BAY = 3, N = 15, T1 = T0 + BAY * N, EYE = 1.62, TY = .78, TW = .98, FLAME = 1.74;
export const bay = (k) => T0 + BAY * (k + .5);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const col = (h) => new T.Color(h), P = (x, y, d) => new T.Vector3(x, y, -d);

/* 빛. 초 열다섯 개, 걸은 만큼 켜지는 벽 조명, 2027년 불을 켜면 끝에서부터 번지는 낮 */
export const U = { uF: { value: new Array(N).fill(0) }, uDay: { value: 0 }, uReach: { value: 0 }, uTime: { value: 0 } };
export const dayAt = (d) => smooth(0, 1, U.uDay.value * 2.3 - ((D1 - d) / (D1 - D0)) * 1.3);
const LIGHT = `
uniform float uF[${N}];uniform float uDay,uReach,uTime;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float dayAt(float d){return smoothstep(0.,1.,uDay*2.3-(${D1.toFixed(1)}-d)/${(D1 - D0).toFixed(1)}*1.3);}
vec3 light(vec3 p,vec3 n,float wash){
  vec3 l=vec3(.05,.075,.068)*(1.+.25*n.y);
  for(int i=0;i<${N};i++){float f=uF[i];if(f<.004)continue;vec3 c=vec3(0.,${FLAME.toFixed(2)},-(${(T0 + BAY / 2).toFixed(1)}+${BAY.toFixed(1)}*float(i)))-p;float r=dot(c,c);if(r>420.)continue;
    f*=.95+.05*sin(uTime*(5.+float(i)*.37)+float(i)*2.1);l+=vec3(1.,.76,.44)*f*(.3+.7*max(dot(n,c)/sqrt(r),0.))*1.45/(1.+r*.32);}
  float on=1.-smoothstep(uReach-3.,uReach+1.5,-p.z);l+=vec3(1.,.95,.84)*on*wash;return l/(1.+l*.22);}
vec3 finish(vec3 night,vec3 day,vec3 p,float dist){float k=dayAt(-p.z);night=mix(vec3(.0036,.0092,.0072),night,exp(-dist*.0135));day=mix(vec3(.9,.93,.89),day,exp(-dist*.0022));return mix(night,day,k)+(hash(gl_FragCoord.xy)-.5)/280.;}`;
const VERT = (tex) => `${tex ? 'varying vec2 vU;' : 'attribute vec3 base;attribute vec3 sun;attribute float wash;varying vec3 vB;varying vec3 vS;varying float vW;'}
varying vec3 vP;varying vec3 vN;varying vec3 vC;
void main(){vec4 w=modelMatrix*vec4(position,1.);float s=modelMatrix[1][1]<0.?-1.:1.;${tex === 'flat' ? 's=1.;' : ''}vP=vec3(w.x,w.y*s,w.z);vN=mat3(modelMatrix)*normal;vN.y*=s;vC=vec3(cameraPosition.x,cameraPosition.y*s,cameraPosition.z);${tex ? 'vU=uv;' : 'vB=base;vS=sun;vW=wash;'}gl_Position=projectionMatrix*viewMatrix*w;}`;
const FACE = 'vec3 v=vC-vP;float dist=length(v);vec3 n=normalize(vN);if(dot(n,v)<0.)n=-n;';
const shellMat = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: VERT(false), fragmentShader: `${LIGHT}varying vec3 vB;varying vec3 vS;varying float vW;varying vec3 vP;varying vec3 vN;varying vec3 vC;
void main(){${FACE}float sc=.72+.28*cos(vP.z*2.0944);vec3 l=light(vP,n,vW*sc*smoothstep(-1.,7.6,vP.y)*.85);float ao=.86+.14*n.y-.16*(1.-smoothstep(0.,2.6,vP.y))-.1*smoothstep(3.,6.6,abs(vP.x))*(1.-smoothstep(5.,9.,vP.y));gl_FragColor=vec4(finish(vB*l,vS*ao*vec3(1.,.995,.97),vP,dist),1.);\n#include <colorspace_fragment>\n}` });
// 그림과 글자. lamp는 그림 위의 불, tint는 글자색
const picMat = (o = {}) => new T.ShaderMaterial({ transparent: !!o.ink, depthWrite: !o.ink, side: T.FrontSide,
  uniforms: { ...U, map: { value: o.map || null }, has: { value: o.map ? 1 : 0 }, tint: { value: col(o.tint || '#fff') }, tintDay: { value: col(o.day || o.tint || '#fff') }, lamp: { value: 0 }, glow: { value: o.glow || 0 } },
  vertexShader: VERT('pic'), fragmentShader: `${LIGHT}uniform sampler2D map;uniform float has,lamp,glow;uniform vec3 tint,tintDay;varying vec2 vU;varying vec3 vP;varying vec3 vN;varying vec3 vC;
void main(){${FACE}vec4 t=has>.5?texture2D(map,vU):vec4(1.);vec3 l=light(vP,n,0.)+lamp*vec3(1.,.97,.91)+glow;${o.ink ? 'if(t.a<.01)discard;gl_FragColor=vec4(finish(tint*l,tintDay,vP,dist),t.a);' : 'gl_FragColor=vec4(finish(t.rgb*tint*min(l,vec3(1.08)),t.rgb*tint,vP,dist*.55),1.);'}\n#include <colorspace_fragment>\n}` });
// 거울처럼 비치는 바닥
const floorMat = new T.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: VERT('flat'), fragmentShader: `${LIGHT}varying vec2 vU;varying vec3 vP;varying vec3 vN;varying vec3 vC;
void main(){vec3 v=vC-vP;float dist=length(v);float g=1.-abs(v.y)/dist;vec2 q=abs(fract(vec2(vP.x,vP.z)/1.5)-.5);float seam=smoothstep(.496,.499,max(q.x,q.y));vec3 l=light(vP,vec3(0.,1.,0.),0.);
gl_FragColor=vec4(finish(vec3(.06,.074,.064)*l*(1.-seam*.5),vec3(.66,.69,.64)*(1.-seam*.12),vP,dist),mix(.9,.5,pow(g,3.)));\n#include <colorspace_fragment>\n}` });

class Shell {
  constructor() { this.p = []; this.b = []; this.s = []; this.w = []; this.i = []; }
  grid(nu, nv, fn, base, sun, wash = 0) { const o = this.p.length / 3, b = col(base), s = col(sun);
    for (let u = 0; u <= nu; u++) for (let v = 0; v <= nv; v++) { const p = fn(u / nu, v / nv); this.p.push(p.x, p.y, p.z); this.b.push(b.r, b.g, b.b); this.s.push(s.r, s.g, s.b); this.w.push(wash); }
    for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) { const a = o + u * (nv + 1) + v, c = a + nv + 1; this.i.push(a, c, a + 1, c, c + 1, a + 1); } }
  // 상자. m은 놓을 자리로 옮기는 행렬
  box(w, h, d, x, y, z, base, sun, m) { const f = (o, a, b) => this.grid(1, 1, (u, v) => { const p = new T.Vector3(x, y, z).add(o).addScaledVector(a, u - .5).addScaledVector(b, v - .5); return m ? p.applyMatrix4(m) : p; }, base, sun), X = new T.Vector3(w, 0, 0), Y = new T.Vector3(0, h, 0), Z = new T.Vector3(0, 0, d);
    for (const s of [-.5, .5]) { f(Z.clone().multiplyScalar(s), X, Y); f(X.clone().multiplyScalar(s), Z, Y); f(Y.clone().multiplyScalar(s), X, Z); } }
  turn(list, x, d, base, sun, n = 28) { this.grid(n, list.length - 1, (u, v) => { const [r, y] = list[Math.round(v * (list.length - 1))], a = u * Math.PI * 2; return P(x + Math.cos(a) * r, y, d + Math.sin(a) * r); }, base, sun); }
  mesh() { const g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k)); f('position', this.p, 3); f('base', this.b, 3); f('sun', this.s, 3); f('wash', this.w, 1); g.setIndex(this.i); g.computeVertexNormals(); return new T.Mesh(g, shellMat); }
}

/* 그림 자리. 해의 순서대로 양쪽 벽 세 줄에 나누고, 줄마다 간격을 고르게 편다 */
const byId = Object.fromEntries(D.works.map((w) => [w.id, w]));
export const spots = [];
const ROWS = [[2.18, 1.98], [4.36, 1.86], [6.36, 1.66]], A = 2.4, B = 55.6, lanes = [];
for (const side of [-1, 1]) for (const [y, H] of ROWS) lanes.push({ side, y, H, w: 0, list: [] });
for (const r of D.rooms) for (const id of D.hang[r.y]) { const w = byId[id], l = lanes.reduce((a, b) => (b.w < a.w - .01 ? b : a)), W = w.r * l.H; l.list.push({ w, W, H: l.H, side: l.side, y: l.y }); l.w += W + .5; }
for (const l of lanes) { const gap = (B - A - l.list.reduce((a, p) => a + p.W, 0)) / (l.list.length - 1); let d = A; for (const p of l.list) { p.d = d + p.W / 2; d += p.W + gap; spots.push(p); } }
spots.sort((a, b) => a.side - b.side || a.d - b.d); spots.forEach((p, i) => { p.i = i; });

const face = '"Maru Buri","Apple Myungjo",serif', sans = '"Pretendard Variable","Apple SD Gothic Neo",sans-serif';
const board = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const wrap = (g, text, max) => { const out = ['']; for (const w of text.split(' ')) { const t = out.at(-1) ? `${out.at(-1)} ${w}` : w; g.measureText(t).width > max && out.at(-1) ? out.push(w) : (out[out.length - 1] = t); } return out; };
const quad = new T.PlaneGeometry(1, 1);
const sign = (parent, map, w, h, pos, rot, o = {}) => { const m = new T.Mesh(quad, picMat({ map, ink: true, tint: '#fff', ...o })); m.scale.set(w, h, 1); m.position.copy(pos); m.rotation.set(...rot); m.renderOrder = 2; parent.add(m); return m; };

export const years = [], people = {};
export function build(scene) {
  const world = new T.Group(), loose = new T.Group(), s = new Shell(), W0 = '#1b4238', W1 = '#f1f4ee';
  /* 벽, 천장, 양 끝 */
  const lid = (x) => WALL + VAULT * Math.sqrt(Math.max(0, 1 - (x / HW) ** 2));
  for (const q of [-1, 1]) { s.grid(120, 10, (u, v) => P(q * HW, v * WALL, mix(D0, D1, u)), W0, W1, 1); s.box(.08, .26, D1 - D0, q * (HW - .04), .13, -(D0 + D1) / 2, '#10241f', '#cdd5cc'); s.box(.26, .16, D1 - D0, q * (HW - .1), WALL, -(D0 + D1) / 2, '#5d7a6d', '#ffffff'); }
  s.grid(90, 28, (u, v) => { const a = v * Math.PI; return P(Math.cos(a) * HW, WALL + Math.sin(a) * VAULT, mix(D0, D1, u)); }, '#163229', '#fbfcf8');
  for (let d = D0 + 1; d < D1; d += 6) for (const k of [0, 1]) s.grid(1, 28, (u, v) => { const a = v * Math.PI, c = .16; return k ? P(Math.cos(a) * (HW - c), WALL + Math.sin(a) * (VAULT - c), d + u * .34) : P(Math.cos(a) * (HW - c * u), WALL + Math.sin(a) * (VAULT - c * u), d); }, '#3f6557', '#dfe5dc');
  for (const d of [D0, D1]) s.grid(40, 12, (u, v) => { const x = mix(-HW, HW, u); return P(x, lid(x) * v, d); }, d > 0 ? '#20493e' : W0, W1, .5);
  /* 상. 천은 끝이 살짝 물결친다 */
  s.grid(140, 6, (u, v) => P(mix(-TW, TW, v), TY, mix(T0, T1, u)), '#cfc8b6', '#ffffff');
  for (const q of [-1, 1]) { s.grid(420, 5, (u, v) => { const d = mix(T0, T1, u); return P(q * (TW + (.012 + .022 * Math.sin(d * 7.3) * Math.sin(d * 1.7)) * v * v + .02 * v), TY - v * .66, d); }, '#cfc8b6', '#fbfaf5'); s.grid(24, 5, (u, v) => { const x = mix(-TW, TW, u); return P(x, TY - v * .66, (q < 0 ? T0 : T1) + q * (.03 * v + .015 * Math.sin(x * 9) * v)); }, '#cfc8b6', '#fbfaf5'); }
  s.box(TW * 2 - .3, .1, T1 - T0 - .4, 0, .06, -(T0 + T1) / 2, '#141d19', '#8f988f');
  /* 의자, 접시, 촛대 */
  const chair = (x, d, rot, base, sun, k = 1) => { const m = new T.Matrix4().makeRotationY(rot).setPosition(x, 0, -d).multiply(new T.Matrix4().makeScale(k, k, k)), b = (...a) => s.box(...a, base, sun, m); b(.46, .045, .44, 0, .46, 0); for (const i of [-1, 1]) { b(.045, .46, .045, i * .2, .23, -.19); b(.045, 1.04, .045, i * .2, .52, .19); } for (const y of [.66, .82, .98]) b(.38, .05, .025, 0, y, .19); };
  for (let k = 0; k < N; k++) { const d = bay(k);
    for (const q of [-1, 1]) { if (k < 14) chair(q * 1.62, d, q * Math.PI / 2, '#5a4a36', '#b99d74'); s.turn([[0, TY + .012], [.1, TY + .012], [.15, TY + .03], [.165, TY + .032], [.15, TY + .004]], q * .62, d, '#e8e6dc', '#ffffff'); }
    s.turn([[.13, TY], [.13, TY + .02], [.03, TY + .05], [.022, TY + .5], [.06, TY + .52], [.06, TY + .55], [.026, TY + .55], [.026, FLAME - .1], [0, FLAME - .1]], 0, d, k === 14 ? '#e6de4e' : '#c9b27a', k === 14 ? '#ece86a' : '#d8c48e', 18); }
  chair(0, T1 + 1, 0, '#e2da3c', '#ece04a', 1.16); // 2027년의 자리
  /* 액자 옆면과 빈 캔버스 */
  for (const p of spots) s.box(.07, p.H, p.W, p.side * (HW - .06), p.y, -p.d, '#121b17', '#30403a');
  s.box(3.3, 2.3, .08, 0, 3.05, -(D1 - .06), '#d9d5c8', '#ffffff');
  const shell = s.mesh(); shell.frustumCulled = false; world.add(shell);
  for (const p of spots) { const m = new T.Mesh(quad, picMat({ tint: '#fff' })); m.material.uniforms.tint.value.set(p.w.c); m.position.set(p.side * (HW - .099), p.y, -p.d); m.rotation.y = -p.side * Math.PI / 2; m.scale.set(p.W, p.H, 1); p.mesh = m; world.add(m); }
  /* 끝 벽: 2027과 둥근 창 */
  const [c, g] = board(1536, 640); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `400 470px ${face}`; g.letterSpacing = '-18px'; g.fillText('2027', 760, 420); g.letterSpacing = '0px'; g.font = `400 62px ${face}`; g.fillText('제15회 대한민국 크리스천 아트피스트', 768, 560);
  sign(world, tex(c), 7.4, 3.08, P(0, 6.12, D1 - .05), [0, 0, 0], { tint: '#f3eda0', day: '#10201c', glow: .16 });
  const [bl, bg] = board(1024, 256); bg.fillStyle = '#fff'; bg.textAlign = 'center'; bg.font = `400 84px ${face}`; bg.letterSpacing = '-3px'; bg.fillText('다음 그림을 기다리는 자리', 512, 150);
  sign(world, tex(bl), 2.9, .725, P(0, 3.05, D1 - .115), [0, 0, 0], { tint: '#3a4a43', day: '#6a7a73' });
  const [ec, eg] = board(1536, 512); eg.fillStyle = '#fff'; eg.textAlign = 'center'; eg.font = `400 116px ${face}`; eg.letterSpacing = '-4px'; eg.fillText('진정한 예술은', 768, 200); eg.fillText('하나님께로부터 나온다', 768, 350);
  sign(world, tex(ec), 7.2, 2.4, P(0, 4, D0 + .05), [0, Math.PI, 0], { tint: '#dfe9df', day: '#10201c' });
  /* 해마다의 이름표와 바닥 숫자 */
  for (let k = 0; k < N; k++) { const r = D.rooms[k], y = r ? r.y : 2027, d = bay(k), meshes = [];
    const [b, h] = board(640, 420); h.fillStyle = r ? '#f3efe2' : '#ece86a'; h.fillRect(0, 0, 640, 420); h.fillStyle = '#10201c'; h.font = `400 218px ${face}`; h.letterSpacing = '-9px'; h.fillText(y, 34, 212); h.letterSpacing = '-1px'; h.font = `400 44px ${face}`; wrap(h, r ? r.title : '당신의 자리', 572).slice(0, 2).forEach((t, j) => h.fillText(t, 42, 300 + j * 58)); const bt = tex(b);
    for (const q of [-1, 1]) { const m = new T.Mesh(quad, picMat({ map: bt })); m.scale.set(.64, .42, 1); m.position.copy(P(q * .3, TY + .215, d - .62)); m.rotation.y = q * .62; world.add(m); meshes.push(m); const back = new T.Mesh(quad, picMat({ map: bt })); back.scale.copy(m.scale); back.position.copy(P(q * .3, TY + .215, d - .635)); back.rotation.y = q * .62 + Math.PI; world.add(back); meshes.push(back); }
    const [f, z] = board(512, 256); z.fillStyle = '#fff'; z.textAlign = 'center'; z.font = `400 210px ${face}`; z.letterSpacing = '-8px'; z.fillText(y, 252, 200); const ft = tex(f);
    for (const q of [-1, 1]) meshes.push(sign(loose, ft, 1.7, .85, P(q * 3.75, .012, d - 1.1), [-Math.PI / 2, 0, 0], { tint: r ? '#b9cbb9' : '#ece86a', day: '#4c5f58', glow: .04 }));
    meshes.forEach((m) => { m.userData.year = k; }); years.push({ k, y, d, room: r || null, meshes }); }
  /* 상보에 적은 이름 388개. 의자가 가리는 가운데는 비운다 */
  const list = Object.keys(D.who).sort((a, b) => a.localeCompare(b, 'ko')), per = Math.ceil(list.length / 28);
  for (let j = 0; j < 28; j++) { const q = j % 2 ? 1 : -1, k = j >> 1, part = list.slice(j * per, (j + 1) * per), [n, x] = board(1536, 320); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `400 60px ${face}`;
    part.forEach((name, i) => { const c4 = i % 4, row = Math.floor(i / 4), u = [.105, .275, .725, .895][c4], v = .14 + row * .24; x.fillText(name, u * 1536, v * 320); people[name] = { side: q, k, d: bay(k) + (u - .5) * BAY * (q > 0 ? 1 : -1), y: TY - .05 - v * .58 }; });
    sign(world, tex(n), BAY, .58, P(q * (TW + .062), TY - .34, bay(k)), [0, q * Math.PI / 2, 0], { tint: '#33443c', day: '#33443c' }); }
  scene.add(world);
  const mirror = world.clone(); mirror.scale.y = -1; mirror.traverse((o) => { o.renderOrder = -2; }); scene.add(mirror);
  for (const p of spots) p.mesh.userData.spot = p;
  const fl = new T.Mesh(new T.PlaneGeometry(HW * 2, D1 - D0), floorMat); fl.rotation.x = -Math.PI / 2; fl.position.z = -(D0 + D1) / 2; fl.renderOrder = 0; scene.add(fl);
  loose.traverse((o) => { o.renderOrder = 1; }); scene.add(loose);
  /* 불꽃 */
  const fg = new T.InstancedBufferGeometry(); fg.index = quad.index; fg.setAttribute('position', quad.attributes.position); fg.setAttribute('uv', quad.attributes.uv); fg.instanceCount = N; fg.setAttribute('k', new T.InstancedBufferAttribute(new Float32Array(N).map((_, i) => i), 1));
  for (const up of [1, -1]) { const m = new T.Mesh(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, up: { value: up } },
    vertexShader: `attribute float k;uniform float up,uF[${N}],uDay;varying vec2 q;varying float f;varying float vk;varying float vd;void main(){q=(uv-.5)*2.;q.y*=up;f=uF[int(k+.5)]*mix(1.,.3,uDay);vk=k;vec4 c=viewMatrix*vec4(0.,up*${(FLAME).toFixed(2)},-(${(T0 + BAY / 2).toFixed(1)}+${BAY.toFixed(1)}*k),1.);vd=1.-.82*smoothstep(8.,30.,-c.z);c.xy+=position.xy*1.5;gl_Position=projectionMatrix*c;}`,
    fragmentShader: 'uniform float uTime,up;varying float vd;varying vec2 q;varying float f;varying float vk;void main(){float w=sin(uTime*6.+vk*3.)*.012+sin(uTime*11.+vk)*.006;vec2 p=vec2(q.x+w*(q.y+.1)*6.,q.y);float t=clamp((p.y+.09)/.27,0.,1.);float r=.052*sqrt(t)*(1.-t)*2.4;float body=smoothstep(.02,-.014,abs(p.x)-r)*step(.001,t)*step(t,.999);float h=exp(-dot(q,q)*9.)*.2+exp(-dot(q,q)*60.)*.42;h*=smoothstep(1.,.6,length(q));vec3 c=mix(vec3(1.,.55,.16),vec3(1.,.93,.7),1.-t)*body*1.5+vec3(1.,.62,.25)*h*vd;gl_FragColor=vec4(c*f*(up<0.?.45:1.),1.);\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = up < 0 ? -1 : 4; scene.add(m); }
  /* 찾은 이름 뒤에 까는 불빛 */
  const mark = new T.Mesh(quad, new T.MeshBasicMaterial({ color: '#ece86a', transparent: true, opacity: .85, depthWrite: false })); mark.visible = false; mark.renderOrder = 1; scene.add(mark);
  return { mark };
}
