import * as T from 'three';
import D from './data.js';
import { R, I, EYE, END, TOP, LEN, height, at, clamp, mix, smooth, spots, years, lit, build, hang, names } from './world.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, body = document.body;
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in n ? (n[k] = v) : n.setAttribute(k, v); n.append(...kids.filter((k) => k != null)); return n; };

await Promise.race([Promise.all(['640 40px "Wanted Sans Variable"', '450 40px "Wanted Sans Variable"'].map((f) => document.fonts.load(f, '대한민국 크리스천 아트피스트 2026' + Object.keys(D.who).join('')))).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
const canvas = $('#scene'), renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .05, 220);
scene.background = new T.Color('#0c1a16'); const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
build(scene); hang(scene, aniso); const cloud = names(scene);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('#load').hidden = false; $('#load p').textContent = '그래픽 연결이 끊겼습니다. 페이지를 새로 열어 주세요.'; });

/* 그림은 가까운 것부터 여섯 장씩 받는다 */
const loader = new T.TextureLoader(), waiting = new Set(spots); let busy = 0;
const get = (url) => loader.loadAsync(url).then((t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; });
const feed = () => { while (busy < 6 && waiting.size) { let best = null, d = 1e9; for (const p of waiting) { const e = Math.abs(p.a - me.a); if (e < d) { d = e; best = p; } } waiting.delete(best); busy++; const p = best; get(`img/m/${p.w.id}.webp`).then((t) => { p.map = t; if (!p.big) { p.mesh.material.map = t; p.mesh.material.needsUpdate = true; } p.ready = true; }).catch(() => {}).finally(() => { busy--; feed(); }); } };

/* 상태: a 각도, r 반지름, yaw는 길을 따라가는 방향이 0이고 벽 쪽이 +90도 */
const me = { a: 2.6 / R, r: 11.2, yaw: .35, pitch: .02, va: 0, vr: 0 }, keys = new Set(), hold = { f: 0 };
let mode = 'intro', auto = false, fly = null, sel = null, reached = 0, allOn = false, zoom = 1, panX = 0, panY = 0, zT = 1, pxT = 0, pyT = 0, orbit = { a: .8, p: .34, d: 50 }, yearNow = -1, wheel = 0, time = 0;
const dir = new T.Vector3(), tmp = new T.Vector3(), up = new T.Vector3(0, 1, 0), mat = new T.Matrix4();
const aim = (from, to) => new T.Quaternion().setFromRotationMatrix(mat.lookAt(from, to, up));
const heading = (a, yaw, pitch, out = dir) => { const c = Math.cos(yaw), s = Math.sin(yaw), k = Math.cos(pitch); return out.set((-Math.sin(a) * c + Math.cos(a) * s) * k, Math.sin(pitch), (Math.cos(a) * c + Math.sin(a) * s) * k); };
const eye = (m = me) => at(m.a, m.r, EYE);
const stand = () => { const p = eye(); return { p, q: aim(p, p.clone().add(heading(me.a, me.yaw, me.pitch))) }; };
const front = (s, z = 1) => { const f = Math.tan(T.MathUtils.degToRad(cam.fov / 2)), wide = innerWidth > 820, need = Math.max(s.H / 2 / f / (wide ? .74 : .56), s.W / 2 / (f * cam.aspect) / (wide ? .8 : .9)) / z, r = R - .1 - need, c = at(s.a, R - .1, EYE), out = at(s.a, r, EYE); if (z >= 1) { out.x += -Math.sin(s.a) * panX * s.W; out.z += Math.cos(s.a) * panX * s.W; out.y += panY * s.H - (wide ? .06 : .1) * s.H / z; c.x += -Math.sin(s.a) * panX * s.W; c.z += Math.cos(s.a) * panX * s.W; c.y = out.y; } return { p: out, q: aim(out, c) }; };
const outside = () => { const p = new T.Vector3(Math.cos(orbit.a) * Math.cos(orbit.p) * orbit.d, TOP * .46 + Math.sin(orbit.p) * orbit.d, Math.sin(orbit.a) * Math.cos(orbit.p) * orbit.d); return { p, q: aim(p, new T.Vector3(0, TOP * .46, 0)) }; };
const below = () => { const p = new T.Vector3(Math.cos(time * .03) * 3, 1.5, Math.sin(time * .03) * 3); return { p, q: aim(p, new T.Vector3(Math.cos(time * .03 + 2.6) * 5.5, TOP * .62, Math.sin(time * .03 + 2.6) * 5.5)) }; };

