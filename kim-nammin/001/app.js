(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. 첫 화면: 그림에서 동그랗게 떠낸 조각이 흩어졌다가 제자리로 모인다.
        가운데 빈 자리(두 얼굴)는 마지막에 채우고, 다 모이면 원작 사진을 그대로 보인다. */
  (function () {
    var hero = $('.hero'), img = $('.hero__pic img'), cv = $('.hero__cv'), again = $('#again'), ctx = cv.getContext && cv.getContext('2d'), raf = 0, limit = 0;
    function open() { cancelAnimationFrame(raf); clearTimeout(limit); hero.classList.add('is-open'); again.hidden = calm || !ctx; }
    function bloom() {
      cancelAnimationFrame(raf); clearTimeout(limit); again.hidden = true;
      var H = hero.getBoundingClientRect(), P = img.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5), S = P.width;
      if (!S) return open();
      hero.classList.remove('is-open'); cv.style.transition = 'none'; cv.style.opacity = 1;
      cv.width = H.width * dpr; cv.height = H.height * dpr;
      var ox = P.left - H.left, oy = P.top - H.top, keep = $$('.hero__say, .hero .btns, .hero figcaption').map(function (el) { var q = el.getBoundingClientRect(); return [q.left - H.left - 24, q.top - H.top - 24, q.right - H.left + 24, q.bottom - H.top + 24]; }), n = 19, cell = S / n, k = img.naturalWidth / S, bits = [];
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        var cx = (x + .5 + (Math.random() - .5) * .5) * cell, cy = (y + .5 + (Math.random() - .5) * .5) * cell, r = cell * (.78 + Math.random() * .34);
        var c = document.createElement('canvas'), q = c.getContext('2d'), px = Math.ceil(r * 2 * dpr); c.width = c.height = px;
        q.beginPath(); q.arc(px / 2, px / 2, px / 2 - 1, 0, 7); q.clip();
        q.drawImage(img, (cx - r) * k, (cy - r) * k, r * 2 * k, r * 2 * k, 0, 0, px, px);
        var far = Math.min(1, Math.hypot((cx / S - .5) * 1.9, cy / S - .52) * 1.5);   /* 가운데일수록 늦게 */
        for (var go = 0, sx, sy; go < 12; go++) { sx = Math.random() * H.width; sy = Math.random() * H.height; if (!keep.some(function (q) { return sx > q[0] && sx < q[2] && sy > q[1] && sy < q[3]; })) break; }   /* 글자 위에는 뿌리지 않는다 */
        bits.push({ c: c, r: r, x: ox + cx, y: oy + cy, sx: sx, sy: sy, at: 500 + (1 - far) * 1500 + Math.random() * 350, tilt: (Math.random() - .5) * 2, s: .35 + Math.random() * .65 });
      }
      bits.sort(function (a, b) { return a.at - b.at; });
      var t0 = 0, LONG = 1500, end = bits[bits.length - 1].at + LONG;
      function frame(t) {
        if (!t0) t0 = t; var e = t - t0;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, H.width, H.height);
        bits.forEach(function (b) {
          var p = Math.max(0, Math.min(1, (e - b.at) / LONG)), m = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, grow = Math.min(1, e / 700);
          var sway = (1 - m) * 14, X = b.sx + (b.x - b.sx) * m + Math.sin(e / 700 + b.tilt * 9) * sway, Y = b.sy + (b.y - b.sy) * m + Math.cos(e / 900 + b.tilt * 7) * sway, R = b.r * (b.s + (1 - b.s) * m) * grow;
          ctx.save(); ctx.translate(X, Y); ctx.rotate(b.tilt * (1 - m)); ctx.drawImage(b.c, -R, -R, R * 2, R * 2); ctx.restore();
        });
        if (e < end) raf = requestAnimationFrame(frame);
        else { open(); cv.style.transition = 'opacity .9s .3s'; cv.style.opacity = 0; }
      }
      raf = requestAnimationFrame(frame);
      limit = setTimeout(function () { open(); cv.style.opacity = 0; }, end + 3000);   /* 느린 기기에서도 그림은 꼭 보인다 */
    }
    function start() { if (calm || !ctx || scrollY > innerHeight * .6) open(); else bloom(); }
    if (img.complete && img.naturalWidth) start(); else { img.addEventListener('load', start, { once: true }); img.addEventListener('error', open, { once: true }); }
    again.addEventListener('click', bloom);
    var w = innerWidth; addEventListener('resize', function () { if (innerWidth !== w) { w = innerWidth; if (!hero.classList.contains('is-open')) { open(); cv.style.opacity = 0; } } });
  })();

  /* 2. 숨은 얼굴 */
  $$('[data-faces]').forEach(function (b) {
    var pic = $('#faces-' + b.dataset.faces);
    b.addEventListener('click', function () {
      var on = pic.classList.toggle('is-on'), r = pic.getBoundingClientRect(); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '윤곽선 지우기' : '숨은 얼굴 보기';
      if (on && (r.top < 0 || r.bottom > innerHeight)) pic.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    });
  });

  /* 3. 머리글: 바로 아래 놓인 구역의 색을 따라간다 */
  var hd = $('.hd'), secs = $$('main > section'), links = $$('.hd nav a'), btn = $('.hd__btn');
  function paint() {
    var y = hd.offsetHeight + 2, now = secs[0];
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= y) now = s; });
    var c = getComputedStyle(now), id = now.dataset.nav || now.id;
    hd.style.setProperty('--hg', c.getPropertyValue('--g')); hd.style.setProperty('--hi', c.getPropertyValue('--i'));
    links.forEach(function (a) { if (a.hash === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  var tick = 0;
  addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(function () { tick = 0; paint(); }); }, { passive: true });
  addEventListener('resize', paint); paint();
  function menu(open) { document.body.style.overflow = open ? 'hidden' : ''; hd.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? '닫기' : '메뉴'; }
  btn.addEventListener('click', function () { menu(!hd.classList.contains('is-open')); });
  links.forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && hd.classList.contains('is-open')) { menu(false); btn.focus(); } });

  /* 4. 한 생애: 보이는 그림의 색으로 구역 전체가 바뀐다 */
  (function () {
    var sec = $('.path'), track = $('.path__track'), rooms = $$('.verse'), prev = $('#prev'), next = $('#next'), num = $('.path__nav span'), cur = -1;
    function mark(i) {
      if (i === cur || !rooms[i]) return; cur = i;
      ['--g', '--i', '--a'].forEach(function (v) { sec.style.setProperty(v, rooms[i].style.getPropertyValue(v)); });
      num.textContent = (i + 1) + ' / ' + rooms.length; prev.disabled = i === 0; next.disabled = i === rooms.length - 1; paint();
    }
    function go(i) { i = Math.max(0, Math.min(rooms.length - 1, i)); track.scrollTo({ left: i * track.clientWidth, behavior: calm ? 'auto' : 'smooth' }); }
    track.addEventListener('scroll', function () { mark(Math.round(track.scrollLeft / track.clientWidth)); }, { passive: true });
    addEventListener('resize', function () { track.scrollTo({ left: cur * track.clientWidth, behavior: 'instant' }); });
    prev.addEventListener('click', function () { go(cur - 1); }); next.addEventListener('click', function () { go(cur + 1); });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(cur + (e.key === 'ArrowRight' ? 1 : -1)); } });
    mark(0);
  })();

  /* 5. 작품 고르기와 크게 보기 */
  (function () {
    var items = $$('.wall li'), segs = $$('.seg button'), view = $('.view'), big = $('.view__pic img'), cap = $('.view__bar p'), at = 0;
    function pick(b) { segs.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); items.forEach(function (li) { li.hidden = b.dataset.s !== 'all' && li.dataset.s !== b.dataset.s; }); }
    segs.forEach(function (b) { b.addEventListener('click', function () { pick(b); }); });
    function shown() { return items.filter(function (li) { return !li.hidden; }); }
    function show(li) {
      var im = $('img', li); at = shown().indexOf(li);
      view.style.setProperty('--g', li.dataset.g); view.style.setProperty('--i', li.dataset.i); view.style.setProperty('--a', li.dataset.i);
      big.src = im.dataset.full; big.alt = im.alt; big.width = im.dataset.w; big.height = im.dataset.h; cap.innerHTML = $('span', li).innerHTML;
    }
    function step(d) { var l = shown(); show(l[(at + d + l.length) % l.length]); }
    function open(li) { if (li.hidden) pick(segs[0]); show(li); view.showModal(); document.documentElement.style.overflow = 'hidden'; $('#vClose').focus({ preventScroll: true }); }
    items.forEach(function (li) { $('button', li).addEventListener('click', function () { open(li); }); });
    $$('[data-open]').forEach(function (b) { b.addEventListener('click', function () { open(document.getElementById(b.dataset.open)); }); });
    view.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
    $('#vPrev').addEventListener('click', function () { step(-1); }); $('#vNext').addEventListener('click', function () { step(1); }); $('#vClose').addEventListener('click', function () { view.close(); });
    view.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  })();
})();
