/* KCAF v2. 자료는 data.js, 연도별 이야기는 stories.js, 화면은 index.html과 style.css. */
(() => {
  const D = window.KCAF, S = window.KCAF_STORY, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in n && k !== 'style' ? (n[k] = v) : n.setAttribute(k, v); n.append(...kids.filter((k) => k != null)); return n; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const works = D.works, byId = Object.fromEntries(works.map((w, i) => [w.id, i]));
  const label = (w) => (w.t ? `${w.t}, ${w.who}` : `${w.who}의 그림`);

  /* 배경 영상: 보일 때만 돌린다 */
  const loops = $$('[data-loop]'); let paused = still;
  const seen = new IntersectionObserver((es) => es.forEach((e) => { e.target.dataset.in = e.isIntersecting ? '1' : ''; e.isIntersecting && !paused ? e.target.play().catch(() => {}) : e.target.pause(); }), { rootMargin: '120px' });
  loops.forEach((v) => { if (still) { v.autoplay = false; v.pause(); } seen.observe(v); });
  const pb = $('[data-pause]'), setPause = () => { pb.textContent = paused ? '영상 재생' : '영상 멈춤'; pb.setAttribute('aria-pressed', paused); loops.forEach((v) => (paused || !v.dataset.in ? v.pause() : v.play().catch(() => {}))); };
  pb.addEventListener('click', () => { paused = !paused; setPause(); }); if (still) setPause();

  /* 벽: 자르지 않은 그림 다섯 줄. 비슷한 작가가 몰리지 않게 섞는다 */
  const own = works.filter((w) => !w.v), on = works.filter((w) => w.v), mix = [];
  const jump = own.map((_, i) => own[(i * 13) % own.length]); let oi = 0, ni = 0;
  for (let i = 0; i < works.length; i++) (i % 3 === 1 && oi < jump.length) || ni >= on.length ? mix.push(jump[oi++]) : mix.push(on[ni++]);
  const rowsBox = $('[data-rows]'), R = 5, rows = Array.from({ length: R }, () => ({ list: [], w: 0 }));
  mix.forEach((w) => { const r = rows.reduce((a, b) => (b.w < a.w ? b : a)); r.list.push(w); r.w += w.r; });
  const order = rows.flatMap((r) => r.list.map((w) => byId[w.id]));
  const rowEls = rows.map((r) => { const d = el('div', { className: 'wall__row' }); r.list.forEach((w) => { const b = el('button', { type: 'button', ariaLabel: `${label(w)} 크게 보기` }, el('img', { src: `img/wall/${w.id}-s.webp`, alt: '', loading: 'lazy', decoding: 'async', width: Math.round(300 * w.r), height: 300 })); b.addEventListener('click', () => openWork(byId[w.id], order, b)); d.append(b); }); rowsBox.append(d); return d; });
  const wall = $('[data-wall]'), box = $('[data-wallbox]'), lb = $('[data-lights]');
  const lights = (v) => { wall.classList.toggle('wall--on', v); lb.setAttribute('aria-pressed', v); lb.textContent = v ? '불 끄기' : '불 모두 켜기'; };
  lb.addEventListener('click', () => lights(!wall.classList.contains('wall--on'))); if (still) lights(true);
  let lamp = { x: .5, y: .42, tx: .5, ty: .42, hand: 0 };
  box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); lamp.tx = (e.clientX - r.left) / r.width; lamp.ty = (e.clientY - r.top) / r.height; lamp.hand = performance.now(); });
  // 줄마다 넘치는 폭이 다르므로 스크롤에 맞춰 끝에서 끝까지 엇갈려 민다
  const layWall = () => { const r = box.getBoundingClientRect(), p = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1); rowEls.forEach((d, i) => { const over = Math.max(0, d.scrollWidth - innerWidth), k = i % 2 ? 1 - p : p; d.style.transform = `translate3d(${(-over * (still ? .5 : .12 + k * .76)).toFixed(1)}px,0,0)`; }); };

  /* 열네 개의 방 */
  const sec = $('[data-rooms]'), vid = $('[data-scrub]'), stillImg = $('[data-still]'), N = D.rooms.length; let room = -1, cur = 0, ready = false, asked = false;
  const FPS = 24, FRAMES = 336;
  const loadRooms = async () => { if (asked || still) return; asked = true; const src = 'video/rooms.mp4';
    // 서버가 부분 전송을 못 해도 되감을 수 있게 통째로 받아 둔다
    try { vid.src = location.protocol === 'file:' ? src : URL.createObjectURL(await (await fetch(src)).blob()); } catch { vid.src = src; }
    vid.addEventListener('loadeddata', () => { ready = true; vid.currentTime = .001; vid.addEventListener('seeked', () => vid.classList.add('on'), { once: true }); wake(); }, { once: true }); vid.load(); };
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { loadRooms(); o.disconnect(); } }, { rootMargin: '150% 0px' }).observe(sec);
  const years = $('[data-years]');
  const span = () => sec.offsetHeight - innerHeight;
  const goRoom = (i) => { if (still) return showRoom(i); scrollTo({ top: sec.offsetTop + (span() * (i + .2)) / N, behavior: Math.abs(i - room) > 3 ? 'instant' : 'smooth' }); };
  D.rooms.forEach((r, i) => years.append(el('button', { type: 'button', onclick: () => goRoom(i) }, String(r.y))));
  const showRoom = (i) => { if (i === room) return; room = i; const r = D.rooms[i];
    $('[data-rn]').textContent = `${r.no}, ${r.y}. ${r.date}`; $('[data-rt]').textContent = r.title; $('[data-rl]').textContent = S[r.y].s;
    stillImg.src = `img/room/${r.y}.jpg`; sec.classList.toggle('rooms--day', i >= 8);
    [...years.children].forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    const b = years.children[i]; if (years.scrollWidth > years.clientWidth) years.scrollTo({ left: b.offsetLeft - years.clientWidth / 2 + 28, behavior: 'smooth' }); };
  showRoom(0); $('[data-ropen]').addEventListener('click', (e) => openRoom(D.rooms[room], e.currentTarget));

  /* 한 번의 rAF로 모든 스크롤 연출을 처리하고, 멈추면 쉰다 */
  const nav = $('[data-nav]'), dayFrom = $('#year'); let raf = 0;
  const links = $$('nav a', nav), spots = links.map((a) => $(a.getAttribute('href')));
  const frame = () => { raf = 0; let more = false; const y = scrollY;
    const wb = wall.getBoundingClientRect(), wallIn = wb.top < innerHeight && wb.bottom > 0;
    if (wallIn) { layWall(); if (!still && !wall.classList.contains('wall--on')) { if (performance.now() - lamp.hand > 2600) { const t = performance.now() / 1000; lamp.tx = .5 + .36 * Math.sin(t * .42); lamp.ty = .5 + .34 * Math.sin(t * .67 + 1); } lamp.x += (lamp.tx - lamp.x) * .12; lamp.y += (lamp.ty - lamp.y) * .12; box.style.setProperty('--x', `${(lamp.x * 100).toFixed(2)}%`); box.style.setProperty('--y', `${(lamp.y * 100).toFixed(2)}%`); more = true; } }
    if (!still) { const p = clamp((y - sec.offsetTop) / span(), 0, 1), near = y > sec.offsetTop - innerHeight && y < sec.offsetTop + sec.offsetHeight;
      if (near) { showRoom(Math.min(N - 1, Math.floor(p * N))); if (ready) { const goal = (p * (FRAMES - 1)) / FPS; cur += (goal - cur) * .2; if (Math.abs(goal - cur) < .008) cur = goal; else more = true; if (!vid.seeking && Math.abs(vid.currentTime - cur) > .012) { vid.currentTime = cur; more = true; } } } }
    const day = dayFrom.getBoundingClientRect().top < 64 || (y > sec.offsetTop && room >= 8);
    const inRooms = y >= sec.offsetTop && y < sec.offsetTop + span();
    nav.classList.toggle('nav--day', day); nav.classList.toggle('nav--solid', !day && y > innerHeight * .7 && !inRooms);
    if (day && inRooms) nav.style.backgroundColor = 'transparent'; else nav.style.backgroundColor = '';
    let k = -1; spots.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) k = i; }); links.forEach((a, i) => (i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (more) wake(); };
  const wake = () => { raf ||= requestAnimationFrame(frame); };
  document.addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); addEventListener('load', wake); wake();

  /* 영상 */
  const player = $('[data-player]'), strip = $('[data-strip]');
  const showFilm = (f, play) => { const pic = el('div', { className: 'pic' }); const yt = `https://www.youtube.com/watch?v=${f.v}`;
    const start = () => { if (location.protocol === 'file:') return open(yt, '_blank', 'noopener'); pic.replaceChildren(el('iframe', { src: `https://www.youtube-nocookie.com/embed/${f.v}?autoplay=1&rel=0`, title: f.t, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin' })); };
    pic.append(el('img', { src: `img/film/${f.v}.webp`, alt: '' }));
    player.replaceChildren(pic, el('div', {}, el('h3', {}, f.t), el('p', {}, `${f.y}년, ${f.w}, ${f.d}`), el('button', { className: 'btn btn--line', type: 'button', onclick: start }, '영상 재생')));
    [...strip.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === f.v)); if (play) start(); };
  D.films.forEach((f) => { const b = el('button', { type: 'button', onclick: () => { showFilm(f, true); player.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); } }, el('img', { src: `img/film/${f.v}.webp`, alt: '', loading: 'lazy' }), el('span', {}, f.t, el('small', {}, `${f.y}년, ${f.d}`))); b.dataset.v = f.v; strip.append(b); });
  showFilm(D.films[0]);

  /* 세 작가 */
  [['김남민', 'kim-nammin', 'NOMINEE라는 이름으로도 활동합니다. 홍익대학교에서 동양화를 공부하고 예일대학교에서 신학석사(STM) 과정을 마쳤습니다. 작가에게 자연은 어머니이고 우리가 뛰노는 정원이며, 기쁨과 슬픔이 어린 삶의 자리입니다. 그 품에서 태어나 뛰놀고 자라고 익어 가는 사람의 시간을 화면에 담습니다.', '어느 날 돌아가 그 품에 다시 안기리', '작가노트'],
    ['김준영', 'kim-junyoung', 'KCAF 운영위원장입니다. 세종대학교와 같은 학교 대학원에서 서양화를 공부했고, 1985년 졸업작품에서 시작한 ‘은혜의 단비’를 지금까지 그리고 있습니다. 캔버스 전체에 비가 내리는 질감을 먼저 만들고, 그 위에 나무를 세웁니다. 2004년 이집트 광야와 이스라엘을 다녀온 뒤로는 싯딤나무와 로뎀나무, 감람나무, 종려나무처럼 성경에 나오는 식물이 그림의 중심이 되었습니다.', '비가 나무에게 절대적이듯이 인간인 우리에게는 하나님의 사랑이 절대적입니다.', '작가의 미술칼럼'],
    ['오영숙', 'oh-youngsook', 'KCAF 부운영위원장입니다. 백석대학교에서 기독교 미술을 공부했고, 의자를 그립니다. 그림 속 의자는 사람의 내면을 떠받치는 구조입니다. 관계 속에서도 자기 중심을 잃지 않는 상태를 뜻하는 심리학의 ‘자기분화’에서 출발해, 선과 면을 쌓으며 흔들리는 자아를 다시 세웁니다. 수직과 수평의 선은 삶의 질서와 관계를 나타냅니다.', '그것은 점유의 대상이 아니라, 하나의 가능성으로서의 자리이다.', '작가노트']].forEach(([n, a, bio, say, from]) => { const lead = ['knm_song', 'kjy15', 'oh14'], list = works.filter((w) => w.who === n && !w.v).sort((x, y) => lead.includes(y.id) - lead.includes(x.id)), ids = list.map((w) => byId[w.id]), row = el('div', { className: 'row' });
    list.forEach((w) => { const b = el('button', { type: 'button', ariaLabel: `${label(w)} 크게 보기` }, el('img', { src: `img/wall/${w.id}.webp`, alt: '', loading: 'lazy', width: Math.round(400 * w.r), height: 400 })); b.addEventListener('click', () => openWork(byId[w.id], ids, b)); row.append(b); });
    $('[data-three]').append(el('article', {}, el('h3', {}, n, el('a', { href: `https://tjkim-image01.github.io/kcaf/artist.html?a=${a}` }, '작가 페이지')), el('div', { className: 'three__s' }, el('p', { className: 'read' }, bio), el('blockquote', {}, say, el('footer', {}, from))), row)); });

  /* 388명의 이름 */
  const names = $('[data-names]'), q = $('[data-q]'), chips = $('[data-ny]'); let yr = '';
  const picOf = {}; works.forEach((w, i) => (picOf[w.who] ||= []).push(i));
  const people = Object.entries(D.who).sort((a, b) => a[0].localeCompare(b[0], 'ko')).map(([n, ys]) => { const c = Object.keys(ys).length, b = el('button', { type: 'button', className: picOf[n] ? 'has' : '', ariaLabel: `${n}, ${c}번 참여`, onclick: () => openPerson(n, ys, b) }, n); b.style.setProperty('--n', c); const li = el('li', {}, b); names.append(li); return { n, ys, li }; });
  const filter = () => { const s = q.value.trim(); let c = 0; people.forEach((p) => { const ok = p.n.includes(s) && (!yr || yr in p.ys); p.li.hidden = !ok; c += ok; }); $('[data-nc]').textContent = c ? `${c}명` : '찾는 이름이 없습니다'; };
  ['', '2017', '2020', '2021', '2022', '2024', '2025', '2026'].forEach((y) => chips.append(el('button', { type: 'button', ariaPressed: String(!y), onclick: (e) => { yr = y; $$('button', chips).forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget)); filter(); } }, y || '모든 해')));
  q.addEventListener('input', filter); filter();

  /* 기사 */
  const pg = $('[data-press]'), pyears = [...new Set(D.press.map((p) => p.d.slice(0, 4)))];
  const press = (all) => pg.replaceChildren(...(all ? pyears : pyears.slice(0, 3)).map((y) => el('section', {}, el('h3', {}, y), el('ul', {}, ...D.press.filter((p) => p.d.startsWith(y)).map((p) => el('li', {}, el('a', { href: p.u, target: '_blank', rel: 'noopener' }, p.t), el('span', {}, `${p.w}, ${p.d}`)))))));
  press(false); $('[data-pmore]').addEventListener('click', (e) => { press(true); e.currentTarget.remove(); });

  /* 대화상자 */
  let back = null; const view = $('[data-view]'), rd = $('[data-room]'); let seq = [], at = 0;
  const openWork = (i, list, by) => { seq = list; at = list.indexOf(i); if (by) back = by; draw(); if (!view.open) view.showModal(); };
  const draw = () => { const w = works[seq[at]], im = $('[data-vi]'); im.src = `img/wall/${w.id}.webp`; im.alt = label(w); im.className = w.v ? 'up' : ''; $('[data-vt]').textContent = w.v ? w.who : w.t; $('[data-vm]').textContent = w.v ? (w.t ? `2022년 온라인전 ‘${w.t}’의 대표 그림` : '2022년 온라인전의 대표 그림') : [w.who, w.m].filter(Boolean).join(', '); $('[data-vs]').textContent = w.s || ''; const l = $('[data-vl]'); l.hidden = !w.v; if (w.v) l.href = `https://www.youtube.com/watch?v=${w.v}`; $$('.view__n button').forEach((b) => (b.hidden = seq.length < 2)); };
  const step = (d) => { at = (at + d + seq.length) % seq.length; draw(); };
  $('[data-vp]').addEventListener('click', () => step(-1)); $('[data-vn]').addEventListener('click', () => step(1));
  view.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
  const dl = (list) => el('dl', {}, ...list.filter((x) => x[1]).map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b))));
  const part = (t, ...k) => el('section', {}, el('h3', {}, t), ...k);
  const sheet = (by, ...k) => { back = by; $('[data-roombody]').replaceChildren(...k); const h = $('h2', rd); h.id = 'roomT'; if (!rd.open) rd.showModal(); rd.scrollTop = 0; };
  const openRoom = (r, by) => { const st = S[r.y], fs = D.films.filter((f) => f.y === r.y), ps = D.press.filter((p) => p.d.startsWith(r.y));
    sheet(by, el('header', {}, el('h2', {}, r.title)), el('div', { className: 'room__b' },
      el('div', { className: 'read' }, ...[st.s, ...st.p].map((t) => el('p', {}, t))), st.q ? el('blockquote', {}, `“${st.q[0]}”`, el('footer', {}, st.q[1])) : null,
      dl([['회차', r.no], ['기간', `${r.y}. ${r.date}`], ['장소', r.place], ['말씀', r.word], ['규모', r.scale], ['주관', r.host], ['운영위원장', r.chair]]),
      fs.length ? part('전시장 영상', el('div', { className: 'room__f' }, ...fs.map((f) => el('button', { type: 'button', onclick: () => { rd.close(); showFilm(f, true); player.scrollIntoView({ block: 'center' }); } }, el('img', { src: `img/film/${f.v}.webp`, alt: '' }), f.t)))) : null,
      ps.length ? part('그해의 기사', el('ul', {}, ...ps.map((p) => el('li', {}, el('a', { href: p.u, target: '_blank', rel: 'noopener' }, p.t), ' ', el('span', {}, `${p.w}, ${p.d}`))))) : null,
      r.also.length ? part('이어진 자리', el('ul', {}, ...r.also.map((a) => el('li', {}, a.t, ' ', el('span', {}, `${a.d}, ${a.p}`))))) : null,
      part(r.people.length ? `참여 작가 ${r.people.length}명` : '참여 작가', el('p', { className: 'ppl' }, r.people.length ? r.people.join(', ') : '이 해의 명단은 아직 찾지 못했습니다. 도록이나 팸플릿을 갖고 계시면 알려 주세요.')))); };
  const openPerson = (n, ys, by) => { const pics = picOf[n]; if (pics) { back = by; return openWork(pics[0], pics, by); }
    const g = [...new Set(Object.values(ys).filter(Boolean))]; sheet(by, el('header', {}, el('h2', {}, n)), el('div', { className: 'room__b' }, dl([['참여한 해', Object.keys(ys).join(', ')], ['단체', g.join(', ')]]))); };
  [view, rd].forEach((d) => { $('[data-close]', d).addEventListener('click', () => d.close()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); d.addEventListener('close', () => back?.focus({ preventScroll: true })); });

  /* 구역이 보이면 떠오른다 */
  if (!still) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    $$('.why__t, .why__v, .why__l, .wall__h, .films > h2, .films__m, .three > h2, .three article, .names > h2, .press > h2, .why__s, .wall__s, .year > h2, .year__l, .year__o, .words > h2, .words article, .lede, .about > blockquote, .about__s, .about__g > div').forEach((n) => { n.classList.add('rv'); io.observe(n); }); }
})();
