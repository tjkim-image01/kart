import * as T from 'three';
import D from './data.js';
import S from './stories.js';
import { HW, D0, D1, T0, T1, BAY, N, EYE, TW, U, dayAt, bay, clamp, mix, smooth, spots, years, people, build } from './world.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in n ? (n[k] = v) : n.setAttribute(k, v); n.append(...kids.filter((k) => k != null)); return n; };

await Promise.race([document.fonts.load('400 40px "Maru Buri"', '대한민국 2027').catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
const canvas = $('#scene'), renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .06, 160);
scene.background = new T.Color('#07110e'); const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), { mark } = build(scene);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('#load').hidden = false; $('#load p').textContent = '그래픽 연결이 끊겼습니다. 페이지를 새로 열어 주세요.'; });

/* 상태. x는 좌우, d는 걸어온 거리. yaw 0은 안쪽, +는 오른쪽 */
const me = { x: 0, d: .4, yaw: 0, pitch: 0, vx: 0, vd: 0 }, keys = new Set(), hold = { f: 0 };
let mode = 'intro', auto = false, fly = null, sel = null, reached = 0, zoom = 1, panX = 0, panY = 0, zT = 1, pxT = 0, pyT = 0, wheel = 0, time = 0, nowK = -1, fired = false, dayGo = 0;
const V = (x, y, d) => new T.Vector3(x, y, -d), up = new T.Vector3(0, 1, 0), mat = new T.Matrix4(), aim = (a, b) => new T.Quaternion().setFromRotationMatrix(mat.lookAt(a, b, up));
const look = (p, yaw, pitch) => aim(p, V(p.x + Math.sin(yaw) * Math.cos(pitch), p.y + Math.sin(pitch), -p.z + Math.cos(yaw) * Math.cos(pitch)));
const stand = () => { const p = V(me.x, EYE, me.d); return { p, q: look(p, me.yaw, me.pitch) }; };
const intro = () => { const p = V(Math.sin(time * .16) * .35, 2.35, 1.2 + (1 - Math.exp(-time * .12)) * 2.4); return { p, q: aim(p, cam.aspect < 1 ? V(0, -1.6, 30) : V(-8.4, .9, 30)) }; };
const front = (s, z = 1) => { const f = Math.tan(T.MathUtils.degToRad(cam.fov / 2)), wide = innerWidth > 820, need = Math.min(8, Math.max(s.H / 2 / f / (wide ? .72 : .5), s.W / 2 / (f * cam.aspect) / (wide ? .8 : .9)) / z), dn = (wide ? .08 : .16) * s.H / z, dd = panX * s.W * s.side, p = V(s.side * (HW - .1 - need), s.y - dn + panY * s.H, s.d + dd); return { p, q: aim(p, V(s.side * HW, p.y, s.d + dd)) }; };
// 상 가까이에서는 양쪽 통로로만 걷는다
const aisle = (d) => 2.35 * smooth(T0 - 3.6, T0 - 1, d) * (1 - smooth(T1 + 1.9, T1 + 3.4, d));
const pose = (k) => { const side = me.x < -.5 ? -1 : 1; const slim = cam.aspect < .8; me.x = side * (slim ? 2.6 : 3.5); me.d = bay(k) - (slim ? (k === 14 ? 6 : 4.2) : k === 14 ? 3.4 : 3); me.yaw = -side * (slim ? (k === 14 ? .27 : .46) : k === 14 ? .42 : .46); me.pitch = -.1; me.vx = me.vd = 0; };

