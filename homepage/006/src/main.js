// 그림이 사람을 찾아갑니다. 이동, 앞장서는 그림, 빛 번짐, 화면 글
import * as T from 'three';
import D from './data.js';
import { build, ROOMS, N, R, ROOM0, loc, dir, faceIn } from './space.js';

const $ = (s) => document.querySelector(s), V = (x, y, z) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, canvas = $('#c'), body = document.body, el = (tag, p = {}, ...k) => { const n = Object.assign(document.createElement(tag), p); n.append(...k.filter(Boolean)); return n; };
const TEXT = [
  { tag: '병원', yr: '2016년 가을, 원주', t: '병원으로', p: '제4회 전시는 서울을 떠났습니다. 치악예술관과 원주세브란스기독병원, 태백의 아트하우스까지, ‘찾아가는 문화 선교’라는 이름으로 그림이 먼저 갔습니다.' },
  { tag: '화면 앞', yr: '2020년 여름, 온라인', t: '화면 앞으로', p: '함께 모일 수 없던 해입니다. 정기전을 온라인으로 옮겨 8월 8일부터 한 달 동안, 그림이 집 안의 화면으로 들어갔습니다.' },
  { tag: '교도소', yr: '소망교도소', t: '교도소로', p: '작가들은 소망교도소를 찾아갑니다. 그림을 함께 보고 그리며 마음을 돌보는 미술치료를 합니다.' },
  { tag: '교실', yr: '작가들의 수업', t: '교실로', p: '다문화 가정의 아이들과 발달장애인을 일대일로 가르칩니다. 잘 그리는 법보다 마음을 꺼내는 법을 먼저 나눕니다.' },
  { tag: '2027', yr: '제15회 대한민국 크리스천 아트피스트', t: '이제 당신에게', p: '다음으로 그림이 찾아갈 사람은 당신입니다. 비어 있는 벽에 걸고 싶은 그림을 골라 보세요.' }];

let renderer; try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { $('#load').textContent = '이 기기에서는 3D 전시장을 열 수 없습니다. 홈페이지에서 그림을 볼 수 있습니다.'; throw Error('webgl'); }
const scene = new T.Scene(), cam = new T.PerspectiveCamera(56, 1, .08, 160); scene.background = new T.Color('#12251f');
let loaded = 0; const tick = () => { loaded++; $('#load').textContent = `전시장에 빛을 채우고 있습니다 ${Math.min(99, Math.round((loaded / 107) * 100))}%`; };

/* 나선으로 떠오르는 그림 100점. 천천히 돌며 천창으로 올라간다 */
const tl = new T.TextureLoader(), works = D.works, plane = new T.PlaneGeometry(1, 1), pics = [], TURN = 3.5, spiral = new T.Group(), ghost = new T.Group(); ghost.scale.y = -1; scene.add(spiral, ghost);
const own = works.filter((w) => !w.v), on = works.filter((w) => w.v), order = []; { let a = 0, b = 0; for (let i = 0; i < works.length; i++) (i % 3 === 1 && a < own.length) || b >= on.length ? order.push(own[(a++ * 13) % own.length]) : order.push(on[b++]); }
const backs = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#d9d4c6' }), 100), backs2 = new T.InstancedMesh(backs.geometry, backs.material, 100); backs.frustumCulled = backs2.frustumCulled = false; spiral.add(backs); ghost.add(backs2);
order.forEach((w, i) => { const H = Math.min(1.32, 1.72 / w.r), W = H * w.r, m = new T.MeshBasicMaterial({ color: '#cfd8d2' }), mesh = new T.Mesh(plane, m), mir = new T.Mesh(plane, m); mesh.scale.set(W, H, 1); mir.scale.copy(mesh.scale); spiral.add(mesh); ghost.add(mir);
  const p = { w, i, W, H, mesh, mir, s: 1, free: null, big: false }; mesh.userData.pic = p; pics.push(p); });
