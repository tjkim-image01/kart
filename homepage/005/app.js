/* 아트피스트 2027 전시 홈페이지. 자료 data.js, 지난 전시 stories.js, 2027년 정보 expo.js */
(() => {
  const D = window.KCAF, S = window.KCAF_STORY, X = window.KCAF_2027 || {}, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in n && k !== 'style' ? (n[k] = v) : n.setAttribute(k, v); n.append(...kids.filter((k) => k != null && k !== false)); return n; };
  const icon = (n) => el('i', { className: n }), works = D.works, by = Object.fromEntries(works.map((w) => [w.id, w])), label = (w) => (w.t ? `${w.t}, ${w.who}` : `${w.who}의 그림`);

  /* 관람 안내 */
  $('[data-visit]').append(...[['전시', '제15회 대한민국 크리스천 아트피스트'], ['일정', X.date], ['장소', X.place], ['주제', [X.word, X.theme].filter(Boolean).join(', ')], ...(X.contact ? [['문의', X.contact]] : [])].map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', { className: b ? '' : 'soon' }, b || '정해지면 이곳에 알립니다'))));

  /* 배경 영상 */
  const canvas = $('.hero__hall'), intro = $('.hero video');
  let hall, loading;
  const loops = $$('[data-loop]'), pb = $('[data-pause]'); let paused = still;
  const run = (v) => (paused || !v.dataset.in || (v === intro && hall) ? v.pause() : v.play().catch(() => {}));
  const seen = new IntersectionObserver((es) => es.forEach((e) => { e.target.dataset.in = e.isIntersecting ? '1' : ''; run(e.target); }), { rootMargin: '100px' }); loops.forEach((v) => { if (still) v.autoplay = false; seen.observe(v); });
  const setPause = () => { pb.firstElementChild.className = paused ? 'play' : 'pause'; pb.setAttribute('aria-label', paused ? '영상 재생' : '영상 멈춤'); loops.forEach(run); }; pb.addEventListener('click', () => { paused = !paused; setPause(); syncBanner(); }); setPause();

  /* 그림 벽: 네 줄이 엇갈려 흐른다. 같은 줄을 두 번 이어 붙여 끝이 없다 */
  const own = works.filter((w) => !w.v), on = works.filter((w) => w.v), mix = [], jump = own.map((_, i) => own[(i * 13) % own.length]); let oi = 0, ni = 0;
  for (let i = 0; i < works.length; i++) (i % 3 === 1 && oi < jump.length) || ni >= on.length ? mix.push(jump[oi++]) : mix.push(on[ni++]);
  const wall = $('[data-wall]'), rows = Array.from({ length: 4 }, (_, i) => ({ list: [], w: 0, x: 0, dir: i % 2 ? 1 : -1, sp: [26, 20, 31, 23][i] })); mix.forEach((w) => { const r = rows.reduce((a, b) => (b.w < a.w ? b : a)); r.list.push(w); r.w += w.r; });
  let drag = null, moved = 0, wstop = still, wIn = false, push = 0;
  rows.forEach((r) => { r.el = el('div', { className: 'row' }); for (const copy of [0, 1]) r.list.forEach((w) => { const b = el('button', { type: 'button', ariaLabel: `${label(w)} 크게 보기`, tabIndex: copy ? -1 : 0, onclick: () => { if (moved < 6) openWork(w, mix); } }, el('img', { src: `img/wall/${w.id}-s.webp`, alt: '', draggable: false, decoding: 'async', width: Math.round(300 * w.r), height: 300 })); if (copy) b.setAttribute('aria-hidden', 'true'); r.el.append(b); }); wall.append(r.el); });
  const span = () => rows.forEach((r) => { r.len = (r.el.scrollWidth + 10) / 2; }), place = () => rows.forEach((r) => { if (!r.len) return; r.x = ((r.x % r.len) - r.len) % r.len; r.el.style.transform = `translate3d(${r.x.toFixed(2)}px,0,0)`; });
  let wt = 0, hover = 1; const flow = (t) => { if (!wIn) return; const dt = Math.min(.05, (t - wt) / 1000 || 0); wt = t; hover += ((wall.matches(':hover') || wall.matches(':focus-within') ? .18 : 1) - hover) * .06; const v = wstop || drag ? 0 : hover; rows.forEach((r) => { r.x += r.dir * r.sp * v * dt + push * dt * (r.dir > 0 ? .8 : 1); }); push *= Math.exp(-dt * 3.2); place(); requestAnimationFrame(flow); };
  new IntersectionObserver((es) => { const v = es[0].isIntersecting; if (v && !wIn) { wIn = true; span(); requestAnimationFrame(flow); } wIn = v; }, { rootMargin: '80px' }).observe(wall);
  wall.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, v: 0, t: e.timeStamp }; moved = 0; push = 0; });
  addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; moved += Math.abs(dx); drag.v = dx / Math.max(1, e.timeStamp - drag.t) * 1000; drag.x = e.clientX; drag.t = e.timeStamp; if (moved > 6) wall.classList.add('drag'); rows.forEach((r) => { r.x += dx * (r.dir > 0 ? .8 : 1); }); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (!drag) return; push = clamp(drag.v, -2400, 2400); drag = null; wall.classList.remove('drag'); });
  wall.addEventListener('focusin', (e) => { const b = e.target; if (!b.matches(':focus-visible')) return; const r = rows.find((q) => q.el === b.parentNode); r.x = -(b.offsetLeft + b.offsetWidth / 2 - innerWidth / 2); push = 0; place(); wall.scrollLeft = 0; });
  const ws = $('[data-wstop]'), setW = () => { ws.firstElementChild.className = wstop ? 'play' : 'pause'; ws.setAttribute('aria-label', wstop ? '그림 벽 흐르게 하기' : '그림 벽 멈춤'); }; ws.addEventListener('click', () => { wstop = !wstop; setW(); }); setW();
  $$('[data-wmove]').forEach((b) => b.addEventListener('click', () => { push = -b.dataset.wmove * 1900; }));

  /* 작품 앞에서 */
  const pick = [
    ['kjy18', null, '비가 나무에게 절대적이듯이 인간인 우리에게는 하나님의 사랑이 절대적입니다.', '김준영, 작가의 미술칼럼'],
    ['knm_song', '김남민에게 자연은 어머니이고 우리가 뛰노는 정원입니다. 그 품에서 태어나 뛰놀고 자라고 익어 가는 사람의 시간을 화면에 담습니다.', '어느 날 돌아가 그 품에 다시 안기리', '김남민, 작가노트'],
    ['oh05', '오영숙은 의자를 그립니다. 그림 속 의자는 사람의 내면을 떠받치는 구조입니다. 선과 면을 쌓으며 흔들리는 자아를 다시 세웁니다.', '그것은 점유의 대상이 아니라, 하나의 가능성으로서의 자리이다.', '오영숙, 작가노트'],
    ['kjy15'], ['kjy12'], ['kjy5']];
  const wb = $('[data-works]'); let at = 0;
  const slides = pick.map(([id, say, q, from]) => { const w = by[id], lens = el('div', { className: 'lens' }), im = el('img', { src: `img/wall/${id}.webp`, alt: label(w), loading: 'lazy', width: Math.round(1000 * w.r), height: 1000 });
    const p = el('button', { type: 'button', className: 'work__p', ariaLabel: `${label(w)} 크게 보기`, onclick: () => openWork(w, pick.map((x) => by[x[0]])) }, im, lens);
    p.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = im.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, z = 2.6; lens.classList.add('on'); lens.style.left = `${x}px`; lens.style.top = `${y}px`; lens.style.backgroundImage = `url(img/wall/${id}.webp)`; lens.style.backgroundSize = `${r.width * z}px ${r.height * z}px`; lens.style.backgroundPosition = `${105 - x * z}px ${105 - y * z}px`; }); p.addEventListener('pointerleave', () => lens.classList.remove('on'));
    const n = el('article', { className: 'work' }, p, el('div', {}, el('h3', {}, w.t), el('p', { className: 'meta' }, [w.who, w.m].filter(Boolean).join(', ')), (say || w.s) && el('p', {}, say || w.s), q && el('blockquote', {}, q, el('cite', {}, from)))); wb.append(n); return n; });
  const slide = (i) => { at = (i + slides.length) % slides.length; slides.forEach((s, k) => { s.classList.toggle('on', k === at); s.inert = k !== at; }); $('[data-wn]').textContent = `${at + 1} / ${slides.length}`; }; slide(0);
  $('[data-prev]').addEventListener('click', () => slide(at - 1)); $('[data-next]').addEventListener('click', () => slide(at + 1));
  let sx = null; wb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true }); wb.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 60) slide(at + (d < 0 ? 1 : -1)); });

  /* 열네 개의 방. tools/rooms.sh가 정면 15프레임과 전진 23프레임을 한 장면으로 잇는다.
     영상은 한 번에 재생하고, 연도와 글만 문턱을 지날 때 바꾼다. */
  const sec = $('[data-rooms]'), vid = $('[data-walk]'), pic = $('[data-still]'), N = D.rooms.length;
  const years = $('[data-years]'), rb = $('[data-rplay]'), words = $('.rooms__p');
  const roomFrames = 38, entry = 5 / roomFrames;
  let room = -1, rIn = false, ready = false, asked = false, rstop = still, clock = 0;
  const description = () => {
    const story = S[D.rooms[room].y];
    $('[data-rl]').textContent = rstop ? story.s : story.h;
  };
  const show = (i) => {
    if (room === i) return;
    const changeTone = room >= 0 && (room >= 8) !== (i >= 8);
    room = i;
    const r = D.rooms[i];
    $('[data-rn]').textContent = `${r.no}, ${r.y}. ${r.date}`;
    $('[data-rt]').textContent = r.title;
    description();
    if (!ready) pic.src = `img/room/${r.y}.jpg`;
    sec.classList.toggle('rooms--day', i >= 8);
    [...years.children].forEach((b, k) => {
      b.classList.toggle('past', k < i);
      b.lastChild.style.transform = '';
      if (k === i) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    const b = years.children[i];
    if (years.scrollWidth > years.clientWidth) {
      years.scrollTo({ left: b.offsetLeft + (b.offsetWidth - years.clientWidth) / 2, behavior: still ? 'instant' : 'smooth' });
    }
    if (changeTone) wake();
  };
  const sync = () => {
    if (!ready || vid.seeking) return;
    const position = (vid.currentTime / vid.duration * N + entry) % N;
    show(Math.floor(position));
    years.children[room].lastChild.style.transform = `scaleX(${position - room})`;
  };
  const tick = () => {
    clock = 0;
    if (vid.paused) return;
    sync();
    clock = requestAnimationFrame(tick);
  };
  vid.addEventListener('playing', () => { if (!clock) clock = requestAnimationFrame(tick); });
  vid.addEventListener('seeked', sync);
  const setR = () => {
    rb.firstElementChild.className = rstop ? 'play' : 'pause';
    rb.setAttribute('aria-label', rstop ? '지난 전시 재생' : '지난 전시 멈춤');
    words.setAttribute('aria-live', rstop ? 'polite' : 'off');
    description();
  };
  const playback = () => {
    if (!ready) return;
    if (!rIn || rstop || document.hidden || $('dialog[open]')) {
      vid.pause();
      return;
    }
    vid.play().catch((e) => {
      if (e.name !== 'AbortError') { rstop = true; setR(); }
    });
  };
  const seekRoom = (i) => { vid.currentTime = i * vid.duration / N + .001; };
  const jumpTo = (i) => {
    show((i + N) % N);
    if (ready) seekRoom(room);
  };
  const load = async () => {
    if (asked) return;
    asked = true;
    const src = 'video/rooms-flow.mp4';
    // 부분 전송을 지원하지 않는 서버에서도 연도 버튼으로 바로 탐색한다.
    try {
      if (location.protocol === 'file:') vid.src = src;
      else {
        const response = await fetch(src);
        if (!response.ok) throw new Error(response.statusText);
        vid.src = URL.createObjectURL(await response.blob());
      }
    } catch { vid.src = src; }
    vid.load();
  };
  vid.addEventListener('loadeddata', () => {
    ready = true;
    if (room) seekRoom(room);
    vid.classList.add('on');
    playback();
  }, { once: true });
  vid.addEventListener('error', () => {
    ready = false;
    vid.classList.remove('on');
    pic.src = `img/room/${D.rooms[room].y}.jpg`;
    rb.hidden = true;
    rstop = true;
    setR();
  });
  new IntersectionObserver((es, o) => {
    if (es.at(-1).isIntersecting) { if (!still) load(); o.disconnect(); }
  }, { rootMargin: '150% 0px' }).observe(sec);
  new IntersectionObserver((es) => {
    rIn = es.at(-1).intersectionRatio >= .4;
    playback();
  }, { threshold: .4 }).observe(sec);
  document.addEventListener('visibilitychange', playback);
  const dialogs = new MutationObserver(playback);
  $$('dialog').forEach((d) => dialogs.observe(d, { attributes: true, attributeFilter: ['open'] }));
  D.rooms.forEach((r, i) => years.append(el('button', { type: 'button', onclick: () => jumpTo(i) }, String(r.y), el('s'))));
  show(0);
  setR();
  rb.addEventListener('click', () => {
    rstop = !rstop;
    if (!rstop) load();
    setR();
    playback();
  });
  $('[data-rprev]').addEventListener('click', () => jumpTo(room - 1));
  $('[data-rnext]').addEventListener('click', () => jumpTo(room + 1));
  let rx = null; sec.addEventListener('touchstart', (e) => { rx = e.target.closest('[data-years]') ? null : e.touches[0].clientX; }, { passive: true }); sec.addEventListener('touchend', (e) => { if (rx === null) return; const d = e.changedTouches[0].clientX - rx; if (Math.abs(d) > 60) jumpTo(room + (d < 0 ? 1 : -1)); });
  $('[data-ropen]').addEventListener('click', () => { const r = D.rooms[room], st = S[r.y], fs = D.films.filter((f) => f.y === r.y);
    sheet(el('h2', { id: 'sheetT' }, r.title), ...[st.s, ...st.p].map((t) => el('p', {}, t)), st.q && el('blockquote', {}, `“${st.q[0]}”`, el('footer', {}, st.q[1])), el('dl', {}, ...[['회차', r.no], ['기간', `${r.y}. ${r.date}`], ['장소', r.place], ['말씀', r.word], ['규모', r.scale], ['주관', r.host], ['영상', fs.length ? el('button', { type: 'button', className: 'link', onclick: () => film(fs[0]) }, fs[0].t, icon('arrow-right')) : '']].filter((x) => x[1]).map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b))))); });

  /* 자료실 */
  const box = $('[data-list]'), pages = $('[data-pages]'), q = $('[data-q]'), note = $('[data-ln]'), tabs = $('[data-tabs]'); let kind = 0, page = 0;
  const people = Object.entries(D.who).sort((a, b) => a[0].localeCompare(b[0], 'ko')), picOf = {}; works.forEach((w) => (picOf[w.who] ||= []).push(w));
  const KIND = [
    { n: '영상', all: D.films, per: 6, key: (f) => f.t + f.w + f.y, row: (f) => el('button', { type: 'button', className: 'rec', onclick: () => film(f) }, el('span', {}, `${f.y}년`), el('b', {}, f.t, icon('play')), el('small', {}, `${f.w}, ${f.d}`), el('img', { src: `img/film/${f.v}.webp`, alt: '', loading: 'lazy' })) },
    { n: '기사', all: D.press, per: 8, key: (p) => p.t + p.w + p.d, row: (p) => el('a', { className: 'rec', href: p.u, target: '_blank', rel: 'noopener' }, el('span', {}, p.d), el('b', {}, p.t, icon('arrow-up-right')), el('small', {}, p.w)) },
    { n: '작가', all: people, per: 56, key: (p) => p[0] + Object.values(p[1]).join(), row: ([n, ys]) => el('button', { type: 'button', className: picOf[n] ? 'has' : '', ariaPressed: 'false', onclick: (e) => { $$('button', box).forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget)); note.textContent = `${n}, ${Object.keys(ys).join(', ')}년 명단에 있습니다. ${[...new Set(Object.values(ys).filter(Boolean))].join(', ')}`; if (picOf[n]) openWork(picOf[n][0], picOf[n]); } }, n) }];
  const draw = () => { const K = KIND[kind], s = q.value.replace(/\s/g, ''), hit = K.all.filter((x) => K.key(x).replace(/\s/g, '').includes(s)), P = Math.ceil(hit.length / K.per); page = clamp(page, 0, Math.max(0, P - 1));
    [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', i === kind)); note.textContent = !hit.length ? '찾는 자료가 없습니다.' : s ? `${hit.length}건을 찾았습니다.` : kind === 2 ? '명단이 남은 일곱 해에 참여한 작가입니다. 점이 있는 이름을 누르면 그림이 열립니다.' : '';
    box.className = kind === 2 ? 'names' : ''; box.replaceChildren(...hit.slice(page * K.per, (page + 1) * K.per).map(K.row));
    pages.replaceChildren(...(P > 1 ? Array.from({ length: P }, (_, i) => { const b = el('button', { type: 'button', ariaLabel: `${i + 1}쪽`, onclick: () => { page = i; draw(); } }, String(i + 1)); if (i === page) b.setAttribute('aria-current', 'page'); return b; }) : [])); };
  KIND.forEach((K, i) => tabs.append(el('button', { type: 'button', onclick: () => { kind = i; page = 0; q.value = ''; draw(); } }, `${K.n} ${K.all.length}`))); q.addEventListener('input', () => { page = 0; draw(); }); draw();

  /* 대화상자 */
  const view = $('[data-view]'), sh = $('[data-sheet]'), stage = $('[data-stage]'); let seq = [], vi = 0;
  const sheet = (...k) => { $('[data-body]').replaceChildren(...k.filter(Boolean)); if (!sh.open) sh.showModal(); sh.scrollTop = 0; };
  /* 첫 배너. 연도를 골라도 페이지와 배너의 조작부는 바뀌지 않는다. */
  const picker = $('.yearpick'), toggle = $('.yearpick__toggle'), panel = $('#bannerYears');
  const grid = $('[data-year-grid]'), preview = $('[data-year-title]'), playingYear = $('[data-playing-year]');
  const chapters = D.rooms.slice();
  chapters.splice(2, 0, {y:2014, title:'영성수련회와 세미나', date:'06.14 백석대학교대학원', place:'10.11 횃불회관'});
  let selected = -1, hovered = -1, inHero = true, fallback = false;
  const caption = () => {
    const chapter = chapters[hovered >= 0 ? hovered : selected];
    preview.textContent = chapter ? chapter.title : '재생할 연도를 선택하세요';
  };
  function highlight(i) {
    selected = i;
    playingYear.textContent = chapters[i].y;
    [...grid.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    caption();
  }
  function syncBanner() {
    hall?.run(inHero && !paused && !document.hidden);
  }
  new IntersectionObserver(entries => { inHero = entries.at(-1).isIntersecting; syncBanner(); }).observe(canvas);
  document.addEventListener('visibilitychange', syncBanner);
  function seekFallback() {
    const y = chapters[selected].y;
    const i = D.rooms.findIndex(r => r.y >= y);
    intro.currentTime = y === 2014 ? i - .25 : i + .25;
    intro.playbackRate = .25;
    run(intro);
  }
  function useVideo() {
    if (fallback) return;
    fallback = true;
    hall?.run(false);
    hall = null;
    canvas.classList.remove('ready');
    intro.addEventListener('loadedmetadata', seekFallback, {once:true});
    intro.addEventListener('timeupdate', () => {
      if (!intro.duration || intro.seeking) return;
      const t = intro.currentTime;
      const i = t >= 1.75 && t < 2.24 ? 2 : D.rooms[Math.floor(t) % D.rooms.length].y - 2012;
      if (i !== selected) highlight(i);
    });
    intro.src = 'video/rooms.mp4';
  }
  canvas.addEventListener('webglcontextlost', useVideo, {once:true});
  async function playChapter(i) {
    hovered = -1;
    highlight(i);
    paused = false;
    setPause();
    if (fallback) { if (intro.readyState) seekFallback(); return; }
    if (!hall) {
      try {
        loading ||= import('./banner.js?v=near1').then(m => m.banner(canvas, chapters, highlight));
        hall = await loading;
      } catch { useVideo(); return; }
    }
    if (i !== selected) return;
    intro.pause();
    hall.select(i);
    syncBanner();
  }
  function yearMenu(open, returnFocus = false) {
    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    hovered = -1;
    caption();
    if (returnFocus) toggle.focus({preventScroll:true});
  }
  toggle.addEventListener('click', () => yearMenu(panel.hidden));
  chapters.forEach(({y, title}, i) => {
    const item = el('button', {type:'button', 'data-year':y, 'aria-pressed':'false',
      'aria-label':y + '년 ' + title + '부터 재생', onclick:() => {
        yearMenu(false, true);
        playChapter(i);
      }}, String(y));
    item.addEventListener('pointerenter', () => { hovered = i; caption(); });
    item.addEventListener('focus', () => { hovered = i; caption(); });
    grid.append(item);
  });
  grid.addEventListener('pointerleave', () => { hovered = -1; caption(); });
  picker.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) {
      e.preventDefault();
      yearMenu(false, true);
    } else if (e.target === toggle && ['ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault();
      yearMenu(true);
      grid.children[Math.max(0, selected)].focus({preventScroll:true});
    } else if (grid.contains(e.target)) {
      const i = [...grid.children].indexOf(e.target);
      const next = {ArrowLeft:i-1, ArrowRight:i+1, ArrowUp:i-5, ArrowDown:i+5,
        Home:0, End:chapters.length-1}[e.key];
      if (next !== undefined) { e.preventDefault(); grid.children[next]?.focus({preventScroll:true}); }
    }
  });
  const dismissYears = e => { if (!panel.hidden && !picker.contains(e.target)) yearMenu(false); };
  document.addEventListener('click', dismissYears);
  document.addEventListener('focusin', dismissYears);
  const film = (f) => { if (location.protocol === 'file:') return open(`https://www.youtube.com/watch?v=${f.v}`, '_blank', 'noopener'); sheet(el('h2', { id: 'sheetT' }, f.t), el('p', {}, `${f.y}년, ${f.w}, ${f.d}`), el('iframe', { src: `https://www.youtube-nocookie.com/embed/${f.v}?autoplay=1&rel=0`, title: f.t, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin' })); };
  const openWork = (w, list) => { seq = list; vi = list.indexOf(w); paint(); if (!view.open) view.showModal(); };
  const paint = () => { const w = seq[vi], im = $('[data-vi]'), l = $('[data-vl]'); stage.classList.remove('z'); im.src = `img/wall/${w.id}.webp`; im.alt = label(w); $('[data-vt]').textContent = w.v ? w.who : w.t; $('[data-vm]').textContent = w.v ? (w.t ? `2022년 온라인전 ‘${w.t}’의 대표 그림` : '2022년 온라인전의 대표 그림') : [w.who, w.m].filter(Boolean).join(', '); $('[data-vs]').textContent = w.s || ''; $('[data-vs]').hidden = !w.s; l.hidden = !w.v; if (w.v) l.href = `https://www.youtube.com/watch?v=${w.v}`; $('.view__n').hidden = seq.length < 2; };
  const prayerWork = $('[data-prayer-work]');
  prayerWork.addEventListener('click', () => {
    const painting = by[prayerWork.dataset.prayerWork];
    openWork(painting, [painting]);
  });
  /* 그림으로 드리는 기도. 관람자가 직접 넘길 때만 그림과 기도문을 바꾼다. */
  const meditation = $('#meditation'), picture = $('.meditation__image', meditation);
  const images = $$('[data-painting]', picture), collection = images.map((im) => by[im.dataset.painting]);
  const verses = {
    knm_b153: $('[data-verse]', meditation).innerHTML,
    oh07: '오늘 제 곁의 빈자리에<br>홀로 찾아온 이가<br>편히 앉게 하소서.',
    kjy2: '주님께 받은 평안이<br>제 붓끝을 타고<br>한 사람에게 닿게 하소서.'
  };
  let current = 0;
  const displayPainting = (index) => {
    current = (index + collection.length) % collection.length;
    const w = collection[current], home = $('[data-artist-home]', meditation);
    images.forEach((im, i) => { im.hidden = i !== current; });
    picture.setAttribute('aria-label', w.who + '의 ' + w.t + ' 크게 보기');
    $('[data-caption]', meditation).textContent = `${w.who}, 〈${w.t}〉, ${w.m.split(',')[0]}`;
    $('[data-number]', meditation).textContent = `${current + 1} / ${collection.length}`;
    $('[data-verse]', meditation).innerHTML = verses[w.id];
    home.href = $(`[data-artist="${w.who}"]`).href;
    $('span', home).textContent = w.who + ' 작가 홈페이지';
    if (!still) images[current].animate([{opacity:0}, {opacity:1}], {duration:420});
  };
  const enlarge = () => openWork(collection[current], collection);
  picture.addEventListener('click', enlarge);
  $('[data-enlarge]', meditation).addEventListener('click', enlarge);
  $$('[data-change]', meditation).forEach((b) => b.addEventListener('click', () => displayPainting(current + Number(b.dataset.change))));
  meditation.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      displayPainting(current + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  let startTouch;
  picture.addEventListener('touchstart', (e) => { startTouch = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
  picture.addEventListener('touchend', (e) => {
    if (!startTouch) return;
    const end = e.changedTouches[0], dx = end.clientX - startTouch.clientX;
    if (Math.abs(dx) > Math.max(50, Math.abs(end.clientY - startTouch.clientY))) {
      e.preventDefault();
      displayPainting(current + (dx < 0 ? 1 : -1));
    }
    startTouch = null;
  });
  view.addEventListener('close', () => { if (seq === collection && vi !== current) displayPainting(vi); });

  const step = (d) => { vi = (vi + d + seq.length) % seq.length; paint(); }; $('[data-vp]').addEventListener('click', () => step(-1)); $('[data-vn]').addEventListener('click', () => step(1));
  const zoomAt = (e) => { const r = stage.getBoundingClientRect(); $('[data-vi]').style.transformOrigin = `${clamp((e.clientX - r.left) / r.width, 0, 1) * 100}% ${clamp((e.clientY - r.top) / r.height, 0, 1) * 100}%`; }; stage.addEventListener('click', (e) => { zoomAt(e); stage.classList.toggle('z'); }); stage.addEventListener('pointermove', (e) => { if (stage.classList.contains('z')) zoomAt(e); });
  view.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
  [view, sh].forEach((d) => { $('[data-close]', d).addEventListener('click', () => d.close()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); }); sh.addEventListener('close', () => $('[data-body]').replaceChildren());

  /* 메뉴와 스크롤 */
  const nav = $('[data-nav]'), mb = $('[data-menu]'), artists = $('.artists', nav);
  const links = $$('#menu > a[href^="#"]', nav), spots = links.map((a) => $(a.hash));
  let raf = 0;
  const menu = (open) => {
    artists.open = false;
    nav.classList.toggle('open', open);
    mb.setAttribute('aria-expanded', open);
    mb.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    mb.firstElementChild.className = open ? 'x' : 'list';
  };
  mb.addEventListener('click', () => menu(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
  artists.addEventListener('toggle', () => {
    if (artists.open && nav.classList.contains('open')) {
      const panel = artists.parentElement;
      panel.scrollTop = panel.scrollHeight - panel.clientHeight;
    }
  });
  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target) && nav.classList.contains('open')) menu(false);
    else if (!artists.contains(e.target)) artists.open = false;
  });
  document.addEventListener('focusin', (e) => {
    if (!artists.contains(e.target)) artists.open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (artists.open) {
      artists.open = false;
      $('summary', artists).focus();
    } else if (nav.classList.contains('open')) {
      menu(false);
      mb.focus();
    }
  });
  matchMedia('(max-width:900px)').addEventListener('change', () => menu(false));
  const frame = () => { raf = 0; const y = scrollY, top = sec.offsetTop, H = innerHeight, inRoom = y >= top - 60 && y < top + 60;
    nav.classList.toggle('on', y > H - 80 && !inRoom); nav.style.color = inRoom && room >= 8 ? 'var(--ink)' : '';
    let k = -1; spots.forEach((s, i) => { if (s.getBoundingClientRect().top < H * .4) k = i; }); links.forEach((a, i) => (i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); };
  const wake = () => { raf ||= requestAnimationFrame(frame); }; addEventListener('scroll', wake, { passive: true }); addEventListener('resize', () => { span(); wake(); }); addEventListener('load', () => { span(); wake(); }); wake();
  if (!still) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' }); $$('.invite__t,.invite figure,.wall__h,.works__h,.works__b,.prayer figure,.prayer__text,.library>em,.library>h2,.meditation__inner,.visit__t,.goes__t').forEach((n) => { n.classList.add('rv'); io.observe(n); }); }
})();