/* 이동 */
const go = (target, then, sec) => { const p0 = cam.position.clone(), q0 = cam.quaternion.clone(), e = target(), dist = p0.distanceTo(e.p); if (calm) { fly = { t: 1, sec: 1, target, p0, q0, then }; return; } fly = { t: 0, sec: sec ?? clamp(.8 + dist * .07, .8, 3.2), target, p0, q0, then, hop: dist > 7 ? 1 : 0 }; };
const stepFly = (dt) => { fly.t = Math.min(1, fly.t + dt / fly.sec); const k = smooth(0, 1, fly.t), e = fly.target(); cam.position.lerpVectors(fly.p0, e.p, k); if (fly.hop) cam.position.y = Math.max(cam.position.y, mix(fly.p0.y, e.p.y, k) + Math.sin(k * Math.PI) * 1.5); cam.quaternion.slerpQuaternions(fly.q0, e.q, smooth(0, 1, k)); if (fly.t >= 1) { const f = fly; fly = null; f.then?.(); } };
const set = (m) => { mode = m; body.dataset.mode = m; };
const stopAuto = () => { if (!auto) return; auto = false; $('#auto').textContent = '자동 관람'; $('#auto').setAttribute('aria-pressed', false); };
const unname = () => { if (hold.name) { hold.name = ''; nowK = -1; } };
const toYear = (k) => { stopAuto(); unname(); if (sel) drop(); mark.visible = false; pose(k); set('walk'); go(stand); };
const begin = (tourist) => { reached = 0; time = Math.max(time, 1); me.x = cam.aspect < .8 ? 2.6 : 3.4; me.d = 3.4; me.yaw = cam.aspect < .8 ? -.42 : -.34; me.pitch = 0; set('walk'); go(stand, tourist ? tour : null, 2.6); canvas.focus({ preventScroll: true }); };
const tour = () => { if (auto) return stopAuto(); if (me.d > T1 - 4) { me.d = 3.6; go(stand); } auto = true; $('#auto').textContent = '자동 관람 멈춤'; $('#auto').setAttribute('aria-pressed', true); };

/* 2027년 불: 끝에서 돌아보면 전시장 전체가 밝아진다 */
const fire = () => { if (fired) return; stopAuto(); fired = true; reached = D1; $('#fire').hidden = true; me.x = 0; me.d = T1 + 5.6; me.yaw = Math.PI; me.pitch = .06;
  const back = () => { const p = V(0, 2.5, T1 + 6.2); return { p, q: aim(p, V(0, 2.7, 20)) }; };
  setTimeout(() => go(back, () => { dayGo = 1; setTimeout(() => { nowK = -1; $('#visit').hidden = false; }, calm ? 0 : 2600); }, 3.4), calm ? 0 : 1300); hold.view = back; };

/* 그림 받기: 가까운 것부터 여섯 장씩 */
const loader = new T.TextureLoader(), waiting = new Set(spots); let busy = 0;
const get = (url) => loader.loadAsync(url).then((t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; });
const put = (s, t) => { const u = s.mesh.material.uniforms; u.map.value = t; u.has.value = t ? 1 : 0; u.tint.value.set(t ? '#fff' : s.w.c); u.tintDay.value.copy(u.tint.value); };
const feed = () => { while (busy < 6 && waiting.size) { let best = null, m = 1e9; for (const p of waiting) { const e = Math.abs(p.d - me.d - 3); if (e < m) { m = e; best = p; } } waiting.delete(best); busy++; const p = best; get(`img/m/${p.w.id}.webp`).then((t) => { p.map = t; if (!p.large) put(p, t); }).catch(() => {}).finally(() => { busy--; feed(); }); } };

/* 한 점 앞으로 */
const small = (s) => { if (s.large) { put(s, s.map); s.large.dispose(); s.large = null; } };
const pick = (s) => { stopAuto(); unname(); mark.visible = false; const from = sel; sel = s; zoom = zT = 1; panX = panY = pxT = pyT = 0; reached = Math.max(reached, s.d - 2); set('close'); go(() => front(s)); if (from && from !== s) small(from); hold.view = null;
  $('#cT').textContent = s.w.v ? s.w.who : s.w.t; $('#cM').textContent = s.w.v ? (s.w.t ? `2022년 온라인전 ‘${s.w.t}’의 대표 그림` : '2022년 온라인전의 대표 그림') : [s.w.who, s.w.m].filter(Boolean).join(', '); $('#cS').textContent = s.w.s || ''; const l = $('#cL'); l.hidden = !s.w.v; if (s.w.v) l.href = `https://www.youtube.com/watch?v=${s.w.v}`;
  if (!s.w.v) get(`img/l/${s.w.id}.webp`).then((t) => { if (sel !== s) return t.dispose(); s.large = t; put(s, t); }).catch(() => {}); };
const drop = () => { const s = sel; sel = null; small(s); me.d = clamp(s.d, 1, D1 - 3); me.x = s.side * Math.max(3, aisle(s.d) + .3); me.yaw = s.side * 1.2; me.pitch = s.y > 5 ? .5 : s.y > 3 ? .28 : 0; me.vx = me.vd = 0; };
const leave = () => { drop(); set('walk'); go(stand); };
const next = (d) => pick(spots[(sel.i + d + spots.length) % spots.length]);
const zoomTo = (z) => { zT = clamp(z, 1, 6); if (zT === 1) pxT = pyT = 0; };