const byId = Object.fromEntries(pics.map((p) => [p.w.id, p])), tex = async (p, size) => { const t = await tl.loadAsync(`img/${size}/${p.w.id}.webp`); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; p.mesh.material.map?.dispose(); p.mesh.material.map = t; p.mesh.material.color.set('#fff'); p.mesh.material.needsUpdate = true; };
const large = (p) => { if (!p.big) { p.big = true; tex(p, 'l').catch(() => { p.big = false; }); } };
let turn = 0, face = 0; // face: 위에서 내려다볼 때 그림이 바깥으로 돌아선다
const up = V(0, 1, 0), seat = (i, out = { p: V(0, 0, 0), q: new T.Quaternion() }) => { const t = i / 99, a = turn + t * TURN * Math.PI * 2, r = mix(7.1, 5.5, t ** 1.3), y = 4.25 + t * 7.5 + Math.sin(turn * 6 + i * .7) * .05; out.p.set(Math.cos(a) * r, y, Math.sin(a) * r); out.q.setFromAxisAngle(up, Math.atan2(-Math.cos(a), -Math.sin(a)) + face * Math.PI).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), (.1 + t * .5) * (1 - face * 2.4))); return out; };

/* 상태 */
let W, mode = 'load', where = -1, auto = false, near = null, chosen = null, seqId = 0, time = 0;
const lit = Array(N).fill(false), me = { p: V(0, 1.62, 4.2), yaw: 0, pitch: .12, v: V(0, 0, 0) }, look = { p: V(0, 1.62, 4.2), q: new T.Quaternion() };
const set = (m) => { mode = m; body.dataset.mode = m; };
const euler = new T.Euler(0, 0, 0, 'YXZ'), qOf = (yaw, pitch) => new T.Quaternion().setFromEuler(euler.set(pitch, yaw, 0)), aim = (p, t) => { const d = t.clone().sub(p); return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) }; };
const slim = () => cam.aspect < .85;
const wait = (s) => new Promise((r) => { const t0 = time; jobs.add(() => time - t0 >= s && (r(), true)); });
const jobs = new Set(), run = (sec, f) => new Promise((r) => { if (calm) sec = Math.min(sec, .01); const t0 = time; jobs.add(() => { const t = clamp((time - t0) / sec, 0, 1); f(t); return t >= 1 && (r(), true); }); });
const homeView = (i = 0) => { const d = dir(i), p = d.clone().multiplyScalar(-4.6); p.y = 1.62; return { p, ...aim(p, d.clone().multiplyScalar(9).setY(slim() ? 4.6 : 3.9)) }; };
const roomView = (i) => { const r = ROOMS[i], p = loc(i, slim() ? .2 : i === 2 ? .9 : 1.15, slim() ? .2 : .5, 1.62); return { p, ...aim(p, loc(i, slim() ? 0 : -.35, r.d, slim() ? 1.35 : 1.6)) }; };
const place = (v) => { me.p.copy(v.p); me.yaw = v.yaw; me.pitch = v.pitch; me.v.set(0, 0, 0); };
let gl = 0; const glide = (v, sec) => { const g = ++gl, p0 = cam.position.clone(), q0 = cam.quaternion.clone(), q1 = qOf(v.yaw, v.pitch); return run(sec, (t) => { if (g !== gl) return; const k = ease(t); look.p.lerpVectors(p0, v.p, k); look.q.slerpQuaternions(q0, q1, k); }); };

// 방에서 나올 때는 문을 지나 걸어 나온다
const back2hall = (v) => { const p = cam.position, rr = Math.hypot(p.x, p.z), w = rr > ROOM0 - 3 && p.y < 6 ? region(p) : -1; if (w < 0) return glide(v, p.y > 6 ? 2.8 : 1.8); const g = ++gl, d = dir(w), c = new T.CatmullRomCurve3([p.clone(), ...(rr > ROOM0 + 1 ? [d.clone().multiplyScalar(ROOM0 - .5).setY(1.62)] : []), d.clone().multiplyScalar(12).setY(1.62), d.clone().multiplyScalar(5).setY(1.62), v.p]), q0 = cam.quaternion.clone(), q1 = qOf(v.yaw, v.pitch), out = aim(d.clone().multiplyScalar(16).setY(1.62), V(0, 2.4, 0)), qm = qOf(out.yaw, out.pitch);
  return run(3.8, (t) => { if (g !== gl) return; const k = ease(t); c.getPointAt(k, look.p); look.q.copy(q0).slerp(qm, ease(t / .45)).slerp(q1, ease((t - .55) / .45)); }); };