/* 멀면 가운데 빈 곳을 지나 날아간다 */
const go = (target, then, sec) => { const p0 = cam.position.clone(), q0 = cam.quaternion.clone(), e = target(), dist = p0.distanceTo(e.p), dy = Math.abs(p0.y - e.p.y);
  if (calm) { then?.(); fly = { t: 1, sec: 1, target, p0, q0, hop: 0 }; return; }
  fly = { t: 0, sec: sec ?? clamp(.7 + dist * .09, .8, 3.4), target, p0, q0, hop: dy > 1.6 || dist > 9 ? 1 : 0, then }; };
const cyl = (v) => ({ a: Math.atan2(v.z, v.x), r: Math.hypot(v.x, v.z), y: v.y });
const stepFly = (dt) => { fly.t = Math.min(1, fly.t + dt / fly.sec); const k = smooth(0, 1, fly.t), e = fly.target();
  if (fly.hop) { const A = cyl(fly.p0), B = cyl(e.p); let d = B.a - A.a; d = ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI; const inR = 6.4, r = fly.t < .5 ? mix(A.r, Math.min(A.r, inR), smooth(0, .3, fly.t)) : mix(Math.min(B.r, inR), B.r, smooth(.7, 1, fly.t)), a = A.a + d * smooth(.1, .9, fly.t); cam.position.set(Math.cos(a) * r, mix(A.y, B.y, smooth(.22, .78, fly.t)), Math.sin(a) * r); }
  else cam.position.lerpVectors(fly.p0, e.p, k);
  cam.quaternion.slerpQuaternions(fly.q0, e.q, k); if (fly.t >= 1) { const f = fly; fly = null; f.then?.(); } };

const sides = scene.getObjectByName('sides'), set = (m) => { mode = m; body.dataset.mode = m; sides.visible = m !== 'orbit'; };
const stopAuto = () => { if (auto) { auto = false; $('#auto').textContent = '자동 관람'; $('#auto').setAttribute('aria-pressed', false); } };
const walk = (a, yaw = me.yaw, r = me.r) => { me.a = clamp(a, .06, END - .06); me.r = r; me.yaw = yaw; me.pitch = 0; me.va = me.vr = 0; reached = Math.max(reached, me.a * R); };
const enter = () => { if (sel) drop(); set('walk'); go(stand); canvas.focus({ preventScroll: true }); };
// 세로로 긴 화면에서는 표지판을 정면에서 본다
const pose = (k) => (cam.aspect < .8 ? walk(years[k].a + .001, 1.53, I + .55) : walk(years[k].a - .2, .74, 10.1));
const toYear = (k) => { stopAuto(); if (sel) drop(); pose(k); set('walk'); go(stand); };

/* 한 점 앞으로 */
const pick = (s) => { stopAuto(); const from = sel; sel = s; zoom = zT = 1; panX = panY = pxT = pyT = 0; reached = Math.max(reached, s.s); set('close'); go(() => front(s)); from && from !== s && small(from);
  $('#cT').textContent = s.w.v ? s.w.who : s.w.t; $('#cM').textContent = s.w.v ? (s.w.t ? `2022년 온라인전 ‘${s.w.t}’의 대표 그림` : '2022년 온라인전의 대표 그림') : [s.w.who, s.w.m].filter(Boolean).join(', '); $('#cS').textContent = s.w.s || ''; const l = $('#cL'); l.hidden = !s.w.v; if (s.w.v) l.href = `https://www.youtube.com/watch?v=${s.w.v}`;
  if (!s.w.v) { s.big = true; get(`img/l/${s.w.id}.webp`).then((t) => { if (sel !== s) return t.dispose(); s.large = t; s.mesh.material.map = t; s.mesh.material.needsUpdate = true; }).catch(() => { s.big = false; }); } };