/* 입력 */
let down = null; const ray = new T.Raycaster(), ptr = new T.Vector2(), pts = new Map(); let pinch = 0; const targets = [...spots.map((s) => s.mesh), ...years.flatMap((y) => y.meshes)];
const hit = (x, y) => { ptr.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ptr, cam); return ray.intersectObjects(targets, false)[0]?.object.userData; };
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); down = { m: 0 }; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
canvas.addEventListener('pointermove', (e) => { if (!pts.has(e.pointerId)) { if (!touch && mode !== 'intro' && !fly) hover(e); return; } const o = pts.get(e.pointerId), dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (mode === 'close') zoomTo((zT * d) / pinch); pinch = d; down.m = 99; return; }
  down.m += Math.abs(dx) + Math.abs(dy); const k = 2.1 / innerHeight;
  if (mode === 'walk' && !fly) { stopAuto(); settle(); me.yaw -= dx * k * 1.15; me.pitch = clamp(me.pitch + dy * k * .9, -.9, 1.1); } else if (mode === 'close' && zT > 1) { pxT = clamp(pxT - (dx / innerHeight) * 1.5 / zT, -.5, .5); pyT = clamp(pyT + (dy / innerHeight) * 1.3 / zT, -.5, .5); } });
const lift = (e) => { pts.delete(e.pointerId); if (!down || pts.size) return; const tap = down.m < 7; down = null; if (!tap || fly || e.type === 'pointercancel' || mode === 'intro') return; const o = hit(e.clientX, e.clientY); if (!o) return; if (mode === 'close') return o.spot === sel ? zoomTo(zT > 1 ? 1 : 2.4) : o.spot && pick(o.spot); o.spot ? pick(o.spot) : o.year === 14 ? (fired ? 0 : fire()) : record(o.year); };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
let hoverT = 0; const hover = (e) => { if (performance.now() - hoverT < 70) return; hoverT = performance.now(); canvas.style.cursor = hit(e.clientX, e.clientY) ? 'pointer' : 'grab'; };
canvas.addEventListener('wheel', (e) => { e.preventDefault(); const d = clamp(e.deltaY * (e.deltaMode ? 18 : 1), -160, 160); if (mode === 'walk' && !fly) { stopAuto(); settle(); wheel += d * .0046; } else if (mode === 'close') zoomTo(zT * Math.exp(-d * .003)); }, { passive: false });
addEventListener('keydown', (e) => { if ($('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.code; if (k === 'Escape') { mode === 'close' ? leave() : stopAuto(); return; }
  if (mode === 'close') { if (k === 'ArrowRight') next(1); else if (k === 'ArrowLeft') next(-1); else if (k === 'Equal') zoomTo(zT * 1.5); else if (k === 'Minus') zoomTo(zT / 1.5); return; }
  if (mode === 'walk' && /^(Arrow|Key[WASD]|Shift)/.test(k)) { if (/^Arrow/.test(k)) e.preventDefault(); keys.add(k); if (!/^Shift/.test(k)) { stopAuto(); settle(); } } });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); hold.f = 0; });
$$('[data-hold]').forEach((b) => { const v = Number(b.dataset.hold); b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); stopAuto(); settle(); hold.f = v; }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => b.addEventListener(t, () => { hold.f = 0; })); b.addEventListener('click', (e) => { if (!e.detail) wheel += v * 1.5; }); b.addEventListener('contextmenu', (e) => e.preventDefault()); });
// 연출용 시점(불 켠 뒤, 이름 앞)에서 걷기 시점으로 돌아온다
const settle = () => { if (!hold.view || fly) return; hold.view = null; unname(); mark.visible = false; go(stand, null, .9); };