/* 화면 글 */
const link = (t, f, ic = 'arrow-right', q = false) => { const b = el('button', { type: 'button', className: q ? 'link link--q' : 'link', onclick: f }, t, el('i', { className: ic })); return b; };
const caption = (w) => [w.who, w.t && `〈${w.t}〉`].filter(Boolean).join(' ');
const info = () => { const a = $('#ia'); a.replaceChildren(); $('#iw').textContent = '';
  if (mode === 'over') { $('#iy').textContent = '전시장과 다섯 개의 방'; $('#it').textContent = '전체 보기'; $('#ip').textContent = '방을 누르면 그림이 앞장섭니다.'; a.append(link('전시장으로 내려가기', () => home())); }
  else if (where < 0) { const n = lit.slice(0, 4).filter(Boolean).length; $('#iy').textContent = n ? `네 곳 가운데 ${n}곳에 빛이 닿았습니다` : '그림 100점이 떠오르는 곳'; $('#it').textContent = '둥근 전시장'; $('#ip').textContent = n === 4 ? '이제 한 자리가 남았습니다. 2027년의 방으로 가 보세요.' : '문을 고르면 그림 한 점이 앞장섭니다. 떠 있는 그림을 누르면 당신 앞으로 옵니다.'; const k = lit.findIndex((v) => !v); if (k >= 0) a.append(link(`${k === 4 ? '2027년 방으로' : TEXT[k].t} ${k === 4 ? '가기' : '따라가기'}`, () => visit(k))); }
  else { const x = TEXT[where]; $('#iy').textContent = x.yr; $('#it').textContent = x.t; $('#ip').textContent = where === 4 && chosen && lit[4] ? '고른 그림이 당신을 찾아왔습니다. 빛이 번진 이 방을 사진으로 간직해 보세요.' : x.p; const p = where < 4 ? byId[ROOMS[where].art] : chosen; if (p && lit[where]) $('#iw').textContent = caption(p.w);
    if (where === 4) { a.append(link(chosen ? '다른 그림 고르기' : '그림 고르기', () => openPick(true))); if (chosen) a.append(link('사진으로 저장', shoot, 'corners-out', true)); } }
  [...$('#map').children].forEach((b, i) => { b.classList.toggle('lit', lit[i]); i === where && mode !== 'over' ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }); [...$('#tags').children].forEach((b, i) => b.classList.toggle('lit', lit[i])); };

/* 앞장서는 그림: 지금 자리에서 관람객 앞으로, 문을 지나, 벽으로 */
const pose = (p) => p.free || (p.free = { p: p.mesh.position.clone(), q: p.mesh.quaternion.clone(), s: p.s }), fit = (i, w) => Math.min(ROOMS[i].w / w.r, ROOMS[i].h);
const wallPose = (i, p) => ({ p: loc(i, 0, ROOMS[i].y, ROOMS[i].z), q: faceIn(i), s: fit(i, p.w) / p.H });
const move = (p, to, sec, arc = 0) => { const n = (p.mv = (p.mv || 0) + 1), f = pose(p), a = { p: f.p.clone(), q: f.q.clone(), s: f.s }; return run(sec, (t) => { if (p.mv !== n) return; const k = ease(t), b = typeof to === 'function' ? to() : to; f.p.lerpVectors(a.p, b.p, k); f.p.y += Math.sin(k * Math.PI) * arc; f.q.slerpQuaternions(a.q, b.q, k); f.s = mix(a.s, b.s, k); }); };
const before = (dist, side = 0, fill = .5) => (p) => { const f = V(0, 0, -1).applyQuaternion(cam.quaternion), r = V(1, 0, 0).applyQuaternion(cam.quaternion), h = 2 * dist * Math.tan(T.MathUtils.degToRad(cam.fov / 2)); return { p: cam.position.clone().addScaledVector(f, dist).addScaledVector(r, side * h * cam.aspect).addScaledVector(V(0, 1, 0).applyQuaternion(cam.quaternion), slim() && side === 0 ? .1 * h : 0), q: cam.quaternion.clone(), s: Math.min(h * fill, (h * cam.aspect * (slim() ? .84 : .5)) / p.w.r) / p.H }; };
const spread = async (i, sec = 3) => { await W.warm(i); const u = W.rooms[i].u, g = W.rooms[i].glass, c0 = g?.material.color.clone(), c1 = new T.Color(i === 1 ? '#3d5a70' : '#fffdf4'); lit[i] = true; await run(sec, (t) => { u.k.value = Math.max(.0002, t); g?.material.color.lerpColors(c0, c1, ease(t)); }); };
// 도중에 다른 곳을 고르면 앞장서던 그림을 제자리로 돌려보낸다
let lead = null; const fresh = (p = null) => { const old = lead; lead = p; if (old && old !== p) { W.lampI.value = 0; send(old); } return ++seqId; };