const small = (s) => { s.big = false; if (s.large) { s.mesh.material.map = s.map || null; s.mesh.material.needsUpdate = true; s.large.dispose(); s.large = null; } };
const drop = () => { const s = sel; sel = null; walk(s.a, Math.PI / 2, 10.9); small(s); };
const leave = () => { drop(); set('walk'); go(stand); };
const next = (d) => pick(spots[(sel.i + d + spots.length) % spots.length]);
const zoomTo = (z) => { zT = clamp(z, 1, 6); if (zT === 1) pxT = pyT = 0; };
const tour = () => { if (auto) return stopAuto(); if (sel) leave(); if (mode !== 'walk') enter(); if (me.a > END - .4) toYear(0); auto = true; $('#auto').textContent = '자동 관람 멈춤'; $('#auto').setAttribute('aria-pressed', true); };
const view = () => { stopAuto(); if (mode === 'orbit') return enter(); if (sel) drop(); set('orbit'); orbit.d = cam.aspect < .8 ? 56 : 46; go(outside, null, 2.6); };

/* 입력 */
let down = null; const ray = new T.Raycaster(), ptr = new T.Vector2(), pts = new Map(); let pinch = 0;
const hit = (x, y) => { ptr.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(targets, false)[0]; if (!h) return null; const o = h.object.userData; // 벽이나 바닥에 가린 것은 고르지 않는다
  if (mode === 'walk' && Math.abs(h.point.y - cam.position.y) > 7 && Math.hypot(cam.position.x, cam.position.z) > I) return null; return o; };
const targets = [...spots.map((s) => s.mesh), ...years.map((y) => y.mesh)];
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); down = { x: e.clientX, y: e.clientY, m: 0 }; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
canvas.addEventListener('pointermove', (e) => { if (!pts.has(e.pointerId)) { if (!touch && mode !== 'intro' && !fly) hover(e); return; } const o = pts.get(e.pointerId), dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (mode === 'close') zoomTo((zT * d) / pinch); else if (mode === 'orbit') orbit.d = clamp((orbit.d * pinch) / d, 24, 90); pinch = d; down.m = 99; return; }
  down.m += Math.abs(dx) + Math.abs(dy); const k = 2.1 / innerHeight;
  if (mode === 'walk') { stopAuto(); me.yaw = me.yaw - dx * k * 1.15; me.pitch = clamp(me.pitch + dy * k * .9, -.9, 1.1); } else if (mode === 'orbit') { orbit.a += dx * .005; orbit.p = clamp(orbit.p + dy * .004, -.05, 1.35); orbit.hand = time; } else if (mode === 'close' && zT > 1) { pxT = clamp(pxT - (dx / innerHeight) * 1.5 / zT, -.5, .5); pyT = clamp(pyT + (dy / innerHeight) * 1.3 / zT, -.5, .5); } });
const lift = (e) => { pts.delete(e.pointerId); if (!down || pts.size) return; const tap = down.m < 7; down = null; if (!tap || fly || e.type === 'pointercancel') return; const o = hit(e.clientX, e.clientY); if (mode === 'close') { o?.spot === sel ? zoomTo(zT > 1 ? 1 : 2.4) : o?.spot ? pick(o.spot) : null; return; } if (mode === 'intro' || !o) return; if (o.spot) pick(o.spot); else mode === 'orbit' ? toYear(o.year) : record(o.year); };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
let hoverT = 0; const hover = (e) => { if (performance.now() - hoverT < 70) return; hoverT = performance.now(); canvas.style.cursor = hit(e.clientX, e.clientY) ? 'pointer' : 'grab'; };
canvas.addEventListener('wheel', (e) => { e.preventDefault(); const d = clamp(e.deltaY * (e.deltaMode ? 18 : 1), -160, 160); if (mode === 'walk') { stopAuto(); wheel += d * .0042; } else if (mode === 'orbit') orbit.d = clamp(orbit.d + d * .05, 24, 90); else if (mode === 'close') zoomTo(zT * Math.exp(-d * .003)); }, { passive: false });
addEventListener('keydown', (e) => { if ($('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.code; if (k === 'Escape') { if (mode === 'close') leave(); else if (mode === 'orbit') enter(); else stopAuto(); return; }
  if (mode === 'close') { if (k === 'ArrowRight') next(1); else if (k === 'ArrowLeft') next(-1); else if (k === 'Equal') zoomTo(zT * 1.5); else if (k === 'Minus') zoomTo(zT / 1.5); return; }
  if (mode === 'walk' && /^(Arrow|Key[WASD]|Shift)/.test(k)) { if (/^Arrow/.test(k)) e.preventDefault(); keys.add(k); if (!/^Shift/.test(k)) stopAuto(); } });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); hold.f = 0; });
