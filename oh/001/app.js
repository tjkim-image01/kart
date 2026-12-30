(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. 그림이 조각으로 맞춰진다: v 는 세로 조각, h 는 가로 조각, 그 밖에는 그대로 보인다 */
  function build(fig) {
    if (fig.dataset.go) return; fig.dataset.go = '1';
    var pic = $('.build__pic', fig), img = $('img', pic), dir = fig.dataset.build;
    function done() { fig.classList.add('is-built'); }
    if (calm || !pic.animate) return done();
    function run() {
      var n = dir === 'h' ? 13 : 19, box = document.createElement('div'), last;
      box.className = 'build__slats'; box.setAttribute('aria-hidden', 'true');
      for (var k = 0; k < n; k++) {
        var s = document.createElement('i'), at = k / (n - 1) * 100 + '%';
        s.style.backgroundImage = 'url("' + (img.currentSrc || img.src) + '")';
        s.style.backgroundSize = dir === 'h' ? '100% ' + n * 100 + '%' : n * 100 + '% 100%';
        s.style.backgroundPosition = dir === 'h' ? '0 ' + at : at + ' 0';
        box.appendChild(s);
        var off = (k % 2 ? 104 : -104) + '%', order = (k * 7) % n;
        last = s.animate([{ transform: dir === 'h' ? 'translateX(' + off + ')' : 'translateY(' + off + ')' }, { transform: 'none' }],
          { duration: 1000, delay: 60 * order, easing: 'cubic-bezier(.2,.75,.15,1)', fill: 'backwards' });
      }
      pic.appendChild(box);
      setTimeout(function () { done(); box.remove(); }, 1000 + 60 * n);
    }
    if (img.complete) run(); else { img.addEventListener('load', run, { once: true }); img.addEventListener('error', done, { once: true }); }
  }
  var figs = $$('[data-build]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); build(x.target); } }); }, { threshold: 0.25 });
    figs.forEach(function (f) { io.observe(f); });
  } else figs.forEach(function (f) { f.classList.add('is-built'); });

  /* 2. 머리글: 바로 아래에 놓인 구역의 색을 따라간다 */
  var hd = $('.hd'), secs = $$('main > section'), links = $$('.hd nav a'), btn = $('.hd__btn');
  function paint() {
    var y = hd.offsetHeight + 2, now = secs[0];
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= y) now = s; });
    var c = getComputedStyle(now);
    hd.style.setProperty('--hg', c.getPropertyValue('--g')); hd.style.setProperty('--hi', c.getPropertyValue('--i'));
    links.forEach(function (a) { if (a.hash === '#' + now.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  var tick = 0;
  addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(function () { tick = 0; paint(); }); }, { passive: true });
  addEventListener('resize', paint); paint();
  function menu(open) { document.body.style.overflow = open ? 'hidden' : ''; hd.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? '닫기' : '메뉴'; }
  btn.addEventListener('click', function () { menu(!hd.classList.contains('is-open')); });
  links.forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && hd.classList.contains('is-open')) { menu(false); btn.focus(); } });

  /* 주소에 구역 이름이 붙어 열리면, 글꼴과 버튼이 자리를 잡은 뒤 그 자리로 다시 맞춘다 */
  if (location.hash) (function () {
    var held = false, to = document.getElementById(location.hash.slice(1));
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (e) { addEventListener(e, function () { held = true; }, { once: true, passive: true }); });
    function land() { if (to && !held) to.scrollIntoView({ behavior: 'instant' }); }
    function free() { land(); requestAnimationFrame(function () { document.documentElement.style.scrollBehavior = ''; }); }
    addEventListener('load', function () { land(); if (document.fonts) document.fonts.ready.then(free); else free(); });
  })();

  /* 3. 바뀐 바탕색: 보이는 작품의 색으로 구역 전체가 바뀐다 */
  (function () {
    var sec = $('.path'), track = $('.path__track'), rooms = $$('.room'), tabs = $$('.path__steps button'), prev = $('#prev'), next = $('#next'), cur = -1;
    function mark(i) {
      if (i === cur) return; cur = i;
      ['--g', '--i', '--a'].forEach(function (v) { sec.style.setProperty(v, rooms[i].style.getPropertyValue(v)); });
      tabs.forEach(function (t, k) { if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
      prev.disabled = i === 0; next.disabled = i === rooms.length - 1; paint();
    }
    function go(i) { i = Math.max(0, Math.min(rooms.length - 1, i)); track.scrollTo({ left: i * track.clientWidth, behavior: calm ? 'auto' : 'smooth' }); }
    function sync() { mark(Math.round(track.scrollLeft / track.clientWidth)); }
    track.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', function () { track.scrollTo({ left: cur * track.clientWidth, behavior: 'auto' }); });
    tabs.forEach(function (t, k) { t.addEventListener('click', function () { go(k); }); });
    prev.addEventListener('click', function () { go(cur - 1); }); next.addEventListener('click', function () { go(cur + 1); });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(cur + (e.key === 'ArrowRight' ? 1 : -1)); } });
    sync();
  })();

  /* 4. 작품 고르기, 크게 보기, 오디오 가이드. 해설은 audio/guide.js 에서 읽는다(관리 화면이 만든다) */
  (function () {
    var items = $$('.wall li'), say = $('.works__say'), segs = $$('.seg button'), view = $('.view'), big = $('.view__pic img'), cap = $('.view__bar p'), at = 0;
    var au = $('#vAudio'), box = $('.play'), pb = $('#vPlay'), seek = $('#vSeek'), time = $('#vTime'), tb = $('#vText'), side = $('.view__text'), tour = false, wait = 0, now = null, drag = false;
    var talk = {}; ((window.OH_GUIDE || {}).items || []).forEach(function (g) { if (g.public && g.src) talk[g.id] = g; });
    function mmss(s) { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
    function pick(b) {
      segs.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      items.forEach(function (li) { li.hidden = b.dataset.s !== 'all' && li.dataset.s !== b.dataset.s; });
      say.textContent = b.dataset.say; count();
    }
    segs.forEach(function (b) { b.addEventListener('click', function () { pick(b); }); });
    function shown() { return items.filter(function (li) { return !li.hidden; }); }
    function guided() { return shown().filter(function (li) { return talk[li.id]; }); }
    function count() {
      var l = guided(), sum = l.reduce(function (n, li) { return n + talk[li.id].seconds; }, 0);
      $('.tour').hidden = !l.length; $('.tour span').textContent = l.length + '점, ' + Math.max(1, Math.round(sum / 60)) + '분';
    }
    function draw() {
      var d = now ? (isFinite(au.duration) && au.duration || now.seconds) : 0;
      seek.max = d; if (!drag) seek.value = au.currentTime;
      seek.style.setProperty('--p', d ? seek.value / d * 100 + '%' : '0%'); seek.setAttribute('aria-valuetext', mmss(seek.value) + ' / ' + mmss(d));
      time.textContent = mmss(seek.value) + ' / ' + mmss(d);
    }
    function label() { pb.textContent = !au.paused ? '멈춤' : au.currentTime > 0 && !au.ended ? '이어 듣기' : '해설 듣기'; }
    function play() { clearTimeout(wait); au.play().catch(function (e) { if (e.name !== 'AbortError') { time.textContent = '소리를 불러오지 못했습니다'; label(); } }); }
    function show(li, start) {
      var im = $('img', li), on = !au.paused; clearTimeout(wait);
      at = shown().indexOf(li);
      ['--g', '--i', '--a'].forEach(function (v) { view.style.setProperty(v, v === '--g' ? li.dataset.g : li.dataset.i); });
      big.src = im.dataset.full; big.alt = im.alt; big.width = im.dataset.w; big.height = im.dataset.h;
      cap.innerHTML = $('span', li).innerHTML;
      now = talk[li.id] || null; au.pause(); box.hidden = tb.hidden = !now; if (!now) text(false);
      if (now) {
        au.src = now.src; $('h2', side).textContent = now.title; side.scrollTop = 0;
        $('div', side).replaceChildren.apply($('div', side), now.text.split(/\n\s*\n/).map(function (t) { var p = document.createElement('p'); p.textContent = t; return p; }));
        if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: now.title, artist: '오영숙 오디오 가이드', artwork: [{ src: im.src, type: 'image/webp' }] });
        if (start || on) play();
      } else au.removeAttribute('src');
      label(); draw();
    }
    function step(d, start) { var l = shown(); show(l[(at + d + l.length) % l.length], start); }
    function open(li, start) { if (li.hidden) pick(segs[0]); if (!view.open) view.showModal(); document.documentElement.style.overflow = 'hidden'; show(li, start); (start ? pb : $('#vClose')).focus({ preventScroll: true }); }
    function text(on) { side.hidden = !on; view.classList.toggle('has-text', on); tb.setAttribute('aria-expanded', String(on)); tb.textContent = on ? '대본 닫기' : '대본'; }
    items.forEach(function (li) { $('.open', li).addEventListener('click', function () { tour = false; open(li); }); });
    $$('[data-listen]').forEach(function (b) {
      var g = talk[b.dataset.listen], li = document.getElementById(b.dataset.listen); if (!g || !li) return;
      b.hidden = false; b.textContent = '해설 듣기 ' + mmss(g.seconds); b.setAttribute('aria-label', g.title + ', 해설 듣기');
      b.addEventListener('click', function () { tour = false; open(li, true); });
    });
    $('#tour').addEventListener('click', function () { tour = true; open(guided()[0], true); });
    view.addEventListener('close', function () { clearTimeout(wait); au.pause(); tour = false; text(false); document.documentElement.style.overflow = ''; });
    $('#vPrev').addEventListener('click', function () { step(-1); }); $('#vNext').addEventListener('click', function () { step(1); });
    $('#vClose').addEventListener('click', function () { view.close(); });
    tb.addEventListener('click', function () { text(side.hidden); });
    pb.addEventListener('click', function () { if (au.paused) play(); else au.pause(); });
    seek.addEventListener('input', function () { drag = true; draw(); });
    seek.addEventListener('change', function () { drag = false; au.currentTime = +seek.value; draw(); });
    au.addEventListener('timeupdate', draw); au.addEventListener('loadedmetadata', draw);
    ['play', 'pause'].forEach(function (e) { au.addEventListener(e, label); });
    au.addEventListener('ended', function () {
      label(); if (!tour) return;
      var l = shown(), k = at + 1; while (l[k] && !talk[l[k].id]) k++;
      if (l[k]) wait = setTimeout(function () { show(l[k], true); }, 1500); else tour = false;
    });
    view.addEventListener('keydown', function (e) { if (e.target === seek) return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
    count();
  })();

  /* 5. 이메일 복사 */
  $('#copy').addEventListener('click', function () {
    var b = this, say = function (t) { b.textContent = t; setTimeout(function () { b.textContent = '주소 복사'; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText('5osook@hanmail.net').then(function () { say('복사했습니다'); }, function () { say('복사하지 못했습니다'); });
    else say('복사하지 못했습니다');
  });
})();