async function home(i = 0) { const id = fresh(); drop(); where = -1; set('fly'); info(); const v = homeView(i); await back2hall(v); if (id !== seqId) return; place(v); set('walk'); info(); }
async function visit(i, keep = false) { drop(); if (!keep) stopAuto(); W.warm(i); const p = i < 4 ? byId[ROOMS[i].art] : null, first = p && !lit[i], id = fresh(first ? p : null); if (p) large(p);
  const far = cam.position.y > 6 || where >= 0; set('fly'); where = i; info();
  if (far) { const v = homeView(i); await back2hall(v); if (id !== seqId) return; }
  const from = homeView(i), end = roomView(i), d = dir(i);
  if (first) { // 그림이 먼저 다가와 멈췄다가 문으로 앞장선다
    const g = glide({ p: from.p, ...aim(from.p, d.clone().multiplyScalar(9).setY(2.2)) }, 2.2); await Promise.all([g, move(p, () => ({ ...before(3.6, 0, .42)(p) }), 2.4, .4)]); if (id !== seqId) return; await wait(calm ? 0 : .7); if (id !== seqId) return; }
  gl++; if (first) p.mv++;
  // 관람객은 그림보다 한 걸음 늦게 같은 길을 걷는다
  const path = new T.CatmullRomCurve3([cam.position.clone(), d.clone().multiplyScalar(6.5).setY(1.62), d.clone().multiplyScalar(13.5).setY(1.62), end.p]), fp = first && new T.CatmullRomCurve3([p.free.p.clone(), d.clone().multiplyScalar(9).setY(2.1), d.clone().multiplyScalar(15).setY(2.2), loc(i, 0, 3.2, 2.45), wallPose(i, p).p]), f = p?.free, w = p && wallPose(i, p), s0 = f?.s, qa = f?.q.clone(), sec = first ? 8 : 4.6, q0 = cam.quaternion.clone(), qe = qOf(end.yaw, end.pitch), tmp = V(0, 0, 0);
  await run(sec, (t) => { if (id !== seqId) return; const c = ease(clamp((t - (first ? .1 : 0)) / (first ? .9 : 1), 0, 1)); path.getPointAt(c, look.p); if (!calm) look.p.y += Math.sin(c * 34) * .012;
    const ahead = first ? tmp.copy(f.p).lerp(loc(i, 0, 8, 1.8), .35) : path.getPointAt(Math.min(1, c + .12), tmp).clone().lerp(loc(i, 0, 8, 1.8), .5), a = aim(look.p, ahead), q = qOf(a.yaw, a.pitch * .7); look.q.copy(q0).slerp(q, ease(t * 4)).slerp(qe, ease((t - .72) / .28));
    if (first) { const k = ease(clamp(t / .86, 0, 1)); fp.getPointAt(k, f.p); f.p.y += Math.sin(t * 9) * .05 * (1 - k); const mid = faceIn(i); f.q.slerpQuaternions(qa, mid, ease(k * 3)); f.s = mix(s0, w.s, ease(k * 1.2)); W.lampP.value.copy(f.p); W.lampI.value = ease(t * 5) * .9; } });
  if (id !== seqId) return; place(end);
  if (first) { lead = null; Object.assign(f, { p: w.p, q: w.q, s: w.s }); const sp = spread(i); await wait(calm ? 0 : .5); run(1.2, (t) => { W.lampI.value = .9 * (1 - t); }); if (id !== seqId) return sp; set('walk'); info(); await sp; if (id === seqId) info(); }
  else { set('walk'); if (i === 4 && !lit[4]) { lit[4] = false; } info(); } }
async function over() { fresh(); const id = seqId; drop(); stopAuto(); where = -1; set('fly'); const p = slim() ? V(0, 80, 24) : V(0, 58, 19), v = { p, ...aim(p, V(0, 0, slim() ? 5 : 2.6)) }; await glide(v, 3); if (id !== seqId) return; place(v); set('over'); info(); }

