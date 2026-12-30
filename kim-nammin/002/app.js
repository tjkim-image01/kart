(function () {
  'use strict';
  var root = document.documentElement, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fx = root.classList.contains('fx'), small = innerWidth < 861;
  var cl = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, ss = function (a, b, v) { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

  /* 보일 때만 도는 고리 */
  function loop(el, fn) {
    var on = false, id = 0, last = 0;
    function f(t) { if (!on) return; id = requestAnimationFrame(f); fn(t, Math.min(50, t - (last || t))); last = t; }
    new IntersectionObserver(function (e) { var v = e[e.length - 1].isIntersecting; if (v && !on) { on = true; last = 0; id = requestAnimationFrame(f); } else if (!v) { on = false; cancelAnimationFrame(id); } }, { rootMargin: '80px' }).observe(el);
  }
  function loaded(imgs) { return Promise.all(imgs.map(function (im) { return im.complete && im.naturalWidth ? im : new Promise(function (ok, no) { im.addEventListener('load', function () { ok(im); }); im.addEventListener('error', no); }); })); }
  function box(el, ref) { var a = el.getBoundingClientRect(), b = ref.getBoundingClientRect(); return [a.left - b.left, a.top - b.top, a.width, a.height]; }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, t) { a = rgb(a); b = rgb(b); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join() + ')'; }

  /* 1. 광야 세 점 */
  (function () {
    if (!fx) return;
    var st = $('.stage'), pin = $('.stage__pin'), cv = $('.grain', pin), sc = $$('.sc', pin), im = sc.map(function (s) { return $('img', s); }), tx = sc.map(function (s) { return $('.sc__txt', s); }), cap = sc.map(function (s) { return $('figcaption', s); });
    var bg = sc.map(function (s) { return s.style.getPropertyValue('--g').trim(); });
    var HOLD = [.3, .55, .45], TR = 1.25, LEN = HOLD[0] + HOLD[1] + HOLD[2] + TR * 2, q = -1, t0 = 0, R, mx = -999, my = -999, hov = 0, over = false, g;
    st.style.height = 'calc(' + (LEN + 1) * 100 + 'svh)';
    function rects() { R = im.map(function (i) { return box(i, pin); }); }
    function fail() { root.classList.remove('fx'); st.style.height = ''; $$('.sc, .sc *, .note *').forEach(function (e) { e.style.opacity = e.style.transform = e.style.visibility = ''; e.inert = false; }); }
    im.slice(1).forEach(function (i) { i.style.opacity = 0; }); im[0].style.opacity = 0;
    sc.forEach(function (s, i) { if (i) { s.inert = true; s.style.visibility = 'hidden'; } });
    loaded(im).then(function () {
      try { g = new Grain(cv, im, small ? 170 : 290); } catch (e) { console.error(e); return fail(); }
      cv.addEventListener('webglcontextlost', fail);
      rects(); addEventListener('resize', function () { g.size(); rects(); });
      document.fonts && document.fonts.ready.then(rects);
      pin.addEventListener('pointermove', function (e) { var b = pin.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; over = e.pointerType === 'mouse'; }); pin.addEventListener('pointerleave', function () { over = false; });
      loop(st, function (t, dt) {
        if (!t0) t0 = t;
        var y = cl(-st.getBoundingClientRect().top / (st.offsetHeight - pin.offsetHeight), 0, 1) * LEN;
        q = q < 0 ? y : q + (y - q) * (1 - Math.exp(-dt / 130));
        if (Math.abs(q - y) < .0005) q = y;
        var a = 0, p = 0, z = q - HOLD[0];
        if (z > 0) { p = z / TR; if (p >= 1) { a = 1; p = 0; z -= TR + HOLD[1]; if (z > 0) { p = z / TR; if (p >= 1) { a = 2; p = 0; } } } }
        var b = Math.min(2, a + 1), intro = cl((t - t0 - 250) / 5200, 0, 1); if (y > .5) { t0 = Math.min(t0, t - 6000); intro = 1; }
        var born = ss(.86, 1, intro);
        im.forEach(function (el, i) { el.style.opacity = i === a ? (1 - ss(0, .07, p)) * (i ? 1 : born) : i === b && a !== b ? ss(.93, 1, p) : 0; });
        sc.forEach(function (s, i) {
          var o = i === a ? 1 - ss(.02, .26, p) : i === b && a !== b ? ss(.74, .98, p) : 0;
          s.style.visibility = o > .01 || (i === b && p > .9) ? 'visible' : 'hidden'; s.inert = o < .5;
          tx[i].style.opacity = o; tx[i].style.transform = 'translateY(' + (i === a ? -p * 60 : (1 - o) * 34) + 'px)'; cap[i].style.opacity = o * (i ? 1 : born);
        });
        var m = ss(.25, .75, p); st.style.setProperty('--g', mix(bg[a], bg[b], m));
        if (Math.floor(t / 150) !== Math.floor((t - dt) / 150)) paint();
        hov += ((over && !p && born === 1 ? 1 : 0) - hov) * .08;
        g.draw({ a: a, b: b, ra: R[a], rb: R[b], p: p, intro: intro, time: t / 1000, show: p > 0 ? 1 : 1 - born, hov: hov, mx: mx, my: my, dustA: 1 });
      });
    }).catch(fail);
  })();

  /* 2. 두 얼굴의 윤곽: 처음 보일 때 한 번 저절로 그어진다 */
  (function () {
    var b = $('#trace'), two = $$('.tr'), touched = false;
    function set(on) { two.forEach(function (t) { t.classList.toggle('is-on', on); }); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '윤곽 지우기' : '두 얼굴의 윤곽 그리기'; }
    b.addEventListener('click', function () { touched = true; set(b.getAttribute('aria-pressed') !== 'true'); });
    if (!calm) { var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); setTimeout(function () { if (touched) return; set(true); }, 900); } }, { threshold: .7 }); io.observe(two[0]); }
  })();

  /* 3. 물감의 결 */
  (function () {
    var wrap = $('.lamp'), img = $('img', wrap), cv = $('canvas', wrap), say = $('.touch__say'), cap = $('#lampCap'), pick = $('.pick'), full = $('#full'), lamp = null, lx = .3, ly = .3, tx = .3, ty = .3, hand = 0, f = 0, F = 0, cur;
    try { lamp = new Lamp(cv); if (!lamp.draw) lamp = null; } catch (e) { console.error(e); }
    if (!lamp) { cv.remove(); full.hidden = true; $('.touch .hint').hidden = true; }
    var bs = LAMPS.map(function (o) { var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<img src="img/' + o.id + '-s.webp" alt="" loading="lazy"><span>' + o.t + ' <small>' + o.c.slice(0, 4) + '</small></span>'; b.addEventListener('click', function () { go(o, b); }); pick.append(b); return b; });
    function go(o, b) {
      cur = o; bs.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); say.textContent = o.d; cap.innerHTML = '<i lang="en">' + o.t + '</i> ' + o.c;
      var w = WORKS.find(function (x) { return x.id === o.id; }); img.alt = o.t + '. ' + w.a;
      var n = new Image(); n.onload = function () { if (cur !== o) return; img.src = n.src; if (lamp) lamp.image(n); wrap.classList.add('is-on'); }; n.src = 'img/' + o.id + '.webp';
    }
    go(LAMPS[0], bs[0]);
    full.addEventListener('click', function () { F = F ? 0 : 1; full.setAttribute('aria-pressed', String(!!F)); full.textContent = F ? '불 끄고 빛으로 보기' : '불 켜고 원작 보기'; });
    if (!lamp) return;
    wrap.addEventListener('pointermove', function (e) { var r = wrap.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; hand = performance.now(); });
    loop(wrap, function (t, dt) {
      if (performance.now() - hand > 2600 && !calm) { tx = .5 + Math.cos(t / 2900) * .44; ty = .46 + Math.sin(t / 2100) * .36; }
      var k = 1 - Math.exp(-dt / 160); lx += (tx - lx) * k; ly += (ty - ly) * k; f += (F - f) * (1 - Math.exp(-dt / 260));
      if (lamp.ready) { lamp.draw(lx, ly, f); wrap.classList.add('is-lit'); }
    });
  })();

  /* 4. 백쉰셋 */
  (function () {
    var sec = $('.sea'), cv = $('.sea__cv'), c = cv.getContext('2d'), W, H, d, mx = -9999, my = 0, S = [], txt = $('.sea__txt'), B;
    function size() { d = Math.min(devicePixelRatio || 1, 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; B = box(txt, sec); if (calm && S.length) draw(0); }
    size(); addEventListener('resize', size); document.fonts && document.fonts.ready.then(size);
    for (var i = 0; i < 153; i++) S.push({ x: Math.random() * W, y: Math.random() * H, a: Math.random() * .8 - .4, v: 26 + Math.random() * 30, z: .35 + Math.random() * .65, w: Math.random() * 6 });
    sec.addEventListener('pointermove', function (e) { var b = sec.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; }); sec.addEventListener('pointerleave', function () { mx = -9999; });
    function draw(t, dt) {
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); dt = (dt || 0) / 1000; var T = t / 1000;
      var cx = W * (.5 + .34 * Math.cos(T * .13)), cy = H * (.5 + .3 * Math.sin(T * .19));
      S.forEach(function (s) {
        var want = Math.atan2(cy - s.y, cx - s.x) + 1.25 + Math.sin(s.x * .004 + T * .3 + s.w * .2) * .7, dx = s.x - mx, dy = s.y - my, r = Math.hypot(dx, dy), sp = s.v;
        if (r < 170) { want = Math.atan2(dy, dx); sp *= 2.4; }
        var df = Math.atan2(Math.sin(want - s.a), Math.cos(want - s.a)); s.a += df * dt * (r < 170 ? 4 : .9);
        s.x += Math.cos(s.a) * sp * dt; s.y += Math.sin(s.a) * sp * dt;
        if (s.x < -40) s.x = W + 40; if (s.x > W + 40) s.x = -40; if (s.y < -40) s.y = H + 40; if (s.y > H + 40) s.y = -40;
        var L = (small ? 11 : 17) * s.z, wag = Math.sin(T * 5 + s.w) * .16;
        c.save(); c.translate(s.x, s.y); c.rotate(s.a + wag * .4); var out = Math.max(B[0] - 20 - s.x, s.x - B[0] - B[2] - 20, B[1] - 10 - s.y, s.y - B[1] - B[3] - 20); c.globalAlpha = (.16 + s.z * .5) * (.16 + .84 * ss(-10, 50, out)); c.fillStyle = '#DCE9E6';
        c.beginPath(); c.moveTo(L, 0); c.quadraticCurveTo(0, -L * .34, -L, wag * L * .8); c.quadraticCurveTo(0, L * .34, L, 0); c.fill(); c.restore();
      });
    }
    if (calm) draw(0); else loop(sec, draw);
  })();

  /* 5. 그림 벽과 목록 */
  var open;
  (function () {
    var rows = $$('.row'), list = $('.list'), peek = $('.peek'), pim = $('img', peek), hold = $('#hold'), stop = calm;
    WORKS.forEach(function (w) {
      var li = document.createElement('li'); li.innerHTML = '<button type="button"><img src="img/' + w.id + '-s.webp" alt="" loading="lazy"' + (w.fan ? ' class="fan"' : '') + '><b>' + w.t + '</b><span>' + [w.y || w.o, w.s, w.m].filter(Boolean).join(', ') + '</span></button>';
      var b = li.firstChild; b.addEventListener('click', function () { open(w.id); });
      b.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; pim.src = 'img/' + w.id + '-s.webp'; pim.className = w.fan ? 'fan' : ''; peek.classList.add('is-on'); }); b.addEventListener('pointerleave', function () { peek.classList.remove('is-on'); });
      list.append(li);
    });
    var px = 0, py = 0; list.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; peek.style.transform = 'translate(' + Math.min(px + 34, innerWidth - 330) + 'px,' + cl(py - 150, 16, innerHeight - 330) + 'px)'; });
    var R = rows.map(function (row, n) {
      var half = WORKS.filter(function (w, i) { return i % 2 === n; }), html = half.map(function (w) { return '<div class="cell' + (w.fan ? ' fan' : '') + '" data-id="' + w.id + '" style="--r:' + w.r + '"><img src="img/' + w.id + (w.r > 1.2 ? '' : '-s') + '.webp" alt="" draggable="false"></div>'; }).join('');
      row.innerHTML = '<div class="strip">' + html + html + html + '</div>'; var s = row.firstChild, o = { x: n ? -300 : 0, v: n ? 18 : -18, push: 0, s: s, down: null };
      row.addEventListener('pointerdown', function (e) { o.down = { x: e.clientX, m: 0, id: e.target.closest('.cell') }; });
      row.addEventListener('pointermove', function (e) { if (!o.down) return; var dx = e.clientX - o.down.x; o.down.x = e.clientX; o.down.m += Math.abs(dx); o.x += dx; o.push = dx * 60; if (o.down.m > 6 && !row.hasPointerCapture(e.pointerId)) row.setPointerCapture(e.pointerId); if (calm) place(o); });
      ['pointerup', 'pointercancel'].forEach(function (k) { row.addEventListener(k, function (e) { var d = o.down; o.down = null; if (k === 'pointerup' && d && d.m < 7 && d.id) open(d.id.dataset.id); }); });
      row.addEventListener('pointerleave', function () { if (o.down && o.down.m < 7) o.down = null; o.over = false; }); row.addEventListener('pointerenter', function (e) { o.over = e.pointerType === 'mouse'; });
      return o;
    });
    function place(o) { var w = o.s.scrollWidth / 3; if (w) o.x = ((o.x % w) - w) % w; o.s.style.transform = 'translate3d(' + o.x + 'px,0,0)'; }
    R.forEach(place);
    if (calm) hold.hidden = true;
    hold.addEventListener('click', function () { stop = !stop; hold.setAttribute('aria-pressed', String(stop)); hold.textContent = stop ? '벽 움직이기' : '벽 멈추기'; });
    loop($('.wall'), function (t, dt) { R.forEach(function (o) { if (!o.down) { o.x += ((stop ? 0 : o.v * (o.over ? .25 : 1)) + o.push) * dt / 1000; o.push *= Math.exp(-dt / 320); } place(o); }); });
  })();

  /* 크게 보기 */
  (function () {
    var v = $('.view'), pic = $('.view__pic'), im = $('img', pic), at = 0, zb = $('#vZoom'), z = false;
    function zoom(on) { z = on; pic.classList.toggle('is-zoom', on); zb.setAttribute('aria-pressed', String(on)); zb.textContent = on ? '전체 보기' : '확대'; im.style.transform = on ? 'scale(2.4)' : ''; if (!on) im.style.transformOrigin = ''; }
    function show(i) {
      at = (i + WORKS.length) % WORKS.length; var w = WORKS[at]; zoom(false); v.classList.toggle('is-light', !!w.fan); v.style.setProperty('--g', w.g); im.src = 'img/' + w.id + '.webp'; im.alt = w.a;
      $('h2', v).textContent = w.t; $('.view__meta', v).textContent = [w.y || w.o, w.s, w.m].filter(Boolean).join(', '); $('.view__say', v).textContent = w.d;
    }
    open = function (id) { show(WORKS.findIndex(function (w) { return w.id === id; })); v.showModal(); $('h2', v).focus({ preventScroll: true }); root.style.overflow = 'hidden'; };
    $$('[data-open]').forEach(function (b) { b.addEventListener('click', function () { open(b.dataset.open); }); });
    function aim(e) { if (!z) return; var r = pic.getBoundingClientRect(); im.style.transformOrigin = cl((e.clientX - r.left) / r.width, 0, 1) * 100 + '% ' + cl((e.clientY - r.top) / r.height, 0, 1) * 100 + '%'; }
    pic.addEventListener('pointermove', aim); pic.addEventListener('click', function (e) { zoom(!z); aim(e); });
    zb.addEventListener('click', function () { zoom(!z); }); $('#vPrev').addEventListener('click', function () { show(at - 1); }); $('#vNext').addEventListener('click', function () { show(at + 1); }); $('#vClose').addEventListener('click', function () { v.close(); });
    v.addEventListener('close', function () { root.style.overflow = ''; }); v.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
  })();

  /* 8. 작가노트: 낟알이 모이고, 구절이 밝아지고, 다시 땅으로 내려앉는다 */
  (function () {
    if (!fx) return;
    var sec = $('.note'), pin = $('.note__pin'), im = $('img', sec), cap = $('figcaption', sec), ln = $$('.note__txt span'), by = $('.note__by'), g, q = -1, R;
    im.loading = 'eager';
    loaded([im]).then(function () {
      try { g = new Grain($('.grain', sec), [im], small ? 160 : 270); } catch (e) { return; }
      function m() { g.size(); R = box(im, pin); } m(); addEventListener('resize', m); document.fonts && document.fonts.ready.then(m);
      loop(sec, function (t, dt) {
        if (!root.classList.contains('fx')) { im.style.opacity = ''; return; }
        var r = sec.getBoundingClientRect(), y = cl((innerHeight * .7 - r.top) / (sec.offsetHeight - innerHeight * .3), 0, 1);
        q = q < 0 ? y : q + (y - q) * (1 - Math.exp(-dt / 140));
        var intro = cl(q / .3, 0, 1), fall = cl((q - .8) / .2, 0, 1), born = ss(.84, 1, intro);
        im.style.opacity = born * (1 - ss(0, .12, fall)); cap.style.opacity = born * (1 - ss(0, .3, fall));
        ln.forEach(function (s, i) { s.style.opacity = .16 + .84 * ss(.24 + i * .045, .3 + i * .045, q); }); by.style.opacity = ss(.84, .92, q);
        g.draw({ a: 0, b: 0, ra: R, rb: R, p: 0, intro: intro, fall: fall, time: t / 1000, show: fall > 0 ? (small ? 1 - .72 * ss(.08, .3, fall) : 1) : 1 - born, dustA: .8 });
      });
    });
  })();

  /* 나타나기, 전시장 사진 */
  if (!calm) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
    $$('.rv').forEach(function (e) { io.observe(e); });
    var pan = $('.pan'), pi = $('img', pan); loop(pan, function () { var r = pan.getBoundingClientRect(); pi.style.transform = 'translateY(' + (cl(r.top / innerHeight, -1, 1) * -7) + '%) scale(1.15)'; });
  } else $$('.rv').forEach(function (e) { e.classList.add('is-in'); });

  /* 머리글: 놓인 구역의 색을 따르고, 내려갈 때는 비켜난다 */
  var hd = $('.hd'), secs = $$('main > section'), links = $$('.hd nav a'), btn = $('.hd__btn'), was = 0, tick = 0;
  function paint() {
    var now = secs[0]; secs.forEach(function (s) { if (s.getBoundingClientRect().top <= 40) now = s; });
    var c = getComputedStyle(now); hd.style.setProperty('--hg', fx && now.id === 'top' && now.getBoundingClientRect().bottom > innerHeight ? 'transparent' : c.getPropertyValue('--g')); hd.style.setProperty('--hi', c.getPropertyValue('--i'));
    links.forEach(function (a) { if (a.hash === '#' + now.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  addEventListener('scroll', function () { if (tick) return; tick = requestAnimationFrame(function () { tick = 0; var y = scrollY; if (Math.abs(y - was) > 6) { hd.classList.toggle('is-away', y > was && y > 160 && !hd.classList.contains('is-open')); was = y; } paint(); }); }, { passive: true });
  addEventListener('resize', paint); paint();
  hd.addEventListener('focusin', function () { hd.classList.remove('is-away'); });
  function menu(o) { root.style.overflow = o ? 'hidden' : ''; hd.classList.toggle('is-open', o); btn.setAttribute('aria-expanded', String(o)); btn.textContent = o ? '닫기' : '메뉴'; }
  btn.addEventListener('click', function () { menu(!hd.classList.contains('is-open')); }); links.forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && hd.classList.contains('is-open')) { menu(false); btn.focus(); } });
})();
