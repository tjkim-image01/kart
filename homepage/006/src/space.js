// 전시장과 다섯 방. 모양은 space.glb, 빛은 img/light 의 그림을 그대로 입힌다.
import * as T from 'three';
export const R = 12, ROOM0 = 18, N = 5;
// 방: 반폭, 길이, 걸리는 그림의 크기와 높이. tools/build.py 의 ROOMS 와 같아야 한다
export const ROOMS = [
  { hw: 4.4, d: 9.5, art: 'kjy16', w: 3, h: 2.318, z: 2.35, y: 9.46, block: [[-.9, 4.3, 1.2], [.95, 5, .6], [-2.35, 4.2, .4]] },
  { hw: 4.2, d: 9, art: 'knm_song', w: 2.3, h: 2.3, z: 2.15, y: 8.87, block: [[-1.5, 3.6, .8], [0, 3.6, .9], [.25, 5.1, .5], [1.9, 5.6, .7]] },
  { hw: 3.3, d: 8.6, art: 'oh05', w: 2.9, h: 2.113, z: 2.35, y: 8.56, block: [[-.75, 4, .55], [.85, 4.5, .55], [-2.75, 5.2, 1.1], [2.5, 6.6, .8]] },
  { hw: 4.8, d: 9.5, art: 'on_KFwlgddU51o', w: 2.8, h: 2.319, z: 2.3, y: 9.46, block: [[-1.75, 4.4, .5], [-.75, 4.9, .5], [.35, 4.5, .5], [1.35, 5, .5], [-.25, 3.5, .5], [2.75, 6.2, .5], [3.2, 3.4, 1.4]] },
  { hw: 4.4, d: 9.5, art: null, w: 3, h: 2.5, z: 2.5, y: 9.46, block: [[0, 4.6, .55], [2.6, 3, .9]] }];
export const ang = (i) => Math.PI / 2 - (i * 2 * Math.PI) / N;
export const dir = (i) => new T.Vector3(Math.cos(ang(i)), 0, -Math.sin(ang(i)));
// 방 좌표(x 옆, y 안쪽, z 위)를 전체 좌표로
export const loc = (i, x, y, z) => { const a = ang(i), D = y + ROOM0; return new T.Vector3(Math.cos(a) * D + Math.sin(a) * x, z, -Math.sin(a) * D + Math.cos(a) * x); };
export const faceIn = (i) => { const d = dir(i); return new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.atan2(-d.x, -d.z)); };

const parse = (buf) => { const v = new DataView(buf), n = v.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), at = 28 + n, out = {};
  const read = (i) => { const a = j.accessors[i], b = j.bufferViews[a.bufferView], K = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], c = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type]; return new T.BufferAttribute(new K(buf.slice(at + (b.byteOffset || 0) + (a.byteOffset || 0), at + (b.byteOffset || 0) + (a.byteOffset || 0) + a.count * c * K.BYTES_PER_ELEMENT)), c); };
  for (const o of j.nodes) { const p = j.meshes[o.mesh].primitives[0], g = new T.BufferGeometry(); g.setAttribute('position', read(p.attributes.POSITION)); if (p.attributes.TEXCOORD_0 != null) g.setAttribute('uv', read(p.attributes.TEXCOORD_0)); g.setIndex(read(p.indices)); out[o.name] = g; }
  return out; };

export async function build(scene, renderer, tick) {
  const tl = new T.TextureLoader(), light = async (n) => { const t = await tl.loadAsync(`img/light/${n}.webp`); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; renderer.initTexture(t); tick(); return t; };
  const [buf, hubT, floorT, ...dark] = await Promise.all([fetch('src/space.glb').then((r) => { if (!r.ok) throw Error('space'); return r.arrayBuffer(); }), light('hubb'), light('floorb'), ...ROOMS.map((_, i) => light(`r${i}a`))]);
  const g = parse(buf), up = new T.Group(); scene.add(up);
  const lampP = { value: new T.Vector3(0, -99, 0) }, lampI = { value: 0 };
  const add = (geo, mat, to = up) => { const m = new T.Mesh(geo, mat); to.add(m); return m; };
  const mirror = new T.Group(); mirror.scale.y = -1; scene.add(mirror);
  const hub = add(g.hub, new T.MeshBasicMaterial({ map: hubT })), sky = add(g.sky, new T.MeshBasicMaterial({ color: '#fbfdf8' }));
  const rooms = ROOMS.map((r, i) => { const u = { a: { value: dark[i] }, b: { value: dark[i] }, k: { value: 0 }, p: { value: loc(i, 0, r.y, r.z) }, lampP, lampI };
    const skin = new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=vec3(w.x,abs(w.y),w.z);gl_Position=projectionMatrix*viewMatrix*w;}',
      // 그림이 지나가는 자리는 잠깐 밝고, 벽에 닿으면 빛이 물결처럼 번진다
      fragmentShader: 'uniform sampler2D a,b;uniform float k,lampI;uniform vec3 p,lampP;varying vec2 vUv;varying vec3 vW;void main(){float d=distance(vW,p),r=k*22.;float s=smoothstep(r,r-6.,d)*step(.0001,k);vec3 q=vW-lampP;float l=lampI*exp(-dot(q,q)/7.);vec3 A=texture2D(a,vUv).rgb,B=texture2D(b,vUv).rgb;float rim=smoothstep(r,r-1.6,d)*smoothstep(r-6.,r-2.,d)*step(.0001,k)*(1.-smoothstep(.75,1.,k));gl_FragColor=vec4(mix(A,B,clamp(max(s,l*.85),0.,1.))+B*rim*.16,1.);\n#include <colorspace_fragment>\n}' }); add(g[`r${i}`], skin); add(g[`r${i}`], skin, mirror);
    const glass = g[`g${i}`] ? add(g[`g${i}`], new T.MeshBasicMaterial({ color: '#5d7470' })) : null;
    return { u, glass, on: false, load: null }; });
  // 바닥에 비친 전시장: 뒤집은 복제 위에 조금 비치는 바닥을 덮는다
  add(g.hub, hub.material, mirror); add(g.sky, sky.material, mirror);
  const floor = add(g.floor, new T.MeshBasicMaterial({ map: floorT, transparent: true, opacity: .8 })); floor.renderOrder = 5;
  const warm = (i) => (rooms[i].load ||= light(`r${i}b`).then((t) => { rooms[i].u.b.value = t; }));
  return { hub, sky, floor, rooms, mirror, lampP, lampI, warm };
}