/* 그림이 나에게 온다 */
const come = async (p) => { const id = fresh(); stopAuto(); const old = near; near = p; if (old && old !== p) send(old); large(p); $('#nt').textContent = p.w.v ? p.w.who : p.w.t; $('#nm').textContent = p.w.v ? (p.w.t ? `2022년 온라인전 ‘${p.w.t}’의 대표 그림` : '2022년 온라인전의 대표 그림') : [p.w.who, p.w.m].filter(Boolean).join(', '); $('#ns').textContent = p.w.s || ''; if (mode === 'over') { await glide(homeView(), 2.4); if (id !== seqId) return; place(homeView()); } set('near'); await move(p, () => before(2.3, slim() ? 0 : -.13, slim() ? .44 : .7)(p), 1.7, .3); };
const hung = (p) => p === chosen || ROOMS.some((r, i) => i < 4 && r.art === p.w.id && lit[i]);
const send = async (p) => { const i = p === chosen ? 4 : ROOMS.findIndex((r) => r.art === p.w.id); if (hung(p)) { if (i === 4 && !lit[4]) spread(4, 2.6); return move(p, wallPose(i, p), 1.6); } const m = seat(p.i), n = (p.mv || 0) + 1; await move(p, () => { const s = seat(p.i, m); return { p: s.p, q: s.q, s: 1 }; }, 1.6, .3); if (p.mv === n && near !== p && !hung(p)) p.free = null; };
const drop = () => { if (near) { const p = near; near = null; send(p); } };
const back = () => { drop(); fresh(); set('walk'); info(); };
const hang = async (p) => { if (where !== 4 || mode === 'near') { drop(); await visit(4, true); if (where !== 4) return; } const id = fresh(p); large(p); W.warm(4); const old = chosen; chosen = p; if (old && old !== p) send(old); set('fly'); const v = roomView(4); place(v); glide(v, .8);
  if (!p.free || cam.position.distanceTo(p.free.p) > 14) { pose(p); p.free.p.copy(loc(4, -.6, -7, 2.3)); p.free.q.copy(faceIn(4)); p.free.s = 1; } await move(p, () => before(3.2, slim() ? 0 : -.06, .44)(p), 2.4, .2); if (id !== seqId) return; await wait(calm ? 0 : .5); await move(p, wallPose(4, p), 2.4, .2); if (id !== seqId) return; lead = null; if (!lit[4]) spread(4, 2.6); set('walk'); info(); };