$$('[data-hold]').forEach((b) => { const v = Number(b.dataset.hold); b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); stopAuto(); hold.f = v; }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => b.addEventListener(t, () => { hold.f = 0; })); b.addEventListener('click', (e) => { if (!e.detail) wheel += v * 1.5; }); b.addEventListener('contextmenu', (e) => e.preventDefault()); });

/* 단추 */
const begin = () => { pose(0); enter(); }; $('#walkIn').onclick = begin; $('#tourIn').onclick = () => { begin(); tour(); };
$('#auto').onclick = tour; $('#over').onclick = view; $('#light').onclick = () => { allOn = !allOn; $('#light').textContent = allOn ? '걸은 만큼 켜기' : '불 모두 켜기'; $('#light').setAttribute('aria-pressed', allOn); };
$('#cX').onclick = leave; $('#cP').onclick = () => next(-1); $('#cN').onclick = () => next(1); $('#cZ').onclick = () => zoomTo(zT > 1.2 ? 1 : 2.4);
const yl = $('#years'); years.forEach((y) => yl.prepend(el('button', { type: 'button', onclick: () => toYear(y.k) }, String(y.room.y))));
const dlg = $('#dlg'), sheet = (...k) => { $('#dlgB').replaceChildren(...k); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
const part = (t, ...k) => el('section', {}, el('h3', {}, t), ...k), link = (u, t) => el('a', { href: u, target: '_blank', rel: 'noopener' }, t);
const record = (k) => { stopAuto(); const r = years[k].room, fs = D.films.filter((f) => f.y === r.y), ps = D.press.filter((p) => p.d.startsWith(r.y));
  sheet(el('h2', { id: 'dlgT' }, `${r.y} ${r.title}`), el('p', {}, r.line), el('dl', {}, ...[['회차', r.no], ['기간', r.date], ['장소', r.place], ['말씀', r.word], ['규모', r.scale], ['주관', r.host]].filter((x) => x[1]).map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))),
    fs.length ? part('전시장 영상', el('ul', {}, ...fs.map((f) => el('li', {}, link(`https://www.youtube.com/watch?v=${f.v}`, f.t), ` ${f.d}`)))) : null, ps.length ? part('그해의 기사', el('ul', {}, ...ps.map((p) => el('li', {}, link(p.u, p.t), ` ${p.w}`)))) : null,
    part(r.people.length ? `참여 작가 ${r.people.length}명` : '참여 작가', el('p', {}, r.people.length ? r.people.join(', ') : '이 해의 명단은 아직 찾지 못했습니다.'))); };
$('#rec').onclick = () => record(yearNow); $('#help').onclick = () => { stopAuto(); $('#info').showModal(); };
$$('dialog').forEach((d) => { $('.x', d).onclick = () => d.close(); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); d.addEventListener('close', () => canvas.focus({ preventScroll: true })); });

