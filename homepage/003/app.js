/* 아트피스트 2027. 자료는 data.js, 지난 전시 이야기는 stories.js, 2027년 정보는 expo.js. */
(() => {
  const D = window.KCAF, S = window.KCAF_STORY, X = window.KCAF_2027 || {}, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in n && k !== 'style' ? (n[k] = v) : n.setAttribute(k, v); n.append(...kids.filter((k) => k != null)); return n; };
  const out = (u, t) => el('a', { href: u, target: '_blank', rel: 'noopener' }, t);

  /* 2027년 정보: expo.js를 채우면 바뀐다 */
  const later = '정해지면 이곳에 알립니다';
  $('[data-visit]').append(...[['전시', '제15회 대한민국 크리스천 아트피스트'], ['일정', X.date || later], ['장소', X.place || later], ['주제', [X.word, X.theme].filter(Boolean).join(', ') || later], ['문의', X.contact]].filter((r) => r[1]).map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b))));
  if (X.word) $('[data-word]').textContent = X.word; if (X.theme) $('[data-theme]').textContent = X.theme;

  /* 배경 영상: 보일 때만 돌린다 */
  const loops = $$('[data-loop]'), pb = $('[data-pause]'); let paused = still;
  const run = (v) => (paused || !v.dataset.in ? v.pause() : v.play().catch(() => {}));
  const seen = new IntersectionObserver((es) => es.forEach((e) => { e.target.dataset.in = e.isIntersecting ? '1' : ''; run(e.target); }), { rootMargin: '120px' });
  loops.forEach((v) => { if (still) v.autoplay = false; seen.observe(v); });
  const setPause = () => { pb.textContent = paused ? '영상 재생' : '영상 멈춤'; pb.setAttribute('aria-pressed', paused); loops.forEach(run); };
  pb.addEventListener('click', () => { paused = !paused; setPause(); }); setPause();

  /* 그림 벽 다섯 줄 */
  const works = D.works, own = works.filter((w) => !w.v), on = works.filter((w) => w.v), mix = [], label = (w) => (w.t ? `${w.t}, ${w.who}` : `${w.who}의 그림`);
  const jump = own.map((_, i) => own[(i * 13) % own.length]); let oi = 0, ni = 0;
  for (let i = 0; i < works.length; i++) (i % 3 === 1 && oi < jump.length) || ni >= on.length ? mix.push(jump[oi++]) : mix.push(on[ni++]);
  const rows = Array.from({ length: 5 }, () => ({ list: [], w: 0 })), wall = $('[data-wall]');
  mix.forEach((w) => { const r = rows.reduce((a, b) => (b.w < a.w ? b : a)); r.list.push(w); r.w += w.r; });
  const order = rows.flatMap((r) => r.list);
  const rowEls = rows.map((r) => { const d = el('div', { className: 'many__r' }); r.list.forEach((w) => d.append(el('button', { type: 'button', ariaLabel: `${label(w)} 크게 보기`, onclick: () => openWork(w, order) }, el('img', { src: `img/wall/${w.id}-s.webp`, alt: '', loading: 'lazy', decoding: 'async', width: Math.round(300 * w.r), height: 300 })))); wall.append(d); return d; });
  // 키보드로 화면 밖 그림에 닿으면 그 줄을 당겨 보여 준다
  wall.addEventListener('focusin', (e) => { const b = e.target; if (!b.matches('button:focus-visible')) return; const d = b.parentNode; d.hold = clamp(b.offsetLeft + b.offsetWidth / 2 - innerWidth / 2, 0, Math.max(0, d.scrollWidth - innerWidth)); wake(); });
  wall.addEventListener('focusout', (e) => { e.target.parentNode.hold = null; });

  /* 지난 열네 번 */
  const past = $('[data-past]');
  [...D.rooms].reverse().forEach((r) => { const st = S[r.y], fs = D.films.filter((f) => f.y === r.y), d = el('details');
    const row = (a, b) => (b ? [el('dt', {}, a), el('dd', {}, b)] : []);
    d.append(el('summary', {}, el('b', {}, String(r.y)), el('h3', {}, st.h), el('span', {}, r.no)));
    d.addEventListener('toggle', () => { if (!d.open || d.children[1]) return; d.append(el('div', { className: 'past__b' },
      el('div', {}, ...[st.s, ...st.p].map((t) => el('p', {}, t)), st.q ? el('blockquote', {}, `“${st.q[0]}”`, el('footer', {}, st.q[1])) : null),
      el('div', { className: 'facts' }, el('dl', {}, ...row('제목', r.title), ...row('기간', `${r.y}. ${r.date}`), ...row('장소', r.place), ...row('말씀', r.word), ...row('규모', r.scale), ...row('주관', r.host), ...row('운영위원장', r.chair)),
        ...fs.slice(0, 4).map((f) => el('button', { type: 'button', onclick: () => { showFilm(f, true); player.scrollIntoView({ block: 'center' }); } }, `영상 보기: ${f.t}`))))); });
    past.append(d); });

  /* 영상 */
  const player = $('[data-player]'), list = $('[data-films]');
  const showFilm = (f, play) => { const box = el('div', { className: 'film__v' }), start = () => { if (location.protocol === 'file:') return open(`https://www.youtube.com/watch?v=${f.v}`, '_blank', 'noopener'); box.replaceChildren(el('iframe', { src: `https://www.youtube-nocookie.com/embed/${f.v}?autoplay=1&rel=0`, title: f.t, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin' })); };
    box.append(el('img', { src: `img/film/${f.v}.webp`, alt: '' }), el('button', { className: 'btn', type: 'button', onclick: start }, '영상 재생'));
    player.replaceChildren(box, el('h3', {}, f.t), el('p', {}, `${f.y}년, ${f.w}, ${f.d}`)); $$('button', list).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === f.v)); if (play) start(); };
  D.films.forEach((f) => { const b = el('button', { type: 'button', onclick: () => { showFilm(f, true); if (innerWidth <= 860) player.scrollIntoView({ block: 'center' }); } }, el('img', { src: `img/film/${f.v}.webp`, alt: '', loading: 'lazy' }), el('span', {}, f.t, el('small', {}, `${f.y}년, ${f.d}`))); b.dataset.v = f.v; list.append(b); });
  showFilm(D.films[0]);

  /* 이름 찾기 */
  const q = $('[data-q]'), ql = $('[data-ql]'), people = Object.entries(D.who).sort((a, b) => a[0].localeCompare(b[0], 'ko')), top = Math.max(...people.map((p) => Object.keys(p[1]).length));
  const find = () => { const s = q.value.replace(/\s/g, ''), hit = people.filter(([n, ys]) => (s ? n.includes(s) : Object.keys(ys).length === top));
    $('[data-qn]').textContent = s ? (hit.length ? `${hit.length}명을 찾았습니다.` : '명단에 없는 이름입니다. 명단이 남지 않은 해에 참여했을 수도 있습니다.') : `가장 많이 참여한 작가 ${hit.length}명입니다. 명단에 ${top}번 이름이 있습니다.`;
    ql.replaceChildren(...hit.map(([n, ys]) => { const g = [...new Set(Object.values(ys).filter(Boolean))], pics = works.filter((w) => w.who === n); return el('li', {}, el('b', {}, n), el('span', {}, Object.keys(ys).join(', '), g.length ? el('br') : null, g.join(', ')), pics.length ? el('button', { type: 'button', ariaLabel: `${n}의 그림 보기`, onclick: () => openWork(pics[0], pics) }, '그림') : null); })); };
  q.addEventListener('input', find); find();

  /* 기사 */
  const pg = $('[data-press]'), item = (p) => el('li', {}, out(p.u, p.t), el('span', {}, `${p.w}, ${p.d}`)), pu = el('ul', {}, ...D.press.slice(0, 6).map(item));
  pg.append(pu, el('button', { className: 'btn btn--g', type: 'button', onclick: (e) => { pu.append(...D.press.slice(6).map(item)); e.currentTarget.remove(); $$('a', pu)[6].focus({ preventScroll: true }); } }, `기사 ${D.press.length}건 모두 보기`));

  /* 그림 크게 보기 */
  const view = $('[data-view]'); let seq = [], at = 0;
  const openWork = (w, l) => { seq = l; at = l.indexOf(w); draw(); if (!view.open) view.showModal(); };
  const draw = () => { const w = seq[at], im = $('[data-vi]'), l = $('[data-vl]'); im.src = `img/wall/${w.id}.webp`; im.alt = label(w); $('[data-vt]').textContent = w.v ? w.who : w.t;
    $('[data-vm]').textContent = w.v ? (w.t ? `2022년 온라인전 ‘${w.t}’의 대표 그림` : '2022년 온라인전의 대표 그림') : [w.who, w.m].filter(Boolean).join(', '); $('[data-vs]').textContent = w.s || ''; l.hidden = !w.v; if (w.v) l.href = `https://www.youtube.com/watch?v=${w.v}`; $('.view__n').hidden = seq.length < 2; };
  const step = (d) => { at = (at + d + seq.length) % seq.length; draw(); };
  $('[data-vp]').addEventListener('click', () => step(-1)); $('[data-vn]').addEventListener('click', () => step(1)); $('[data-close]').addEventListener('click', () => view.close());
  view.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); }); view.addEventListener('click', (e) => { if (e.target === view) view.close(); });

  /* 메뉴와 스크롤 연출 */
  const nav = $('[data-nav]'), mb = $('[data-menu]'), links = $$('nav a[href^="#"]', nav), spots = links.map((a) => $(a.getAttribute('href'))), gate = $('[data-gate]'); let raf = 0;
  const menu = (v) => { nav.classList.toggle('nav--open', v); mb.setAttribute('aria-expanded', v); mb.textContent = v ? '닫기' : '메뉴'; };
  mb.addEventListener('click', () => menu(!nav.classList.contains('nav--open'))); $$('a', nav).forEach((a) => a.addEventListener('click', () => menu(false))); nav.addEventListener('keydown', (e) => { if (e.key === 'Escape') { menu(false); mb.focus(); } });
  const frame = () => { raf = 0; const H = innerHeight, r = wall.getBoundingClientRect(), g = gate.getBoundingClientRect();
    nav.classList.toggle('nav--on', scrollY > H * .8);
    if (r.top < H && r.bottom > 0) { const p = clamp((H - r.top) / (H + r.height), 0, 1); rowEls.forEach((d, i) => { const over = Math.max(0, d.scrollWidth - innerWidth), k = i % 2 ? 1 - p : p; d.style.transform = `translate3d(${(-(d.hold ?? over * (still ? .5 : .12 + k * .76))).toFixed(1)}px,0,0)`; }); }
    gate.style.setProperty('--d', still ? 1 : clamp((-g.top / Math.max(1, g.height - H) - .15) / .6, 0, 1).toFixed(3));
    let k = -1; spots.forEach((s, i) => { if (s.getBoundingClientRect().top < H * .4) k = i; }); links.forEach((a, i) => (i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); };
  const wake = () => { raf ||= requestAnimationFrame(frame); };
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); addEventListener('load', wake); wake();
})();
