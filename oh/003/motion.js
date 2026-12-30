/* 오영숙 이야기 003의 움직임. 선으로 의자를 짓는 일은 lines.js 가, 언제 무엇을 지을지는 이 파일이 정한다.
   3D를 못 쓰거나 움직임 줄이기 설정이면 그림과 글이 그대로 놓인다. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, L = window.OLines, E = L && L.ease, span = L && L.span, mix = L && L.mix;
  function make(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function dpr(top) { return Math.min(devicePixelRatio || 1, top || (innerWidth < 900 ? 1.5 : 1.75)); }

  /* 보이는 동안에만 돈다 */
  function loop(el, fn, margin) {
    var on = false, id = 0, last = 0;
    function go(now) { id = 0; if (!on) return; var dt = Math.min(60, now - (last || now)) / 1000; last = now; if (fn(dt, now / 1000) !== false) id = requestAnimationFrame(go); else last = 0; }
    function wake() { if (on && !id) id = requestAnimationFrame(go); }
    new IntersectionObserver(function (en) { on = en[en.length - 1].isIntersecting; last = 0; wake(); }, { rootMargin: margin || '0px' }).observe(el);
    return wake;
  }
  function once(el, fn, th) { var io = new IntersectionObserver(function (en) { if (en[en.length - 1].isIntersecting) { io.disconnect(); fn(); } }, { threshold: th || .25 }); io.observe(el); }
  /* 바탕색: 세로 띠가 번갈아 내려오고 올라오며 바뀐다 */
  function wipe(cv, a, b, t) {
    var w = Math.max(1, Math.round(cv.clientWidth / 2)), h = Math.max(1, Math.round(cv.clientHeight / 2)), key = [w, h, a, b, t.toFixed(4)].join(); if (cv._k === key) return; cv._k = key;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } var c = cv.getContext('2d'), n = w > 450 ? 24 : 10; c.fillStyle = a; c.fillRect(0, 0, w, h); if (t <= 0) return; c.fillStyle = b;
    for (var i = 0; i < n; i++) { var u = E.io(L.clamp(t * 1.5 - L.rnd(i, 71) * .5, 0, 1)); c.fillRect(Math.floor(i * w / n), i % 2 ? h - h * u : 0, Math.ceil(w / n) + 1, h * u); }
  }
  /* 화면 속 그림의 자리를 선이 쓰는 단위로 바꾼다 */
  function place(cv, el) { var a = cv.getBoundingClientRect(), b = el.getBoundingClientRect(), h = a.height / 2; return { x: (b.left + b.width / 2 - a.left - a.width / 2) / h, y: -(b.top + b.height / 2 - a.top - a.height / 2) / h, w: b.width / h, key: [a.width, a.height, b.width, Math.round(b.left - a.left), Math.round(b.top - a.top)].join() }; }
  function stage(sec, cv, items, deep) {
    var st = new L.Stage(cv), P = {}, dead = false;
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); dead = true; }); cv.addEventListener('webglcontextrestored', function () { st.setup(); dead = false; });
    return {
      st: st, get dead() { return dead; },
      size: function () { var d = dpr(); st.size(Math.round(cv.clientWidth * d), Math.round(cv.clientHeight * d)); },
      // 자리가 바뀌면(창 크기) 자세를 새로 만든다
      pose: function (id) { var at = place(cv, items[id]), o = P[id]; if (!o || o.key !== at.key) { o = P[id] = { key: at.key, at: at, p: L.work(id, at, deep, 1), more: {} }; } return o; },
      also: function (id, name, fn) { var o = this.pose(id); return o.more[name] || (o.more[name] = fn(o.p, o.at)); }
    };
  }
  function say(sec, g, i) { if (sec._g === g) return; sec._g = g; sec.style.setProperty('--g', g); sec.style.setProperty('--i', i); if (window.OHead) OHead(); }

  /* 자아기초건축의 선 조각들만 그림 뒤의 여백에서 천천히 흐른다. */
  if (L && !calm) (function () {
    var sec = $('.still'), cv = $('.still__lines'), c = cv.getContext('2d');
    var lines = L.data($('[data-artwork]', sec).dataset.artwork).list;
    var strokes = lines.filter(function (q, i) { return q.c === 3 || i % 5 === 0; });
    var w, h, scale, text, time = 0, wait = 0;
    function size() {
      w = cv.clientWidth; h = cv.clientHeight; scale = dpr(1.5);
      cv.width = w * scale; cv.height = h * scale;
      var b = sec.getBoundingClientRect(), a = $('.still__words', sec).getBoundingClientRect();
      text = [a.left - b.left, a.right - b.left, a.top - b.top, a.bottom - b.top];
    }
    new ResizeObserver(size).observe(sec);
    size();
    loop(sec, function (dt) {
      time += dt; wait += dt;
      if (wait < 1 / 24) return;
      wait = 0;
      c.setTransform(scale, 0, 0, scale, 0, 0);
      c.clearRect(0, 0, w, h);
      strokes.forEach(function (q, i) {
        var z = L.rnd(i, 11), pink = q.c === 3;
        if (w < 700 && i % 2) return;
        var x = (L.rnd(i, 2) * (w + 160) + time * (5 + z * 10)) % (w + 160) - 80;
        var y = h * (.06 + L.rnd(i, 6) * .88 + .1 * Math.sin(x * .004 + z + time * .12));
        var outside = Math.max(text[0] - x, x - text[1], text[2] - y, y - text[3]);
        var length = Math.min(w * .1, 86, 10 + q.l * 205) * (.5 + z * .6);
        var angle = q.a + .06 * Math.sin(time * .38 + i);
        c.globalAlpha = (.12 + .88 * span(outside, 0, 76)) * (.09 + .22 * z) * (pink ? 1.7 : 1);
        c.strokeStyle = pink ? '#ff78b3' : '#b7d6e3';
        c.lineWidth = pink ? 2 : Math.min(2.5, .55 + q.t * 85);
        c.beginPath(); c.moveTo(x, y);
        c.lineTo(x + Math.cos(angle) * length, y - Math.sin(angle) * length);
        c.stroke();
      });
    });
  })();

  var live = false;
  if (L && !calm) try { live = !!document.createElement('canvas').getContext('webgl2'); } catch (e) { live = false; }

  /* 1. 왜 의자인가 */
  if (live) (function () {
    var sec = $('.story'), items = {}, pics = $$('.story__pic', sec), beats = $$('.beat', sec), S; pics.forEach(function (p) { items[p.dataset.w] = $('img', p); });
    beats.forEach(function (b, k) { b.classList.add('beat--' + k); var h = $('h2', b), s = h.textContent; h.setAttribute('aria-label', s); h.innerHTML = ''; s.split('').forEach(function (c, n) { var e = make('b'); e.textContent = c === ' ' ? '\u00a0' : c; e.style.setProperty('--n', n); e.setAttribute('aria-hidden', 'true'); h.appendChild(e); }); });
    try { S = stage(sec, $('.gl', sec), items, .9); } catch (e) { return; }
    sec.classList.add('is-live');
    var ground = $('.ground', sec), A = new Float32Array(L.N * L.K), B = new Float32Array(L.N * L.K), list = L.data('w04').list;
    var toggle = $('.story__auto', sec), count = $('.story__count', sec);
    var at = [.075, .19, .385, .6, .835, 1], seconds = 6, elapsed = 0, paused = false, now = -1;
    function solid(k, o) { pics[k].style.opacity = o; }
    toggle.addEventListener('click', function () {
      paused = !paused;
      sec.classList.toggle('is-paused', paused);
      toggle.title = paused ? '장면 재생' : '장면 멈추기';
      toggle.setAttribute('aria-label', toggle.title);
      wake();
    });
    $$('[data-step]', sec).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var k = (now + Number(btn.dataset.step) + beats.length) % beats.length;
        elapsed = (k + (paused ? .7 : 0)) * seconds;
        wake();
      });
    });
    // 다섯 장면은 화면에 보이는 동안 시간에 따라 이어진다.
    var wake = loop(sec, function (dt) {
      if (S.dead) return;
      if (!paused) elapsed = (elapsed + dt) % (seconds * beats.length);
      var k = Math.floor(elapsed / seconds), t = mix(at[k], at[k + 1], elapsed / seconds - k);
      if (k !== now) {
        now = k;
        count.textContent = (k + 1) + ' / ' + beats.length;
        beats.forEach(function (b, i) { b.classList.toggle('is-on', i === k); b.inert = i !== k; });
      }
      S.size();
      var v, u, p, cam, see, o4 = S.pose('w04'), o7 = S.pose('w07'), o0 = S.pose('w10'), wide = innerWidth > 900;
      var FLOOR = wide ? -.9 : -.03, time = elapsed, sway = Math.sin(time * .7) * .035;
      S.st.clear();
      if (t < .4) {                                   // 세우다, 잇다
        var b4 = S.also('w04', 'before', function (q) { return L.before('w04', q, wide ? -1 : 1); });
        p = L.blend(b4, o4.p, mix(.09, 1, span(t, 0, .335)), { gap: .72, ease: E.out, order: function (i) { var q = list[i % list.length]; return q.up ? .5 * (q.x + .5) : q.flat ? .58 + .3 * (q.y / 1.4 + .5) : .8 + .2 * L.rnd(i, 2); } }, A);
        v = 1 - E.soft(span(t, .02, .345)); cam = { yaw: -.7 * v + sway * Math.min(1, v * 4), pitch: .14 * v, near: .25 * v, x: o4.at.x, y: o4.at.y }; see = '#D7DEDE';
      } else if (t < .6) {                            // 흔들리다, 무너지다
        u = E.soft(span(t, .4, .48)); var hp = S.also('w04', 'heap', function (q, a) { return L.heap(q, FLOOR, a.x * (wide ? .8 : 1)); });
        B.set(o4.p); p = L.shake(B, u * 1.9 * (1 - span(t, .5, .58)), time, FLOOR); if (t > .475) p = L.fall(p, hp, span(t, .475, .575), A);
        v = E.io(span(t, .47, .59)); cam = { yaw: -.2 * u - .3 * v + sway * v, pitch: .08 * u + .2 * v, near: .1 * u, x: o4.at.x, y: mix(o4.at.y, wide ? -.2 : .2, v), py: .12 * v }; see = '#D7DEDE';
      } else if (t < .81) {                           // 다시 짓다
        u = span(t, .605, .74); p = L.blend(S.also('w04', 'heap', function (q, a) { return L.heap(q, FLOOR, a.x * (wide ? .8 : 1)); }), o7.p, u, { gap: .55, arc: .5, spin: .7 }, A);
        v = 1 - E.io(span(t, .6, .75)); cam = { yaw: -.5 * v + sway * Math.min(1, v * 4), pitch: .28 * v, near: .1 * v, x: mix(o7.at.x, o4.at.x, v), y: mix(o7.at.y, wide ? -.2 : .2, v), py: .12 * v }; see = '#CFC70B';
      } else {                                        // 비우다
        u = span(t, .815, .945); p = L.blend(o7.p, o0.p, u, { gap: .42, arc: .9, spin: 1 }, A);
        v = Math.sin(Math.PI * E.soft(u)); cam = { yaw: .75 * v, pitch: .1 * v, near: .25 * v, x: mix(o7.at.x, o0.at.x, u), y: o0.at.y }; see = '#24423A';
      }
      solid(0, E.soft(span(t, .345, .36)) * (1 - span(t, .398, .408))); solid(1, E.soft(span(t, .755, .77)) * (1 - span(t, .808, .816))); solid(2, E.soft(span(t, .952, .968)));
      var w1 = span(t, .59, .65), w2 = span(t, .81, .87); if (w2 > 0) wipe(ground, '#CFC70B', '#24423A', w2); else wipe(ground, '#D7DEDE', '#CFC70B', w1);
      say(sec, w2 > .5 ? '#24423A' : w1 > .5 ? '#CFC70B' : '#D7DEDE', w2 > .5 ? '#F1F0DC' : w1 > .5 ? '#25246B' : '#17161A');
      S.st.draw(p, cam, { bg: L.hex(w2 > .5 ? '#24423A' : w1 > .5 ? '#CFC70B' : '#D7DEDE'), floor: t > .47 && t < .585 ? FLOOR : null, alpha: 1 });
      return !paused;
    });
    addEventListener('resize', wake);
  })();

  /* 2. 영상: 저절로 재생되고, 소리는 눌러서 켠다 */
  (function () {
    var sec = $('.film'), v = $('video', sec), play = $('#fPlay'), sound = $('#fSound'), stop = false;
    function label() { play.textContent = v.paused ? '재생' : '멈춤'; sound.textContent = v.muted ? '소리 켜고 처음부터' : '소리 끄기'; }
    function go() { var p = v.play(); if (p) p.catch(label); }
    play.addEventListener('click', function () { if (v.paused) { stop = false; go(); } else { stop = true; v.pause(); } });
    sound.addEventListener('click', function () { if (v.muted) { v.muted = false; v.loop = false; v.currentTime = 0; stop = false; go(); } else v.muted = true; label(); });
    $('#fFull').addEventListener('click', function () { var f = v.requestFullscreen || v.webkitEnterFullscreen; if (f) f.call(v); });
    document.addEventListener('fullscreenchange', function () { v.controls = document.fullscreenElement === v; });
    ['play', 'pause', 'volumechange', 'ended'].forEach(function (e) { v.addEventListener(e, label); }); label();
    new IntersectionObserver(function (en) {
      if (en[en.length - 1].intersectionRatio < .35) v.pause();
      else if (!stop && !calm) go();
    }, { threshold: .35 }).observe(v);
  })();

  /* 3. 오년간 의자가 갈아입은 색 */
  (function () {
    var sec = $('.path'), rooms = $$('.room', sec), tabs = $$('.path__steps button', sec);
    var auto = $('.path__auto', sec), year = $('.path__year', sec), ground = $('.ground', sec);
    var hold = 6000, duration = 1600, timer, frame, target, now = -1, visible = false, paused = calm;
    var items = {}, S, A;
    rooms.forEach(function (r) {
      var img = $('img', r);
      items[r.dataset.w] = img;
      img.loading = 'eager';
    });
    if (live) {
      try { S = stage(sec, $('.gl', sec), items, 1.1); } catch (e) { S = null; }
      if (S) A = new Float32Array(L.N * L.K);
    }
    sec.classList.add('is-live');
    ['2', '0', '2', '23456'].forEach(function (d) {
      var i = make('i');
      d.split('').forEach(function (c) { var b = make('b'); b.textContent = c; i.appendChild(b); });
      year.appendChild(i);
    });
    function col(i, k) { return rooms[i].style.getPropertyValue(k).trim(); }
    function show(m) {
      if (m === now) return;
      now = m;
      rooms.forEach(function (r, i) {
        r.classList.toggle('is-on', i === m);
        r.inert = i !== m;
        if (i === m) tabs[i].setAttribute('aria-current', 'true');
        else tabs[i].removeAttribute('aria-current');
      });
      year.lastChild.style.transform = 'translateY(' + -100 * (+$('.room__year', rooms[m]).textContent - 2022) + '%)';
      say(sec, col(m, '--g'), col(m, '--i'));
      sec.style.setProperty('--a', col(m, '--a'));
    }
    function schedule() {
      clearTimeout(timer);
      if (!paused && visible && !document.hidden && !rooms[now].classList.contains('is-listening')) {
        timer = setTimeout(function () { go((now + 1) % rooms.length); }, hold);
      }
    }
    // 완성된 그림을 보는 동안에는 선을 그리지 않는다.
    function settle(i) {
      cancelAnimationFrame(frame);
      frame = 0;
      target = i;
      show(i);
      ground.hidden = true;
      if (S && !S.dead) S.st.clear();
      rooms.forEach(function (r) { items[r.dataset.w].style.opacity = ''; });
      schedule();
    }
    function go(to) {
      if (frame) settle(now);
      if (to === now || !S || S.dead || document.hidden) return settle(to);
      clearTimeout(timer);
      target = to;
      var from = now, start = performance.now(), src = rooms[from].dataset.w, dst = rooms[to].dataset.w;
      function draw(time) {
        var t = Math.max(0, (time - start) / duration);
        if (t >= 1 || S.dead) return settle(to);
        var w = span(t, .1, .72), u = span(t, .1, .85);
        ground.hidden = false;
        wipe(ground, col(from, '--g'), col(to, '--g'), w);
        show(w > .5 ? to : from);
        items[src].style.opacity = 1 - span(t, 0, .14);
        items[dst].style.opacity = span(t, .82, 1);
        S.size();
        var a = S.pose(src), b = S.pose(dst), v = Math.sin(Math.PI * E.soft(u));
        var q = L.blend(a.p, b.p, u, { gap: .4, arc: 1, spin: 1.1 }, A);
        S.st.clear();
        S.st.draw(q, { yaw: (to % 2 ? -.8 : .8) * v, pitch: .12 * v, near: .3 * v,
          x: mix(a.at.x, b.at.x, u), y: mix(a.at.y, b.at.y, u) }, { bg: L.hex(col(now, '--g')) });
        frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
    }
    function select(i) {
      if (i !== now && rooms[now].classList.contains('is-listening') && window.OHVisit) OHVisit.stop();
      go(i);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
    });
    $$('.path__nav [data-step]', sec).forEach(function (button) {
      button.addEventListener('click', function () {
        select((target + Number(button.dataset.step) + rooms.length) % rooms.length);
      });
    });
    function label() {
      auto.classList.toggle('is-paused', paused);
      auto.title = paused ? '자동 넘김 시작' : '자동 넘김 멈추기';
      auto.setAttribute('aria-label', auto.title);
    }
    auto.hidden = false;
    auto.addEventListener('click', function () { paused = !paused; label(); settle(now); });
    label();
    settle(0);

    // 해설을 신청한 순간부터 종료할 때까지 같은 작품에 머문다.
    var listening = false;
    var guide = new MutationObserver(function () {
      var active = !!$('.room.is-listening', sec);
      if (active === listening) return;
      listening = active;
      if (active) settle(now);
      else if (!frame) schedule();
    });
    rooms.forEach(function (r) { guide.observe(r, { attributes: true, attributeFilter: ['class'] }); });
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].intersectionRatio >= .4;
      if (!visible && frame) settle(now);
      else if (!frame) schedule();
    }, { threshold: .4 }).observe(sec);
    document.addEventListener('visibilitychange', function () { settle(now); });
  })();

  /* 4. 작품: 벽과 모아 보기. 그림은 제자리에서 날아가 다시 걸린다 */
  (function () {
    var sec = $('.works'), items = $$('.wall li', sec), btns = $$('.hang [data-v]', sec), walk = $('#walk');
    function flip(change) {
      if (window.OHVisit) OHVisit.stop();
      if (calm || !document.body.animate) return change();
      var a = new Map(); items.forEach(function (li) { if (!li.hidden) a.set(li, $('img', li).getBoundingClientRect()); }); change();
      items.forEach(function (li, i) {
        if (li.hidden) return; var im = $('img', li), b = im.getBoundingClientRect(), o = a.get(li), far = function (r) { return r.right < -200 || r.left > innerWidth + 200 || r.bottom < -200 || r.top > innerHeight + 200; };
        if (!b.width || (far(b) && (!o || far(o)))) return; var t = { duration: 900, delay: i * 22, easing: 'cubic-bezier(.7,0,.15,1)', fill: 'backwards' };
        if (o) im.animate([{ transform: 'translate(' + (o.left - b.left) + 'px,' + (o.top - b.top) + 'px) scale(' + o.width / b.width + ')', transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], t); else im.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], t);
      });
    }
    window.OHang = flip;
    btns.forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('aria-pressed') === 'true') return; flip(function () { sec.classList.toggle('is-wall', b.dataset.v === 'wall'); btns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); walk.hidden = calm || b.dataset.v !== 'wall'; }); }); });
    walk.hidden = calm;
    /* 벽에 걸릴 때 한 번, 그 작품의 선이 그려지고 사진이 나타난다 */
    if (calm || !L) return;
    items.forEach(function (li) {
      var im = $('img', li), cv = make('canvas', 'draw'), id = li.id, d = L.data(id), w = 420, h = Math.round(w * d.ratio); cv.width = w; cv.height = h; cv.setAttribute('aria-hidden', 'true');
      cv.style.aspectRatio = im.getAttribute('width') + ' / ' + im.getAttribute('height'); im.after(cv); var c = cv.getContext('2d'), rgb = function (k) { return 'rgb(' + k.map(function (e) { return Math.round(e * 255); }).join() + ')'; }, list = d.list.slice().sort(function (a, b) { return a.n - b.n; }), pal = d.pal.map(rgb);
      function draw(t) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = rgb(d.bg); c.fillRect(0, 0, w, h); list.forEach(function (q, i) { var u = E.out(L.clamp((t - L.rnd(i, 91) * .6 - (q.c < d.back ? 0 : .08)) / .32, 0, 1)); if (!u) return; var cs = Math.cos(q.a), sn = Math.sin(q.a); c.setTransform(cs, -sn, sn, cs, (q.x + .5) * w, h / 2 - q.y * w); c.fillStyle = pal[q.c]; c.fillRect(-q.l * w / 2, -q.t * w / 2, q.l * w * u, q.t * w); }); }
      draw(0); once(im, function () { var a = performance.now(), wait = L.rnd(+id.slice(1), 5) * 260; (function go(now) { var t = (now - a - wait) / 1500; if (t < 1) { if (t > 0) draw(t); requestAnimationFrame(go); } else { draw(1); cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450 }).onfinish = function () { cv.remove(); }; cv.style.opacity = 0; } })(a); }, .3);
    });
  })();

  /* 5. 숫자, 사진, 말 */
  if (!calm) {
    $$('.nums dd').forEach(function (d) { var n = +d.textContent; d.setAttribute('aria-label', n); once(d, function () { var a = performance.now(); (function go(now) { var t = Math.min(1, (now - a) / 1500); d.textContent = Math.round(n * (1 - Math.pow(1 - t, 4))); if (t < 1) requestAnimationFrame(go); })(a); }, .6); });
    $$('.views figure, .artist__pic').forEach(function (f) {
      var im = $('img', f), s = make('div', 'veil__s'), n = Math.max(7, Math.round(im.clientWidth / 60)); s.setAttribute('aria-hidden', 'true'); s.style.aspectRatio = im.getAttribute('width') + ' / ' + im.getAttribute('height'); s.style.maxHeight = getComputedStyle(im).maxHeight;
      for (var i = 0; i < n; i++) { var e = make('i'); e.style.setProperty('--d', Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1)); s.appendChild(e); } f.classList.add('veil'); f.appendChild(s); once(im, function () { if (im.complete) f.classList.add('is-open'); else im.addEventListener('load', function () { f.classList.add('is-open'); }, { once: true }); }, .2);
    });
    $$('.ink').forEach(function (p) {
      var w = p.textContent.split(/(\s+)/); p.textContent = ''; var s = w.map(function (t) { if (!t.trim()) { p.append(t); return null; } var e = make('span'); e.textContent = t; p.appendChild(e); return e; }).filter(Boolean);
      loop(p, function () { var r = p.getBoundingClientRect(), t = (innerHeight * .88 - r.top) / (innerHeight * .42 + r.height * .4) * (s.length + 3); s.forEach(function (e, i) { e.style.setProperty('--o', Math.max(0, Math.min(1, (t - i) / 3)).toFixed(3)); }); });
    });
  }

  /* 6. 마지막 의자 */
  if (live) (function () {
    var fig = $('.last'), im = $('img', fig), cv = make('canvas', 'gl'), S, t = 0, go = false, A = new Float32Array(L.N * L.K); cv.setAttribute('aria-hidden', 'true'); fig.appendChild(cv);
    try { S = stage(fig, cv, { w15: im }, .8); } catch (e) { cv.remove(); return; }
    fig.classList.add('is-live'); once(im, function () { go = true; }, .3);
    loop(fig, function (dt, time) {
      if (S.dead || fig.classList.contains('is-done')) return false; if (go) t = Math.min(1, t + dt / 2.8); S.size(); var o = S.pose('w15'), b = S.also('w15', 'far', function (q) { return L.scatter(q, .8, 9); }), v = 1 - E.io(t);
      S.st.clear(); S.st.draw(L.blend(b, o.p, t, { gap: .45, ease: E.io }, A), { yaw: .7 * v + Math.sin(time * .5) * .06 * v, pitch: .1 * v, x: o.at.x, y: o.at.y }, { bg: L.hex('#960217') });
      if (t >= 1) { fig.classList.add('is-done'); cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 300, fill: 'both' }).onfinish = function () { cv.remove(); }; }
    });
  })();
})();