/* 단추와 대화상자 */
$('#walkIn').onclick = () => begin(false); $('#tourIn').onclick = () => begin(true); $('#auto').onclick = () => { settle(); tour(); }; $('#fire').onclick = fire;
$('#cX').onclick = leave; $('#cP').onclick = () => next(-1); $('#cN').onclick = () => next(1); $('#cZ').onclick = () => zoomTo(zT > 1.2 ? 1 : 2.4);
const yl = $('#years'); years.forEach((y) => yl.append(el('button', { type: 'button', onclick: () => { hold.view = null; toYear(y.k); } }, String(y.y))));
const dlg = $('#dlg'), part = (t, ...k) => el('section', {}, el('h3', {}, t), ...k), link = (u, t) => el('a', { href: u, target: '_blank', rel: 'noopener' }, t);
const record = (k) => { stopAuto(); const r = years[k].room, s = S[r.y], fs = D.films.filter((f) => f.y === r.y), ps = D.press.filter((p) => p.d.startsWith(r.y));
  $('#dlgB').replaceChildren(el('h2', { id: 'dlgT' }, `${r.y}, ${s.h}`), el('p', {}, `${r.no} ${r.title}`), el('div', { className: 'read' }, ...[s.s, ...s.p].map((t) => el('p', {}, t))), ...(s.q ? [el('blockquote', {}, `“${s.q[0]}”`, el('footer', {}, s.q[1]))] : []),
    el('dl', {}, ...[['기간', r.date], ['장소', r.place], ['말씀', r.word], ['규모', r.scale], ['주관', r.host]].filter((x) => x[1]).map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))),
    ...(fs.length ? [part('전시장 영상', el('ul', {}, ...fs.map((f) => el('li', {}, link(`https://www.youtube.com/watch?v=${f.v}`, f.t), ` ${f.d}`))))] : []), ...(ps.length ? [part('그해의 기사', el('ul', {}, ...ps.map((p) => el('li', {}, link(p.u, p.t), ` ${p.w}`))))] : []), ...(r.people.length ? [part(`참여 작가 ${r.people.length}명`, el('p', {}, r.people.join(', ')))] : []));
  dlg.showModal(); dlg.scrollTop = 0; };
$('#rec').onclick = () => record(nowK); $('#help').onclick = () => { stopAuto(); $('#info').showModal(); };
const who = $('#who'), q = $('#q'), all = Object.keys(people);
const list = () => { const s = q.value.trim(), f = all.filter((n) => n.includes(s)); $('#qn').textContent = f.length ? `${f.length}명` : '찾는 이름이 없습니다. 명단이 남은 일곱 해의 작가만 적혀 있습니다.'; $('#ql').replaceChildren(...f.map((n) => el('button', { type: 'button', onclick: () => { who.close(); toName(n); } }, n))); };
const toName = (n) => { const o = people[n], ys = Object.keys(D.who[n]); stopAuto(); hold.name = n; $('#yN').textContent = '상보에서 찾은 이름'; $('#yT').textContent = n; $('#yL').textContent = `${ys.join(', ')}년 명단에 이름이 있습니다.`; ['#rec', '#fire', '#visit'].forEach((i) => { $(i).hidden = true; }); $('#auto').hidden = false; if (sel) drop(); set('walk'); me.x = o.side * 3; me.d = o.d; me.yaw = -o.side * Math.PI / 2; me.pitch = -.35; reached = Math.max(reached, o.d); mark.scale.set(n.length * .125 + .1, .17, 1); mark.position.copy(V(o.side * (TW + .055), o.y, o.d)); mark.rotation.y = o.side * Math.PI / 2; mark.visible = true; hold.view = () => { const p = V(o.side * (TW + (cam.aspect < .8 ? 1.15 : 1.25)), .92, o.d); return { p, q: aim(p, V(o.side * TW, o.y - (cam.aspect < .8 ? .12 : .1), o.d)) }; }; go(hold.view); };
$('#find').onclick = () => { stopAuto(); q.value = ''; list(); who.showModal(); if (!touch) q.focus(); }; q.oninput = list;
$$('dialog').forEach((d) => { $('.x', d).onclick = () => d.close(); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); d.addEventListener('close', () => canvas.focus({ preventScroll: true })); });