const showYear = (k) => { if (k === yearNow) return; yearNow = k; const r = years[k].room; $('#yN').textContent = r.y; $('#yT').textContent = r.title; $('#yL').textContent = r.people.length ? `${r.line} 밝아진 이름은 이 해의 참여 작가 ${r.people.length}명입니다.` : `${r.line} 이 해의 명단은 아직 찾지 못했습니다.`; [...yl.children].forEach((b, i) => (13 - i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); if (yl.scrollHeight > yl.clientHeight) yl.children[13 - k].scrollIntoView({ block: 'nearest' }); };

/* 매 프레임 */
const size = () => { cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < .8 ? 92 : 58; cam.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.75 : 2)); renderer.setSize(innerWidth, innerHeight, false); }; addEventListener('resize', size); size();
const move = (dt) => { let f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) + hold.f, sd = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), run = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.1 : 1;
  me.yaw += ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * dt * 1.5; me.yaw = Math.atan2(Math.sin(me.yaw), Math.cos(me.yaw));
  let ga = 0, gr = 0; const c = Math.cos(me.yaw), s = Math.sin(me.yaw);
  if (hold.f) { ga = hold.f * 3.2; gr = 0; } else { ga = (f * c - sd * s) * 3.4 * run; gr = (f * s + sd * c) * 3.4 * run; }
  if (auto) { ga = 1.25; gr = (10.7 - me.r) * .8; me.yaw += (.98 - me.yaw) * (1 - Math.exp(-dt * 1.2)); me.pitch += (0 - me.pitch) * (1 - Math.exp(-dt * 1.2)); if (me.a > END - .14) stopAuto(); }
  if (Math.abs(wheel) > .001) { const d = wheel * (1 - Math.exp(-dt * 7)); wheel -= d; me.a += d / me.r; }
  const k = 1 - Math.exp(-dt * 9); me.va += (ga - me.va) * k; me.vr += (gr - me.vr) * k; me.a = clamp(me.a + (me.va * dt) / me.r, .06, END - .06); me.r = clamp(me.r + me.vr * dt, I + .55, R - .9); };
let last = 0, slow = 0; const start = performance.now();
const loop = (now) => { const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (document.hidden) return; time += calm ? 0 : dt;
  if (mode === 'walk' && !fly) move(dt); if (mode === 'orbit' && !calm && !down && time - (orbit.hand ?? -9) > 2) orbit.a += dt * .06;
  if (mode === 'close') { const k = 1 - Math.exp(-dt * 8); zoom += (zT - zoom) * k; panX += (pxT - panX) * k; panY += (pyT - panY) * k; }
  if (fly) stepFly(dt); else { const v = mode === 'walk' ? stand() : mode === 'close' ? front(sel, zoom) : mode === 'orbit' ? outside() : below(); cam.position.copy(v.p); cam.quaternion.copy(v.q); }
  // 불: 처음에는 아래에서 위로 한 번 훑고, 들어가면 걸은 만큼만
  if (mode === 'walk') reached = Math.max(reached, me.a * R); const goal = allOn || mode === 'orbit' ? LEN + 4 : mode === 'intro' ? (calm ? LEN + 4 : LEN * smooth(.6, 7, (now - start) / 1000) + 4) : reached + 7.5;
  lit.value += (goal - lit.value) * (1 - Math.exp(-dt * (mode === 'intro' ? 6 : 2.6)));
  for (const p of spots) { const on = 1 - smooth(lit.value - 2.5, lit.value + 1, p.s), t = p.a / END, k = mix(mix(.07, .86, t), 1, on); if (Math.abs(p.k - k) > .002 || p.ready !== p.was) { p.k = k; p.was = p.ready; p.mesh.material.color.set(p.mesh.material.map ? '#ffffff' : p.w.c).multiplyScalar(k); } }
  const here = sel ? sel.a : me.a, s = here * R; let k = years.findIndex((y) => s < y.to - 1.8); if (k < 0) k = 13; showYear(k);
  body.classList.toggle('day', mode !== 'orbit' && mode !== 'intro' && here / END > .5);
  const intro = mode === 'intro'; cloud.mesh.material.uniforms.fade.value += ((sel ? .25 : 1) - cloud.mesh.material.uniforms.fade.value) * .06; cloud.step(dt, time, intro ? 0 : D.rooms[k].people.length ? D.rooms[k].y : 0, mode === 'orbit' ? height(me.a) + EYE : cam.position.y, calm);
  renderer.render(scene, cam);
  // 느린 기기에서는 해상도를 낮춘다
  if (time > 4 && dt > .034) { if (++slow === 60 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false); } } else slow = Math.max(0, slow - 1); };
feed(); set('intro'); { const v = below(); cam.position.copy(v.p); cam.quaternion.copy(v.q); }
await renderer.compileAsync(scene, cam); renderer.setAnimationLoop(loop); $('#load').hidden = true;
if (/^#20\d\d$/.test(location.hash)) { const k = years.findIndex((y) => String(y.room.y) === location.hash.slice(1)); if (k >= 0) toYear(k); }
window.gallery = { me, info: renderer.info, spots, years, pick, toYear, view, get mode() { return mode; }, get flying() { return !!fly; } };