const shoot = () => { renderer.render(scene, cam); canvas.toBlob((b) => { const a = el('a', { href: URL.createObjectURL(b), download: '아트피스트2027-나에게-온-그림.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }); };

/* 저절로 따라가기 */
const stopAuto = () => { if (!auto) return; auto = false; $('#auto').textContent = '저절로 따라가기'; $('#auto').setAttribute('aria-pressed', false); };
let tn = 0; const tour = async () => { if (auto) return stopAuto(); auto = true; const n = ++tn; $('#auto').textContent = '멈추기'; $('#auto').setAttribute('aria-pressed', true);
  for (let i = where >= 0 && where < 3 ? where + 1 : 0; i < 4; i++) { await visit(i, true); if (!auto || n !== tn) return; await wait(5.5); if (!auto || n !== tn) return; }
  await hang(byId[['kjy2', 'oh15', 'knm_b153'][Math.floor(Math.random() * 3)]]); stopAuto(); };

/* 조작 */
const keys = new Set(), pts = new Map(); let down = null, walkDir = 0, wheel = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.focus({ preventScroll: true }); pts.set(e.pointerId, 1); try { canvas.setPointerCapture(e.pointerId); } catch {} down = { x: e.clientX, y: e.clientY, m: 0 }; });
const ray = new T.Raycaster(), hit = (x, y) => { ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), cam); const h = ray.intersectObjects(pics.map((p) => p.mesh))[0]; if (!h) return null; const w = ray.intersectObject(W.hub)[0]; return w && w.distance < h.distance - .1 ? null : h.object.userData.pic; };
canvas.addEventListener('pointermove', (e) => { if (!down) { if (mode === 'walk' && e.pointerType === 'mouse') canvas.classList.toggle('hit', !!hit(e.clientX, e.clientY)); return; } const dx = e.clientX - down.x, dy = e.clientY - down.y; down.m += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY; if (mode !== 'walk') return; const s = (cam.fov * Math.PI) / 180 / innerHeight * 1.1; me.yaw += dx * s; me.pitch = clamp(me.pitch + dy * s, -.7, 1.35); if (down.m > 12) stopAuto(); });
const lift = (e) => { pts.delete(e.pointerId); const d = down; down = null; if (!d || d.m > 7 || e.type === 'pointercancel') return; if (mode === 'near') return back(); if (mode === 'walk') { const p = hit(e.clientX, e.clientY); if (p) come(p); } }; canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (mode === 'walk') wheel = clamp(wheel - e.deltaY * .012, -4, 4); }, { passive: false });
addEventListener('keydown', (e) => { if ($('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape') { if (mode === 'near') back(); return; } const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { if (mode === 'near' && k.startsWith('arrow')) { if (k === 'arrowleft' || k === 'arrowright') hop(k === 'arrowleft' ? -1 : 1); return; } keys.add(k); if (mode === 'walk') { e.preventDefault(); stopAuto(); } } if (/^[1-5]$/.test(k) && ['walk', 'over'].includes(mode)) visit(k - 1); if (k === '0' && mode === 'walk') over(); });
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); walkDir = 0; });
document.querySelectorAll('#pad button').forEach((b) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); walkDir = +b.dataset.w; stopAuto(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { walkDir = 0; }); });
const hop = (d) => { const p = pics[(near.i + d + 100) % 100]; come(p); };
// 벽과 가구를 지나가지 못하게 한다
const inside = (p) => { const r = Math.hypot(p.x, p.z); if (r < 10.7) return true; for (let i = 0; i < N; i++) { const d = dir(i), y = p.x * d.x + p.z * d.z - ROOM0, x = p.x * -d.z + p.z * d.x; if (y < R - ROOM0 - 2.5 - .1) continue; if (Math.abs(x) < 1.05 && y < .5) return true; const q = ROOMS[i]; if (y > (i === 2 ? .2 : .3) && y < q.d - 1.4 && Math.abs(x) < (i === 2 && y < 1 ? 1.1 : q.hw - .6) && !q.block.some(([a, b, c]) => Math.hypot(x - a, y - b) < c)) return true; } return false; };
const region = (at = me.p) => { const r = Math.hypot(at.x, at.z); if (r < ROOM0 - 3) return -1; let b = 0, m = -9; for (let i = 0; i < N; i++) { const d = dir(i), v = (at.x * d.x + at.z * d.z) / r; if (v > m) { m = v; b = i; } } return b; };

/* 단추 */
TEXT.forEach((x, i) => { $('#map').append(el('button', { type: 'button', textContent: x.tag, onclick: () => visit(i) })); $('#tags').append(el('button', { type: 'button', textContent: x.tag, tabIndex: -1, onclick: () => visit(i) })); });
const first = async (t) => { if (mode !== 'intro') return; canvas.focus({ preventScroll: true }); await home(); if (t) tour(); };
$('#enter').onclick = () => first(false); $('#tour0').onclick = () => first(true); $('#auto').onclick = tour; $('#over').onclick = () => (mode === 'over' ? home() : over());
$('#prev').onclick = () => (where < 0 ? visit(4) : where === 0 ? home() : visit(where - 1)); $('#next').onclick = () => (where === 4 ? home() : visit(where + 1));
$('#nback').onclick = back; $('#nhang').onclick = () => hang(near); $('#np').onclick = () => hop(-1); $('#nn').onclick = () => hop(1); $('#help').onclick = () => $('#how').showModal();
$('#full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
let forRoom = false; const openPick = (r) => { forRoom = r; $('#pp').textContent = r ? '고른 그림이 이 방으로 찾아옵니다.' : '고른 그림이 당신 앞으로 옵니다.'; $('#pick').showModal(); if (!$('#grid').children.length) $('#grid').append(...pics.map((p) => { const b = el('button', { type: 'button', ariaLabel: caption(p.w), title: caption(p.w), onclick: () => { $('#pick').close(); forRoom ? hang(p) : come(p); } }, el('img', { src: `img/m/${p.w.id}.webp`, alt: '', loading: 'lazy' })); b.style.aspectRatio = p.w.r; return b; })); };
$('#all').onclick = () => openPick(where === 4 && mode === 'walk'); document.querySelectorAll('dialog').forEach((d) => { d.querySelector('[data-x]').onclick = () => d.close(); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); });