const show = (k) => { if (k === nowK) return; nowK = k; const y = years[k], r = y.room, end = !r; $('#yN').textContent = r ? `${r.y}, ${r.no}` : '2027, 제15회'; $('#yT').textContent = r ? S[r.y].h : fired ? '2027년, 전시장에서 만나요' : '다음 자리는 비어 있습니다'; $('#yL').textContent = r ? S[r.y].s : fired ? '열네 해의 그림이 한꺼번에 밝아졌습니다. 다음 그림이 걸릴 자리는 아직 비어 있습니다.' : '노란 의자와 켜지 않은 초, 비어 있는 캔버스가 2027년의 자리입니다. 열다섯 번째 불을 켜 주세요.';
  $('#rec').hidden = end; $('#fire').hidden = !end || fired; $('#visit').hidden = !(end && fired); $('#auto').hidden = end && !fired; [...yl.children].forEach((b, i) => (i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); if (yl.scrollWidth > yl.clientWidth) yl.scrollTo({ left: yl.children[k].offsetLeft - yl.clientWidth / 2 + 28, behavior: 'smooth' }); };

/* 매 프레임 */
const size = () => { cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < .8 ? 78 : 58; cam.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.6 : 2)); renderer.setSize(innerWidth, innerHeight, false); }; addEventListener('resize', size); size();
const move = (dt) => { const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), sd = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), run = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.1 : 1;
  me.yaw += ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * dt * 1.5; const c = Math.cos(me.yaw), s = Math.sin(me.yaw); let gd = (f * c - sd * s) * 3.3 * run, gx = (f * s + sd * c) * 3.3 * run;
  if (hold.f) { gd = hold.f * 3; gx = 0; }
  if (auto) { gd = 1.35; const side = me.x < 0 ? -1 : 1, e = 1 - Math.exp(-dt * .9); gx = (side * 3.5 - me.x) * .8; me.yaw += (side * (-.12 - .62 * Math.sin(me.d * .3)) - me.yaw) * e; me.pitch += (.05 + .1 * Math.sin(me.d * .47) - me.pitch) * e; if (me.d > bay(14) - 3.4) { stopAuto(); pose(14); go(stand, null, 1.6); } }
  if (Math.abs(wheel) > .001) { const w = wheel * (1 - Math.exp(-dt * 7)); wheel -= w; me.d += w; }
  const k = 1 - Math.exp(-dt * 9); me.vd += (gd - me.vd) * k; me.vx += (gx - me.vx) * k; me.d = clamp(me.d + me.vd * dt, D0 + 1.4, D1 - 1.6); me.x = clamp(me.x + me.vx * dt, -HW + 1, HW - 1); const m = aisle(me.d); if (Math.abs(me.x) < m) me.x = (me.x < 0 ? -1 : 1) * m; };
let last = 0, slow = 0; const born = performance.now(); const shown = new Array(N).fill(false);
const loop = (now) => { const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (document.hidden) return; time += dt; U.uTime.value = calm ? 0 : time;
  if (mode === 'walk' && !fly && !hold.view) move(dt);
  if (mode === 'close') { const k = 1 - Math.exp(-dt * 8); zoom += (zT - zoom) * k; panX += (pxT - panX) * k; panY += (pyT - panY) * k; }
  if (fly) stepFly(dt); else { const v = mode === 'intro' ? intro() : mode === 'close' ? front(sel, zoom) : hold.view ? hold.view() : stand(); cam.position.copy(v.p); cam.quaternion.copy(v.q); }
  if (mode === 'walk' && !fly) reached = Math.max(reached, Math.min(me.d, bay(13) + 1.5));
  // 처음 화면에서는 초가 차례로 켜지고, 들어가면 걸은 만큼 켜진다
  const run = mode === 'intro' ? (calm ? 99 : ((now - born) / 1000 - .3) * 9) : reached + 5.2, e = 1 - Math.exp(-dt * 3);
  for (let i = 0; i < N; i++) { const on = i === 14 ? fired : run > bay(i), u = U.uF.value; u[i] += ((on ? 1 : 0) - u[i]) * e; if (on !== shown[i]) { shown[i] = on; yl.children[i].classList.toggle('lit', on); } }
  U.uReach.value += (Math.min(run + 1, fired ? 80 : 53) - U.uReach.value) * e; if (dayGo) U.uDay.value = Math.min(1, U.uDay.value + dt / (calm ? .01 : 5));
  for (const p of spots) p.mesh.material.uniforms.lamp.value = .62 * (1 - smooth(U.uReach.value - 3, U.uReach.value + 1.5, p.d)) + (sel === p ? .35 : 0);
  const here = sel ? sel.d : me.d; let k = clamp(Math.round((here + (cam.aspect < .8 && !sel ? 5 : 2.6) - bay(0)) / BAY), 0, 14); if (mode !== 'intro' && !hold.name) show(k);
  body.classList.toggle('day', dayGo && U.uDay.value > .5); scene.background.set('#07110e').lerp(new T.Color('#eef2ec'), dayAt(-cam.position.z));
  renderer.render(scene, cam);
  if (time > 5 && dt > .034) { if (++slow === 60 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false); } } else slow = Math.max(0, slow - 1); };
feed(); set('intro'); { const v = intro(); cam.position.copy(v.p); cam.quaternion.copy(v.q); }
await renderer.compileAsync(scene, cam); renderer.setAnimationLoop(loop); $('#load').hidden = true;
const jump = years.findIndex((y) => `#${y.y}` === location.hash); if (jump >= 0) toYear(jump);
window.hall = { me, U, spots, years, pick, toYear, toName, fire, info: renderer.info, get day() { return U.uDay.value; }, get mode() { return mode; }, get flying() { return !!fly; } };
