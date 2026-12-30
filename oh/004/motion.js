/* 오영숙 이야기 004의 움직임. 선으로 의자를 짓는 일은 lines.js 가, 언제 무엇을 지을지는 이 파일이 정한다.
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

  /* 그 구역에 걸린 작품의 선 조각들만 그림 뒤의 여백에서 천천히 흐른다. */
  if (L && !calm) $$('.still').forEach(function (sec) {
    var cv = $('.still__lines', sec), c = cv.getContext('2d'), css = getComputedStyle(sec), plain = css.getPropertyValue('--line'), accent = css.getPropertyValue('--line-a');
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
        c.strokeStyle = pink ? accent : plain;
        c.lineWidth = pink ? 2 : Math.min(2.5, .55 + q.t * 85);
        c.beginPath(); c.moveTo(x, y);
        c.lineTo(x + Math.cos(angle) * length, y - Math.sin(angle) * length);
        c.stroke();
      });
    });
  });

  var live = false;
  if (L && !calm) try { live = !!document.createElement('canvas').getContext('webgl2'); } catch (e) { live = false; }

  /* 1. 의자, 선, 자아. 의자 한 점이 제자리에 서 있고, 글이 지나가는 대로 한 번씩 움직이고 멈춘다 */
  if (live) (function () {
    var sec = $('.keys'), view = $('.keys__stage', sec), ground = $('.ground', sec), pics = $$('.keys__pic', sec), keys = $$('.key', sec), items = {}, S;
    pics.forEach(function (p) { items[p.dataset.w] = $('img', p); });
    try { S = stage(view, $('.gl', sec), items, .9); } catch (e) { return; }
    sec.classList.add('is-live');
    var INK = L.hex('#17161A'), PINK = L.hex('#C2185F'), GREY = L.hex('#9AA2A3'), SILVER = '#D7DEDE', YELLOW = '#CFC70B', FLOOR = -.9;
    var list = L.data('w04').list, size = L.N * L.K, cur = new Float32Array(size), from = new Float32Array(size), A = new Float32Array(size), B = new Float32Array(size);
    var btns = $$('[data-line]', sec), chapter = -1, state = '', stand = 'w04', clock = 0, begin = 0, queue = [], lit = [0, 0], bg = SILVER, bg0 = SILVER, drawn = false;
    var cam = { yaw: -.7, pitch: .14, near: .25 }, cam0 = cam;

    // 세로선, 가로선, 비스듬한 선을 색으로 나누고 필요한 것만 남긴다
    function split(p, kind) {
      var out = L.copy(p);
      for (var i = 0; i < L.N; i++) {
        var o = i * L.K, q = list[i % list.length], c = q.up ? INK : q.flat ? PINK : GREY;
        out[o + 10] = c[0]; out[o + 11] = c[1]; out[o + 12] = c[2];
        if (kind !== 'both' && !q[kind]) out[o + 3] = out[o + 4] = out[o + 5] = 0;
      }
      return out;
    }
    function set(next) {
      state = next; begin = clock; from.set(cur); cam0 = cam; bg0 = bg;
      lit = pics.map(function (p) { return +p.style.opacity || 0; });
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.line === next)); });
    }
    function enter(k) {
      chapter = k; queue = k === 1 ? ['flat', 'both'] : [];
      set(['chair', 'up', 'self'][k]);
    }
    // 데스크톱은 화면 가운데, 모바일은 그림 아래에 걸린 글을 지금 읽는 장으로 본다
    function reading() {
      var top = innerWidth > 900 ? 0 : view.offsetHeight, y = top + (innerHeight - top) * .55, k = 0;
      keys.forEach(function (a, i) { if (a.getBoundingClientRect().top <= y) k = i; });
      return k;
    }

    var wake = loop(view, function (dt) {
      if (S.dead) return;
      clock += dt;
      var k = reading(); if (k !== chapter) enter(k);
      if (queue.length && clock - begin > 2.3) set(queue.shift());
      S.size();
      var t = (clock - begin) * (state === 'self' ? 1.35 : 1), o4 = S.pose('w04'), o7 = S.pose('w07'), show = [0, 0], floor = null, rest = false, wash, p, x = o4.at.x, y = o4.at.y, py = 0, yaw = 0, pitch = 0, near = 0, turn;
      if (!drawn) { drawn = true; from.set(S.also('w04', 'before', function (q) { return L.before('w04', q, -1); })); }
      if (state === 'chair') {                        // 흩어진 선이 의자 한 점이 된다
        p = L.blend(from, o4.p, span(t, .1, 2.7), { gap: .55 }, A);
        turn = span(t, 0, 2.6); wash = span(t, 0, 1.1); show[0] = E.soft(span(t, 2.7, 3.2)); rest = t > 3.4;
        if (t > 1.3) stand = 'w04';
      } else if (state !== 'self') {                  // 같은 의자를 세로선과 가로선으로 나누어 본다
        p = L.blend(from, S.also('w04', state, function (q) { return split(q, state); }), span(t, 0, 1.5), { gap: .4 }, A);
        turn = span(t, 0, 1.4); wash = span(t, 0, 1.1); yaw = .34 * Math.sin(clock * .45); pitch = .07; near = .05;
        if (t > 1) stand = 'w04';
      } else {                                        // 흔들리고, 무너지고, 이어진 의자 세 점으로 다시 선다
        var own = stand === 'w07' ? o7 : o4, heap = S.also(stand, 'heap', function (q, a) { return L.heap(q, FLOOR, a.x * (innerWidth > 900 ? .85 : 1)); });
        if (t < 3.7) {
          L.blend(from, own.p, span(t, 0, .7), { gap: .2 }, B);
          p = L.shake(B, E.soft(span(t, .5, 1.6)) * 1.9 * (1 - span(t, 2, 2.9)), clock, FLOOR);
          if (t > 1.9) p = L.fall(p, heap, span(t, 1.9, 3.5), A);
        } else p = L.blend(heap, o7.p, span(t, 3.9, 6.5), { gap: .5, arc: .5, spin: .7 }, A);
        var down = E.io(span(t, 1.7, 3.3)) * (1 - E.io(span(t, 4, 6.4))), move = E.soft(span(t, 3.9, 5.6));
        turn = span(t, 0, .9); wash = span(t, 3.7, 5); yaw = -.42 * down; pitch = .24 * down; py = .12 * down;
        x = mix(own.at.x, o7.at.x, move); y = mix(mix(own.at.y, o7.at.y, move), -.2, down);
        if (t > 1.8 && t < 5.4) floor = FLOOR;
        show[1] = E.soft(span(t, 6.5, 7)); rest = t > 7.3; if (rest) stand = 'w07';
      }
      // 앞에 걸려 있던 사진은 바로 걷고, 다 지어지면 새 사진을 건다
      pics.forEach(function (el, i) { el.style.opacity = Math.max(show[i], lit[i] * (1 - span(t, 0, .35))); });
      var goal = state === 'self' ? YELLOW : SILVER;
      wipe(ground, bg0, goal, bg0 === goal ? 0 : wash);
      bg = bg0 !== goal && wash < .5 ? bg0 : goal;
      say(sec, bg, bg === YELLOW ? '#25246B' : '#17161A');
      turn = E.soft(turn);
      cam = { yaw: mix(cam0.yaw, yaw, turn), pitch: mix(cam0.pitch, pitch, turn), near: mix(cam0.near, near, turn) };
      cur.set(p);
      S.st.clear();
      S.st.draw(p, { yaw: cam.yaw, pitch: cam.pitch, near: cam.near, x: x, y: y, py: py }, { bg: L.hex(bg), floor: floor });
      return !rest;
    });
    btns.forEach(function (b) { b.addEventListener('click', function () { queue = []; chapter = 1; set(b.dataset.line); wake(); }); });
    $('#again').addEventListener('click', function () {
      if (state === 'self' && clock - begin < 5) return;
      chapter = 2; set('self'); wake();
    });
    addEventListener('scroll', function () { if (reading() !== chapter) wake(); }, { passive: true });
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

  /* 3. 네 연작. 이름을 누르면 앞 작품의 선으로 다음 작품을 짓는다. 저절로 넘어가지 않는다 */
  if (live) (function () {
    var sec = $('.series'), pin = $('.series__pin', sec), kinds = $$('.kind', sec), tabs = $$('.series__tabs button', sec), ground = $('.ground', sec);
    var items = {}, S, frame = 0, now = 0, goal = 0, A = new Float32Array(L.N * L.K);
    kinds.forEach(function (r) { items[r.dataset.w] = $('img', r); });
    try { S = stage(pin, $('.gl', sec), items, 1.1); } catch (e) { return; }
    sec.classList.add('is-live');
    function col(i, k) { return kinds[i].style.getPropertyValue(k).trim(); }
    function show(m) {
      now = m;
      kinds.forEach(function (r, i) {
        r.classList.toggle('is-on', i === m); r.inert = i !== m;
        if (i === m) tabs[i].setAttribute('aria-current', 'true'); else tabs[i].removeAttribute('aria-current');
      });
      say(sec, col(m, '--g'), col(m, '--i')); sec.style.setProperty('--a', col(m, '--a'));
    }
    function settle(i) {
      cancelAnimationFrame(frame); frame = 0; goal = i; show(i); ground.hidden = true;
      if (!S.dead) S.st.clear();
      kinds.forEach(function (r) { items[r.dataset.w].style.opacity = ''; });
    }
    // first: 처음 보일 때 흩어진 선에서 첫 작품을 짓는다
    function go(to, first) {
      if (frame) settle(goal);
      if (!first && to === now) return;
      if (S.dead) return settle(to);
      goal = to;
      var a = now, way = to < a ? -1 : 1, start = performance.now(), src = kinds[a].dataset.w, dst = kinds[to].dataset.w, long = first ? 2300 : 1700;
      (function draw(time) {
        var t = Math.max(0, (time - start) / long);
        if (t >= 1 || S.dead) return settle(to);
        var w = span(t, .1, .72), u = span(t, first ? 0 : .1, .85), v = first ? 1 - E.io(u) : Math.sin(Math.PI * E.soft(u));
        if (!first) {
          ground.hidden = false; wipe(ground, col(a, '--g'), col(to, '--g'), w);
          if (w > .5 && now !== to) show(to);
          items[src].style.opacity = 1 - span(t, 0, .14);
        }
        items[dst].style.opacity = span(t, .82, 1);
        S.size();
        var q0 = S.pose(src), q1 = S.pose(dst), p0 = first ? S.also(dst, 'far', function (q) { return L.scatter(q, .8, 5); }) : q0.p;
        S.st.clear();
        S.st.draw(L.blend(p0, q1.p, u, { gap: .42, arc: first ? 0 : 1, spin: first ? 0 : 1.1 }, A),
          { yaw: .8 * way * v, pitch: .12 * v, near: .3 * v, x: mix(q0.at.x, q1.at.x, u), y: mix(q0.at.y, q1.at.y, u) }, { bg: L.hex(col(now, '--g')) });
        frame = requestAnimationFrame(draw);
      })(start);
    }
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { go(i); }); });
    settle(0);
    items[kinds[0].dataset.w].style.opacity = 0;
    once(pin, function () { if (!frame && !now) go(0, true); }, .35);
    addEventListener('resize', function () { if (frame) settle(goal); });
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
    $$('.way figure, .who__pic').forEach(function (f) {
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