/* 매 장면 */
const size = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = slim() ? 72 : 56; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
const S0 = { p: V(0, 0, 0), q: new T.Quaternion() }, mat = new T.Matrix4(), sc = V(1, 1, 1), nor = V(0, 0, 0), tagAt = TEXT.map((_, i) => dir(i).multiplyScalar(R - .4).setY(4.95)), tagOver = TEXT.map((_, i) => loc(i, 0, 5, 5)), pr = V(0, 0, 0);
let last = 0; const frame = (ms) => { const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; time += dt; for (const j of [...jobs]) if (j()) jobs.delete(j); if (!calm) turn += dt * .022;
  if (mode === 'walk') { const f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) + walkDir + wheel * .7, s = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0); me.yaw += ((keys.has('arrowleft') ? 1 : 0) - (keys.has('arrowright') ? 1 : 0)) * dt * 1.5; wheel *= Math.exp(-dt * 5);
    const g = V(-Math.sin(me.yaw) * f + Math.cos(me.yaw) * s, 0, -Math.cos(me.yaw) * f - Math.sin(me.yaw) * s).multiplyScalar(2.9); me.v.lerp(g, 1 - Math.exp(-dt * 7)); const a = me.p.clone(); a.x += me.v.x * dt; if (inside(a) || !inside(me.p)) me.p.x = a.x; a.copy(me.p); a.z += me.v.z * dt; if (inside(a) || !inside(me.p)) me.p.z = a.z;
    const k = 1 - Math.exp(-dt * 11); look.p.lerp(me.p, k); look.q.slerp(qOf(me.yaw, me.pitch), k); const r = region(); if (r !== where) { where = r; if (r >= 0) W.warm(r); info(); } }
  if (mode === 'load' || mode === 'intro') { const a = time * .035; look.p.set(Math.sin(a) * 1.5, 1.5, Math.cos(a) * 1.5 + (slim() ? 1 : 2.4)); const t = V(slim() ? 0 : -3.4, 9.4, slim() ? -3.4 : -4.4), m = aim(look.p, t); look.q.copy(qOf(m.yaw, m.pitch)); }
  cam.position.copy(look.p); cam.quaternion.copy(look.q); cam.updateMatrixWorld();
  face = ease((cam.position.y - 12) / 22);
  for (const p of pics) { const f = p.free || seat(p.i, S0), s = p.free ? f.s : 1; p.s = s; p.mesh.position.copy(f.p); p.mesh.quaternion.copy(f.q); p.mesh.scale.set(p.W * s, p.H * s, 1); p.mir.position.copy(f.p); p.mir.quaternion.copy(f.q); p.mir.scale.copy(p.mesh.scale); nor.set(0, 0, 1).applyQuaternion(f.q).multiplyScalar(-.022 * s); sc.set(p.W * s, p.H * s, .04 * s); mat.compose(nor.add(f.p), f.q, sc); backs.setMatrixAt(p.i, mat); backs2.setMatrixAt(p.i, mat); } W.mirror.visible = ghost.visible = cam.position.y < 6; backs.instanceMatrix.needsUpdate = backs2.instanceMatrix.needsUpdate = true;
  const T0 = mode === 'over' ? tagOver : tagAt, show = mode === 'over' || (mode === 'walk' && where < 0); [...$('#tags').children].forEach((b, i) => { pr.copy(T0[i]).project(cam); const ok = show && pr.z < 1 && Math.abs(pr.x) < .96 && pr.y < (slim() ? .6 : .76) && pr.y > -.62; b.style.visibility = ok ? '' : 'hidden'; if (ok) b.style.transform = `translate(${((pr.x + 1) / 2) * innerWidth}px,${((1 - pr.y) / 2) * innerHeight}px) translate(-50%,-50%)`; });
  renderer.render(scene, cam); };

/* 열기 */
set('load');
try { W = await build(scene, renderer, tick); } catch (e) { $('#load').textContent = '전시장을 불러오지 못했습니다. 새로고침해 주세요.'; throw e; }
await Promise.all(pics.map((p) => tex(p, 'm').catch(() => {}).then(tick)));
renderer.setAnimationLoop(frame); set('intro');
window.hall = { visit, home, over, come, hang, pics, byId, lit, me, W, cam, tour, get mode() { return mode; }, get where() { return where; }, get time() { return time; }, info: () => renderer.info.render };
const h = +location.hash.slice(1); if (h >= 1 && h <= 5) { place(homeView()); look.p.copy(me.p); visit(h - 1); }
for (let i = 0; i < 4; i++) setTimeout(() => W.warm(i), 2500 + i * 900);
