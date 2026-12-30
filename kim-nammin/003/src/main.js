/* 여행: 그림 앞에 머물고, 그림 속을 지나 다음으로 간다. 손을 대면 자유롭게 떠다닌다 */
import * as T from 'three';
import { STOPS, WORLDS, END, pathX, worldAt } from './stops.js';
import { U, buildWorld } from './world.js';
import { buildWorks } from './works.js';
import { sound } from './sound.js';

const $ = (s, r = document) => r.querySelector(s), body = document.body, cv = $('#gl'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, arg = new URLSearchParams(location.search);
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, meta = (w) => [w.y || w.o, w.s, w.m].filter(Boolean).join(', '), N = STOPS.length;

/* 목록과 크게 보기는 3D가 없어도 된다 */
const view = $('#view'), list = $('#list'); let jump = null;
const big = (i) => { const { w } = STOPS[i]; view.classList.toggle('light', !!w.fan); const im = $('img', view); im.src = `img/${w.id}.webp`; im.alt = w.a; $('h2', view).textContent = w.t; $('.cap__m', view).textContent = meta(w); $('.cap__d', view).textContent = w.d; view.showModal(); $('h2', view).focus({ preventScroll: true }); };
STOPS.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<img src="img/${s.id}-s.webp" alt="" loading="lazy">${s.w.t}<span>${WORLDS[s.world].n}</span>`; b.addEventListener('click', () => { list.close(); jump ? jump(i) : big(i); }); $('#listB').append(b); });
[view, list].forEach((d) => $('[data-close]', d).addEventListener('click', () => d.close())); $('#bList').addEventListener('click', () => list.showModal());

let gl; try { gl = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); } catch { gl = null; }
if (!gl) { $('#enter').disabled = false; $('#enter').textContent = '작품 목록 열기'; $('#enter').addEventListener('click', () => list.showModal()); $('.intro p').textContent = '이 기기에서는 3D 정원을 열 수 없어 작품을 목록으로 보여 드립니다.'; } else start();

function start() {
  T.ColorManagement.enabled = false; gl.outputColorSpace = T.LinearSRGBColorSpace;
  const Q = touch || innerWidth < 860 ? .42 : 1, scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 900), world = buildWorld(scene, Q), works = buildWorks(scene, Q < 1 ? 150 : 250), dist = {};
  let dpr = Math.min(devicePixelRatio || 1, Q < 1 ? 1.5 : 1.6), W, H, thin = 1;
  const V = () => new T.Vector3(), UP = new T.Vector3(0, 1, 0), P = STOPS.map(V);   /* P: 그림 앞에 서는 자리 */
  let segs = [];
  const size = () => { W = innerWidth; H = innerHeight; gl.setPixelRatio(dpr); gl.setSize(W, H, false); cam.aspect = W / H; const phone = W < 861, free = Math.max(170, H - 376); /* 휴대전화: 머리와 글 사이에 남는 높이 */ phone ? cam.setViewOffset(W, H, 0, H / 2 - 66 - free / 2, W, H) : cam.clearViewOffset(); cam.updateProjectionMatrix(); U.dpr.value = dpr; U.proj.value = H * dpr / 2 / Math.tan(cam.fov * Math.PI / 360);
    const t = Math.tan(25 * Math.PI / 180); STOPS.forEach((s, i) => { const room = phone ? .92 : cl(1 - 2 * (Math.min(320, W * .24) + W * .036 + 34) / W, .34, .8); dist[s.id] = Math.max(s.H / (2 * t * (phone ? Math.min(.58, free / H) : .68)), s.W / (2 * t * cam.aspect * room)); P[i].copy(s.c).addScaledVector(s.n, dist[s.id]); }); route(); };
  function route() {
    segs = STOPS.map((s, i) => { const pts = []; if (!i) pts.push(P[0].clone().addScaledVector(s.n, 40).add(new T.Vector3(-9, 13, 0)), P[0].clone().addScaledVector(s.n, 16).add(new T.Vector3(-1, 4, 0)), P[0].clone());
      else { const a = STOPS[i - 1], right = new T.Vector3(a.n.z, 0, -a.n.x), by = a.side * a.W * .85; pts.push(P[i - 1].clone(), a.c.clone().addScaledVector(a.n, dist[a.id] * .42).addScaledVector(right, by * .55), a.c.clone().addScaledVector(right, by), a.c.clone().addScaledVector(a.n, -7).addScaledVector(right, by * .8).add(new T.Vector3(0, 1.4, 0)), P[i].clone().lerp(a.c, .34).add(new T.Vector3(0, i % 2 ? 2.6 : .4, 0)), P[i].clone()); }
      let c = new T.CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = 120;
      /* 꺾이는 곳이 없도록 길을 둥글게 편다 */
      if (i) { let p = c.getSpacedPoints(96); for (let k = 0; k < 120; k++) p = p.map((v, j) => (j && j < 96 ? v.clone().multiplyScalar(2).add(p[j - 1]).add(p[j + 1]).multiplyScalar(.25) : v)); c = new T.CatmullRomCurve3(p, false, 'centripetal'); c.arcLengthDivisions = 240; } return c; });
    const z = STOPS[N - 1]; segs.push(new T.CatmullRomCurve3([P[N - 1].clone(), z.c.clone().addScaledVector(z.n, 3), z.c.clone().addScaledVector(z.n, -8).add(new T.Vector3(0, 6, 0)), z.c.clone().addScaledVector(z.n, -20).add(new T.Vector3(0, 26, 0))], false, 'centripetal'));
  }
  addEventListener('resize', size); size();

  /* 상태 */
  let mode = 'intro', at = 0, t = 0, dur = 1, playing = !calm, cut = false, yaw = 0, pitch = 0, idle = 9, wk = -1, fov = 50, shown = -1, freeAt = -1, yaw0 = 0, pitch0 = 0, rest = 0;
  const q = new T.Quaternion(), q0 = new T.Quaternion(), qa = new T.Quaternion(), to = new T.Quaternion(), M = new T.Matrix4(), a = V(), b = V(), d = V(), vel = V(), off = V(), e = new T.Euler(0, 0, 0, 'YXZ'), key = {}, joy = { x: 0, y: 0 };
  const cap = $('#cap'), wt = $('#world'), ticks = $('#ticks'), bPlay = $('#bPlay'); STOPS.forEach((s, i) => { const x = document.createElement('s'); if (i && STOPS[i - 1].world !== s.world) x.className = 'gap'; ticks.append(x); });
  const caption = (i) => { if (i === shown) return; shown = i; cap.classList.toggle('on', i >= 0); cap.inert = i < 0; if (i < 0) return; const { w } = STOPS[i]; $('h2', cap).textContent = w.t; $('.cap__m', cap).textContent = meta(w); $('.cap__d', cap).textContent = w.d; }; cap.inert = true;
  const stay = (i) => 5.5 + STOPS[i].w.d.length * .055, face = (from, to, out) => out.setFromRotationMatrix(M.lookAt(from, to, UP));
  const label = () => { bPlay.textContent = mode === 'free' ? '이어서 여행하기' : playing ? '멈춤' : '여행하기'; body.classList.toggle('is-free', mode === 'free'); };
  /* 떠날 때의 눈길과, 그림 앞에서 조금 움직여 있던 만큼을 적어 두고 거기서부터 잇는다 */
  const yawOf = (v) => Math.atan2(-v.x, -v.z), pitchOf = (v) => Math.asin(cl(v.y, -1, 1)), turn = (x) => Math.atan2(Math.sin(x), Math.cos(x)), gaze = (v) => { yaw0 = yawOf(v); pitch0 = pitchOf(v); };
  const go = (i, from = 0) => { off.set(0, 0, 0); if (i) { if (mode === 'dwell' && !from) off.copy(cam.position).sub(P[i - 1]); gaze(a.subVectors(STOPS[i - 1].c, P[i - 1]).normalize()); } at = i; mode = 'move'; t = from; dur = i === 0 ? 9 : i === N ? 10 : cl(segs[i].getLength() / 4.6, STOPS[i - 1].side ? 9.5 : 8, 12); q0.copy(q); caption(-1); label(); };
  const fade = (fn) => { if (cut) return; cut = true; $('.veil').classList.add('on'); caption(-1); setTimeout(() => { fn(); $('.veil').classList.remove('on'); cut = false; }, calm ? 60 : 720); };
  const fill = (i) => [...ticks.children].forEach((x, j) => x.style.setProperty('--p', j < i ? 1 : 0));
  const land = (i) => { fill(i); at = i; mode = 'dwell'; t = rest = 0; cam.position.copy(P[i]); face(P[i], STOPS[i].c, q); yaw = pitch = 0; caption(i); label(); };
  jump = (i) => { i = (i + N) % N; if (body.classList.contains('is-intro')) enter(false); fade(() => { $('#last').classList.remove('on'); if (calm) return land(i); go(i, .5); segs[i].getPointAt(ease(.5), cam.position); aim(i, .5, q); q0.copy(q); yaw = pitch = 0; fill(i); }); };
  const ease = (x) => x * x * (3 - 2 * x) * .7 + (.5 - .5 * Math.cos(Math.PI * x)) * .3;
  /* 가는 동안의 눈길: 앞 그림에서 다음 그림으로 길 내내 천천히 돌린다. 마지막 하늘길에서만 길을 따라 본다 */
  const aim = (i, x, out) => { if (i && i < N) { b.subVectors(STOPS[i].c, cam.position).normalize(); const k = cl((x - .05) / .83, 0, 1), f = k * k * k * (k * (k * 6 - 15) + 10); e.set(pitch0 + (pitchOf(b) - pitch0) * f, yaw0 + turn(yawOf(b) - yaw0) * f, 0); return out.setFromEuler(e); }
     const c = segs[i], u = ease(x); c.getTangentAt(Math.min(.999, u), a); a.y *= .5; a.normalize(); if (i < N) a.subVectors(STOPS[i].c, cam.position).normalize(); d.copy(cam.position).add(a); return face(cam.position, d, out); };

  const enter = (snd) => { body.classList.remove('is-intro'); if (snd) setSound(true); cv.focus({ preventScroll: true }); if (calm) land(0); else go(0); wk = -2; };
  const setSound = (v) => { sound.set(v); $('#bSound').textContent = v ? '소리 끄기' : '소리 켜기'; $('#bSound').setAttribute('aria-pressed', v); }; $('#bSound').addEventListener('click', () => setSound(!sound.on));
  $('#enter').addEventListener('click', () => enter(false)); $('#enterS').addEventListener('click', () => enter(true));
  $('#bNext').addEventListener('click', () => { if (mode === 'free') return resume(1); if (mode === 'dwell' && !calm && at < N - 1) { playing = true; go(at + 1); } else jump(at >= N - 1 ? 0 : at + 1); });
  $('#bPrev').addEventListener('click', () => jump(at - 1)); $('#bBig').addEventListener('click', () => big(shown));
  bPlay.addEventListener('click', () => { if (mode === 'free') return resume(0); playing = !playing; label(); });
  /* 떠다니다가 가까운 앞쪽 그림으로 돌아간다 */
  function resume() { let i = STOPS.findIndex((s) => s.c.z < cam.position.z - 5); if (i < 0) return jump(0); playing = true; if (calm) return fade(() => land(i)); const c = segs[i]; segs[i] = new T.CatmullRomCurve3([cam.position.clone(), cam.position.clone().lerp(P[i], .5).add(new T.Vector3(0, 1.5, 0)), P[i].clone()], false, 'centripetal'); const back = i; go(i); off.set(0, 0, 0); gaze(d.set(0, 0, -1).applyQuaternion(q)); b.subVectors(STOPS[i].c, P[i]).normalize(); dur = Math.max(cl(segs[i].getLength() / 5, 4, 12), 3 + Math.abs(turn(yawOf(b) - yaw0)) * 3); restore = () => { segs[back] = c; }; }
  let restore = null;
  const free = () => { if (mode === 'free' || mode === 'intro' || cut) return; mode = 'free'; e.setFromQuaternion(cam.quaternion); e.z = 0; yaw = pitch = 0; vel.set(0, 0, 0); if (restore) { restore(); restore = null; } $('#last').classList.remove('on'); caption(-1); label(); };

  /* 손 */
  let drag = null, moved = 0; const ray = new T.Raycaster(), m2 = new T.Vector2();
  const pick = (ev) => { m2.set(ev.clientX / W * 2 - 1, 1 - ev.clientY / H * 2); ray.setFromCamera(m2, cam); const hit = ray.intersectObjects(works.list.filter((o) => o.u.photo.value > .6).map((o) => o.m), false)[0]; return hit ? hit.object.userData.i : -1; };
  cv.addEventListener('pointerdown', (ev) => { drag = { x: ev.clientX, y: ev.clientY }; moved = 0; cv.setPointerCapture(ev.pointerId); });
  cv.addEventListener('pointermove', (ev) => { if (!drag) { if (ev.pointerType === 'mouse') cv.classList.toggle('on', pick(ev) >= 0); return; } const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; drag.x = ev.clientX; drag.y = ev.clientY; moved += Math.abs(dx) + Math.abs(dy); if (mode === 'free') { e.y += dx * .0032; e.x = cl(e.x + dy * .0028, -1.2, 1.2); } else { yaw = cl(yaw + dx * .0032, -2.6, 2.6); pitch = cl(pitch + dy * .0028, -.9, .9); } idle = 0; });
  cv.addEventListener('pointerup', (ev) => { if (drag && moved < 7) { const i = pick(ev); if (i >= 0) big(i); } drag = null; }); cv.addEventListener('pointercancel', () => { drag = null; });
  const MOVE = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyE: 'u', KeyQ: 'd' };
  addEventListener('keydown', (ev) => { if ($('dialog[open]') || ev.metaKey || ev.ctrlKey || ev.altKey) return; const k = MOVE[ev.code]; if (k) { ev.preventDefault(); if (!key[k]) { key[k] = 1; free(); } } if (ev.code === 'Space' && ev.target === cv) { ev.preventDefault(); if (mode !== 'intro') bPlay.click(); } }); addEventListener('keyup', (ev) => { const k = MOVE[ev.code]; if (k) key[k] = 0; }); addEventListener('blur', () => { for (const k in key) key[k] = 0; });
  cv.addEventListener('wheel', (ev) => { ev.preventDefault(); if (mode === 'intro') return; free(); if (mode === 'free') { d.set(0, 0, -1).applyQuaternion(cam.quaternion); vel.addScaledVector(d, cl(-ev.deltaY, -90, 90) * .035); } }, { passive: false });
  const jo = $('#joy'), jk = jo.firstElementChild, jm = (ev) => { const r = jo.getBoundingClientRect(); let x = (ev.clientX - r.left) / r.width * 2 - 1, y = (ev.clientY - r.top) / r.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; jk.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; }; jo.addEventListener('pointerdown', (ev) => { jo.setPointerCapture(ev.pointerId); jm(ev); }); jo.addEventListener('pointermove', (ev) => { if (jo.hasPointerCapture(ev.pointerId)) jm(ev); }); ['pointerup', 'pointercancel'].forEach((n) => jo.addEventListener(n, () => { joy.x = joy.y = 0; jk.style.transform = ''; }));
  /* 자판이 없는 기기에서는 단추로 자유 이동을 켠다 */
  if (touch || navigator.maxTouchPoints > 0 || innerWidth < 861) { const f = document.createElement('button'); f.type = 'button'; f.textContent = '떠다니기'; f.addEventListener('click', () => (mode === 'free' ? resume() : free())); $('.bar__b').append(f); }

  /* 한 장면 */
  let last = 0, slow = 0, count = 0; const intro = new T.Vector3();
  function frame(now) {
    const raw = Math.min(100, now - (last || now)), dt = raw / 1000; last = now; const stop = !!$('dialog[open]'); if (stop) return; if (!calm) U.time.value += dt; const time = U.time.value;
    if (mode === 'intro') { segs[0].getPointAt(0, intro); cam.position.set(intro.x + Math.sin(time * .1) * 2.5, intro.y - 7 + Math.sin(time * .17) * .5, intro.z); d.copy(STOPS[0].c).add(a.set(-3, 3.4, 0)); face(cam.position, d, q); }
    else if (mode === 'dwell') { rest += dt; if (playing && !drag && !cut) t += dt; const T0 = stay(at); ticks.children[at].style.setProperty('--p', cl(t / T0, 0, 1)); cam.position.copy(P[at]); if (!calm) cam.position.addScaledVector(STOPS[at].n, -Math.min(1, t / T0) * dist[STOPS[at].id] * .05).add(a.set(Math.sin(time * .5) * .06, Math.sin(time * .7) * .05, 0).multiplyScalar(ss(0, 3, rest))); face(cam.position, STOPS[at].c, q); if (t >= T0) go(at + 1); }
    else if (mode === 'move') { if ((playing || at === 0) && !cut) t = Math.min(1, t + dt / dur); segs[at].getPointAt(ease(t), cam.position); cam.position.addScaledVector(off, 1 - ss(0, .2, t));
      aim(at, t, to); q.copy(q0).slerp(to, ss(0, .2, t)); /* 목표(to)를 q와 따로 둔다. 같은 변수를 쓰면 도착할 때까지 고개가 돌지 않는다 */ $('#last').classList.toggle('on', at === N && t > .34); if (at < N && t > .93) caption(at); if (t >= 1) { if (restore) { restore(); restore = null; } if (at === N) { mode = 'end'; fade(() => { $('#last').classList.remove('on'); fill(0); go(0); segs[0].getPointAt(0, cam.position); aim(0, 0, q); q0.copy(q); }); } else { mode = 'dwell'; t = rest = 0; fill(at); caption(at); label(); } } }
    else if (mode === 'free') { e.y -= joy.x * dt * 1.1; q.setFromEuler(e); d.set((key.r || 0) - (key.l || 0), (key.u || 0) - (key.d || 0), (key.b || 0) - (key.f || 0) + joy.y); if (d.lengthSq() > 0) vel.addScaledVector(d.applyQuaternion(q), dt * 26); vel.multiplyScalar(Math.exp(-dt * 2.4)); const c = cam.position.addScaledVector(vel, dt), px = pathX(c.z); c.x = cl(c.x, px - 44, px + 44); c.y = cl(c.y, 1.4, 24); c.z = cl(c.z, END + 8, 62);
      let n = -1; works.list.forEach((o, i) => { if (o.u.form.value > .95 && o.face < 1.7 && o.s) { a.subVectors(o.s.c, c).normalize(); b.set(0, 0, -1).applyQuaternion(q); if (a.dot(b) > .82) n = i; } }); if (n !== freeAt) { freeAt = n; caption(n); } if (n >= 0) at = n; }
    idle += dt; if (!drag && mode !== 'free' && idle > 2.4) { const k = Math.exp(-dt * 1.3); yaw *= k; pitch *= k; } cam.quaternion.copy(q); if (yaw || pitch) { e.set(pitch, yaw, 0); cam.quaternion.multiply(qa.setFromEuler(e)); if (mode === 'free') e.setFromQuaternion(q); }
    const mv = mode === 'move' ? Math.sin(Math.PI * t) : mode === 'free' ? Math.min(1, vel.length() / 11) : 0, f = 50 + mv * 9; if (Math.abs(f - fov) > .02) { fov += (f - fov) * Math.min(1, dt * 4); cam.fov = fov; cam.updateProjectionMatrix(); U.proj.value = H * dpr / 2 / Math.tan(fov * Math.PI / 360); }
    let near = 99; works.list.forEach((o) => { if (o.face < 4) near = Math.min(near, cam.position.distanceTo(o.s.c)); }); U.focus.value += ((near > 60 ? 16 : Math.max(7, near)) - U.focus.value) * Math.min(1, dt * 2.2);
    /* 글이 떠 있는 동안 그 둘레의 점을 비운다 */
    const box = mode === 'intro' ? $('#intro') : shown >= 0 ? cap : null, end = $('#last').classList.contains('on'); if (box) { const o = box.getBoundingClientRect(); U.quiet.value.set((o.left + o.right) / W - 1, 1 - (o.top + o.bottom) / H, o.width / W, o.height / H); } if (end) U.quiet.value.set(0, 0, .2, .12); U.hush.value += ((box || end ? 1 : 0) - U.hush.value) * Math.min(1, dt * 3.5);
    U.cam.value.copy(cam.position); works.update(cam.position, dist);
    const k = worldAt(cam.position.z - 6); if (k !== wk) { const first = wk === -1; wk = k; sound.world(k); if (!first || mode !== 'intro') { wt.textContent = WORLDS[k].n; if (!cut && mode !== 'dwell') { wt.classList.add('on'); clearTimeout(wt.t); wt.t = setTimeout(() => wt.classList.remove('on'), 2600); } } } if (mode === 'dwell' || (mode === 'move' && at === N)) wt.classList.remove('on');
    gl.render(scene, cam);
    /* 느린 기기에서는 해상도와 땅의 점을 줄인다 */
    if (raw > 24) slow++; if (++count === 90) { if (slow > 55 && (dpr > .9 || thin > .45)) { if (dpr > .9) { dpr = Math.max(.9, dpr * .82); size(); } else { thin *= .75; world.thin(thin); } } slow = count = 0; }
  }
  works.list[0].load(); works.list[1].load();
  gl.compileAsync(scene, cam).catch(() => {}).then(() => { gl.setAnimationLoop(frame); body.classList.add('is-ready'); $('#enter').disabled = false; $('#enter').textContent = '들어가기'; $('#enterS').hidden = false; if (arg.has('stop')) { enter(false); const i = cl(+arg.get('stop') || 0, 0, arg.has('t') ? N : N - 1); arg.has('t') ? (go(i, 0), segs[i].getPointAt(ease(+arg.get('t')), cam.position), t = +arg.get('t'), aim(i, t, q), q0.copy(q), playing = false, label()) : land(i); } });
  cv.addEventListener('webglcontextlost', () => { location.reload(); });
  window.GARDEN = { info: () => ({ mode, at, t: +t.toFixed(2), dpr: +dpr.toFixed(2), thin, calls: gl.info.render.calls, points: gl.info.render.points, z: +cam.position.z.toFixed(1), y: +cam.position.y.toFixed(1), world: wk }) };
}
