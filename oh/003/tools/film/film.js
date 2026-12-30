/* 작가 영상 76초. seek(초) 를 부르면 그 순간의 화면이 된다. 한 박 0.5초(120). 소리는 score.py 가 같은 시간표로 만든다.
   미리보기: 런처를 켜고 /oh/003/tools/film/?play 또는 ?t=12.5 */
(function () {
  'use strict';
  var L = OLines, E = L.ease, span = L.span, mix = L.mix, clamp = L.clamp, f = document.getElementById('f'), bg = document.getElementById('bg').getContext('2d');
  var cv = document.getElementById('gl'), st = new L.Stage(cv, { keep: true }), P = 540, INK = '#17161A';   // P: 화면 단위 1 = 540픽셀
  st.size(1920, 1080);
  var q = new URLSearchParams(location.search);

  /* 자리: 그림의 가운데와 너비를 픽셀로 적으면 화면 단위로 바꾼다 */
  function at(cx, cy, w) { return { x: (cx - 960) / P, y: (540 - cy) / P, w: w / P }; }
  function fit(id, cx, cy, W, H) { var r = L.data(id).ratio, w = Math.min(W, H / r); return at(cx, cy, w); }
  var memo = {}; function once(k, fn) { return memo[k] || (memo[k] = fn()); }
  function W(id, a, deep, thick) { return once('w' + id + a.x + a.y + a.w + deep + thick, function () { return L.work(id, a, deep, thick); }); }
  function tint(pose, h) { var c = L.hex(h), o = L.copy(pose); for (var i = 0; i < L.N; i++) { o[i * 13 + 10] = c[0]; o[i * 13 + 11] = c[1]; o[i * 13 + 12] = c[2]; } return o; }
  var out = new Float32Array(L.N * L.K), tmp = new Float32Array(L.N * L.K);

  /* 원작 사진 */
  var pics = {};
  function photo(key, src, a, ratio) {
    var d = pics[key]; if (!d) { d = pics[key] = document.createElement('div'); d.className = 'ph'; var im = new Image(); im.src = '../../img/' + src; d.appendChild(im); f.appendChild(d); }
    var w = a.w * P, h = w * ratio; d.style.cssText += ';left:' + (960 + a.x * P - w / 2) + 'px;top:' + (540 - a.y * P - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px'; return d;
  }
  function art(id, a, o) { var d = photo(id, id + '.webp', a, L.data(id).ratio); d.style.opacity = o; d.used = 1; return d; }
  /* 글자 */
  var texts = {};
  function text(key, html, cls, x, y, color, o, move) {
    var d = texts[key]; if (!d) { d = texts[key] = document.createElement('div'); d.className = 't ' + (cls || ''); d.innerHTML = html; f.appendChild(d); }
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.color = color; d.style.opacity = o; d.style.transform = move || 'none'; d.used = 1; return d;
  }
  /* 가려진 틀에서 올라오는 글줄 */
  function rise(key, s, cls, x, y, color, t, a, b) {
    var u = E.out(span(t, a, a + .6)), v = b == null ? 0 : E.soft(span(t, b, b + .35)); if (t < a || v >= 1) return;
    var d = text(key, '<span>' + s + '</span>', 'm ' + (cls || ''), x, y, color, 1); d.firstChild.style.transform = 'translateY(' + ((1 - u) * 105 - v * 105) + '%)';
  }
  /* 바탕: 세로 띠가 번갈아 내려오고 올라오며 색이 바뀐다 */
  function ground(a, b, t, n) {
    bg.fillStyle = a; bg.fillRect(0, 0, 1920, 1080); if (!b || t <= 0) return; bg.fillStyle = b; n = n || 24; var w = 1920 / n;
    for (var i = 0; i < n; i++) { var u = E.io(clamp((t * 1.5 - L.rnd(i, 71) * .5), 0, 1)); if (u) bg.fillRect(Math.floor(i * w), i % 2 ? 1080 - 1080 * u : 0, Math.ceil(w) + 1, 1080 * u); }
  }
  function see(h, o) { return Object.assign({ bg: L.hex(h) }, o); }

  /* 막대로 지은 글자 위에 또렷한 글자를 정확히 겹친다 */
  var words = {};
  function word(key, s, a, color, o, move) {
    var d = words[key], w = Math.round(a.w * P);
    if (!d || !d.done) {
      if (!d) { d = words[key] = document.createElement('canvas'); d.style.position = 'absolute'; f.appendChild(d); }
      var c = d.getContext('2d'); c.font = '400 400px "Gasoek One"'; var m = c.measureText(s), W0 = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, k = w / W0, h = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * k;
      d.width = w + 4; d.height = Math.ceil(h) + 4; c.font = '400 ' + 400 * k + 'px "Gasoek One"'; c.fillStyle = color; c.fillText(s, 2 + m.actualBoundingBoxLeft * k, 2 + m.actualBoundingBoxAscent * k);
      d.style.width = d.width + 'px'; d.style.height = d.height + 'px'; d.style.left = 960 + a.x * P - w / 2 - 2 + 'px'; d.style.top = 540 - a.y * P - h / 2 - 2 + 'px'; d.done = document.fonts.check('400 100px "Gasoek One"', s);
    }
    d.style.opacity = o; d.used = 1;
  }
  /* 해마다의 작품: 색은 작품에서 뽑았다 */
  var YEARS = [
    { id: 'w15', y: 2022, g: '#960217', i: '#FFFFFF', a: '#F2B866', n: '아름다운 권위' }, { id: 'w11', y: 2023, g: '#0E5737', i: '#FFFFFF', a: '#EBDC58', n: '자아기초건축' },
    { id: 'w13', y: 2024, g: '#4F0B39', i: '#FFFFFF', a: '#E8DA45', n: '자아기초건축' }, { id: 'w08', y: 2024, g: '#E5E019', i: '#0E4F41', a: '#0E4F41', n: '자아기초건축' },
    { id: 'w02', y: 2025, g: '#DFDADC', i: INK, a: INK, n: '자아기초건축' }, { id: 'w09', y: 2026, g: '#24423A', i: '#F1F0DC', a: '#D3D03A', n: '의식과 무의식' }];
  var spot = {}; YEARS.forEach(function (o) { spot[o.id] = fit(o.id, L.data(o.id).ratio > 1 ? 1420 : 1385, 540, 1010, 980); });
  var A6 = fit('w06', 960, 540, 1700, 1000), A4 = fit('w04', 1370, 540, 1000, 1000), A14 = fit('w14', 1330, 540, 1000, 1000), A15 = fit('w15', 560, 540, 1000, 1000);
  var NAME = at(560, 470, 860), TITLE = at(960, 500, 1330), FLOOR = -.86;
  var WALL = [['w03', 'w12', 'w05', 'w10', 'w07'], ['w13', 'w08', 'w01', 'w14', 'w06'], ['w04', 'w02', 'w15', 'w09', 'w11']];

  function draw(t) {
    var u, v, p, cam;
    /* 1. 선 사이로 */
    if (t < 6) {
      ground('#E5EA3B'); u = E.soft(span(t, -1.4, 4.9)); v = 1 - u;
      p = L.blend(once('s6', function () { return (function (o) { for (var i = 0; i < L.N; i++) { var k = i * 13; o[k] *= .8; o[k + 1] *= .8; o[k + 3] = o[k + 3] * 1.9 + .1; o[k + 4] *= 1.5; o[k + 5] = Math.max(o[k + 5], .012); } return o; })(L.scatter(W('w06', A6, 2.4, 1), 1)); }), W('w06', A6, 2.4, 1), span(t, .5, 4.4), { gap: .5, ease: E.io }, out);
      st.draw(p, { yaw: v * 1.25 - .12 * Math.sin(t) * v, pitch: v * .28, roll: v * -.22, near: v * 2.5 }, see('#E5EA3B', { fog: .12 * v }));
      art('w06', A6, E.soft(span(t, 4.85, 5.2)) * (1 - span(t, 5.75, 5.95)));
      if (t > 5.75) { u = span(t, 5.75, 6); }
      return;
    }
    /* 2. 이름과 얼굴 */
    if (t < 12) {
      ground('#E5EA3B', '#E1DDE0', span(t, 6, 6.9));
      var name = once('name', function () { return tint(W('t-name', NAME, .5, 1), INK); });
      p = L.blend(W('w06', A6, 2.4, 1), name, span(t, 6, 7.5), { gap: .4, arc: .8, spin: .8 }, out); v = 1 - E.out(span(t, 6.1, 8.4)); u = E.soft(span(t, 7.6, 12));
      if (t > 11) p = L.blend(name, once('b4', function () { return L.before('w04', W('w04', A4, .9, 1)); }), span(t, 11, 12.1), { gap: .5, ease: function (x) { return x * x * x; }, spin: .6 }, tmp);
      st.draw(p, { yaw: v * -.9 * (1 - span(t, 6.8, 7.5)), pitch: v * .2 * (1 - span(t, 6.8, 7.5)), x: NAME.x, y: NAME.y }, see('#E1DDE0', { alpha: 1 - E.soft(span(t, 7.55, 7.85)) * (1 - span(t, 10.9, 10.95)) }));
      word('name', '오영숙', NAME, INK, E.soft(span(t, 7.35, 7.75)) * (1 - span(t, 10.95, 11.05)));
      // 얼굴 사진은 세로 조각으로 맞춰진다
      var pa = at(1920 - 389, 540, 778), d = photo('me', 'portrait.webp', pa, 1804 / 1300); d.used = 1; d.style.opacity = 1; slats(d, span(t, 6.9, 8.3), span(t, 11, 11.8));
      rise('job', '의자를 그리는 화가', '', 136, 660, INK, t, 7.9, 11); rise('en', '<span style="font-weight:400;font-size:40px">Oh Youngsook</span>', '', 136, 744, INK, t, 8.2, 11);
      return;
    }
    /* 3. 세우다, 잇다 */
    if (t < 20) {
      ground('#E1DDE0', '#D7DEDE', span(t, 12, 12.6)); var a4 = W('w04', A4, .9, 1), list = L.data('w04').list;
      p = L.blend(once('b4', function () { return L.before('w04', a4); }), a4, span(t, 12, 17.8), { gap: .74, ease: E.out, order: function (i) { var o = list[i % list.length]; return (o.up ? .42 * (o.x + .5) : o.flat ? .56 + .34 * (o.y / 1.5 + .5) : .8 + .2 * L.rnd(i, 2)); } }, out);
      v = 1 - E.io(span(t, 12, 18)); st.draw(p, { yaw: v * -.75, pitch: v * .16, x: A4.x, y: -.4, near: v * .35 }, see('#D7DEDE', { fog: .05 * v }));
      art('w04', A4, E.soft(span(t, 18, 18.4)));
      rise('w1', '세우다', 'g', 120, 250, INK, t, 12.5, 15.4); rise('w1s', '세로선은 신념과 정체성,<br>내면의 중심', '', 136, 540, INK, t, 13, 15.4);
      rise('w2', '잇다', 'g', 120, 250, INK, t, 15.8); rise('w2s', '가로선은 타인과의 관계,<br>사회적 연결', '', 136, 540, INK, t, 16.3);
      return;
    }
    /* 4. 흔들리다, 무너지다 */
    if (t < 30) {
      ground('#D7DEDE', INK, span(t, 24.6, 25.9)); var b4 = W('w04', A4, .9, 1), hp = once('hp', function () { return L.heap(b4, FLOOR, .1); });
      art('w04', A4, 1 - span(t, 20.1, 20.35)); u = E.soft(span(t, 20.2, 22.4));
      if (t < 22.4) { p = L.shake(L.copy(b4), u * u * 2.1, t, FLOOR); cam = { yaw: -.22 * u, pitch: .1 * u, near: .1 * u, x: A4.x, roll: Math.sin(t * 31) * .012 * u }; }
      else { var sh = once('sh', function () { return L.shake(L.copy(b4), 2.1, 22.4, FLOOR); }); p = L.fall(sh, hp, span(t, 22.4, 24.6), out); u = E.io(span(t, 22.4, 25.4)); cam = { yaw: mix(-.22, -.5, u) - .05 * (t - 25) * span(t, 25, 27), pitch: mix(.1, .3, u), near: mix(.1, .45, u), x: mix(A4.x, .1, u), y: 0, py: .3 * u, roll: .012 * Math.sin(t * 40) * (1 - span(t, 22.4, 23.6)) }; }
      if (t > 25) p = L.blend(L.copy(p), once('hpw', function () { return tint(hp, '#E1DDE0'); }), span(t, 24.7, 25.8), { gap: .5 }, tmp);
      if (t > 28) { // 세로선이 하나씩 다시 선다
        var up = once('up', function () { var o = L.copy(memo.hpw); for (var i = 0; i < 26; i++) { var k = i * 13, z = L.quat(0, 0, Math.PI / 2 + (L.rnd(i, 51) - .5) * .05); o[k] = -1.5 + i * .125; o[k + 1] = FLOOR + o[k + 3] / 2; o[k + 2] = -.3 + L.rnd(i, 52) * .5; for (var j = 0; j < 4; j++) o[k + 6 + j] = z[j]; } return o; });
        p = L.blend(memo.hpw, up, span(t, 28, 30), { gap: .75, ease: E.back, order: function (i) { return i < 26 ? i / 26 : 0; } }, out);
      }
      st.draw(p, cam, see(t < 25.2 ? '#D7DEDE' : INK, { floor: t > 22.4 && (t < 24.8 || t > 25.8) ? FLOOR : null }));
      if (t < 23.9) { u = span(t, 20.2, 22.4); text('w3', '흔들리다', 'g', 120, 250, INK, span(t, 20.1, 20.2), 'translate(' + Math.sin(t * 47) * 9 * u + 'px,' + (Math.pow(span(t, 22.4, 23.5), 2) * 1100) + 'px) rotate(' + (Math.sin(t * 29) * 1.6 * u + span(t, 22.4, 23.5) * 14) + 'deg)'); }
      rise('q1', '“끊임없이 흔들리고<br>다시 세워지는 과정”', '', 136, 170, '#F6F5F6', t, 25.4, 28);
      return;
    }
    /* 5. 다시 짓다: 여섯 점, 한 점에 3초 */
    if (t < 48) {
      var k = Math.floor((t - 30) / 3), s = (t - 30) % 3, o = YEARS[k], pr = YEARS[k - 1], here = W(o.id, spot[o.id], 1.1, 1), from = pr ? W(pr.id, spot[pr.id], 1.1, 1) : once('up0', function () { return memo.up || (draw(29.9), memo.up); });
      ground(pr ? pr.g : INK, o.g, span(s, 0, .75)); p = L.blend(from, here, span(s, 0, 1.25), { gap: .36, arc: 1, spin: 1.1 }, out);
      v = 1 - E.out(span(s, .1, 1.6)); u = span(s, 2.7, 3); st.draw(p, { yaw: (k % 2 ? -1 : 1) * v * .85 * span(s, 0, .3) - (pr ? 0 : .6 * (1 - span(s, 0, .8))), pitch: v * .12, x: spot[o.id].x, y: 0, near: Math.sin(Math.PI * span(s, 0, 1.4)) * .3 }, see(o.g));
      art(o.id, spot[o.id], E.soft(span(s, 1.45, 1.7)) * (1 - span(s, 2.78, 2.98)));
      roll(o, pr, s); rise('yn' + k, o.n, '', 136, 622, o.i, s, .55, 2.65);
      if (k === 0) rise('again', '다시 짓다', '', 136, 250, o.a, s, .3);
      else text('again', '', 'm', 136, 250, o.a, 1);
      return;
    }
    /* 6. 수직과 수평 */
    if (t < 55) {
      ground('#24423A', '#FCF205', span(t, 48, 48.8)); p = L.blend(W('w09', spot.w09, 1.1, 1), W('w14', A14, 1.7, 1), span(t, 48, 49.7), { gap: .4, arc: 1, spin: 1 }, out);
      v = 1 - E.io(span(t, 48.6, 53)); st.draw(p, { yaw: v * 1.35 * span(t, 48, 49), pitch: v * .3 * span(t, 48, 49), x: A14.x, y: 0, near: v * .7 * span(t, 48, 49.5) }, see('#FCF205', { fog: .1 * v }));
      art('w14', A14, E.soft(span(t, 53, 53.35)));
      rise('v1', '수직은', 'g', 120, 170, '#5C0A4E', t, 49, 54.7); rise('v2', '신념과 정체성', '', 136, 440, '#5C0A4E', t, 49.4, 54.7);
      rise('v3', '수평은', 'g', 120, 580, '#5C0A4E', t, 50.5, 54.7); rise('v4', '관계와 연결', '', 136, 850, '#5C0A4E', t, 50.9, 54.7);
      return;
    }
    /* 7. 전시장 */
    if (t < 61) {
      ground('#FCF205', '#213F37', span(t, 55, 55.6)); u = E.io(span(t, 57.6, 58.6)); var z = 1 + .22 * E.soft(span(t, 55, 58.4)) , g = photo('room', 'view-mamu-1.webp', at(960, 540, 1920), 1003 / 2000); g.used = 1; g.style.opacity = 1;
      g.style.cssText += ';left:' + mix(0, 90, u) + 'px;top:' + mix(0, 200, u) + 'px;width:' + mix(1920, 1200, u) + 'px;height:' + mix(1080, 680, u) + 'px;overflow:hidden';
      var im = g.firstChild; im.style.objectFit = 'cover'; im.style.transform = 'scale(' + z + ')'; im.style.transformOrigin = '50% 45%';
      slats(g, span(t, 55, 56.1), E.soft(span(t, 60.5, 61)));
      num('n1', 27, 1370, 180, span(t, 58.1, 59.4), t); num('n2', 28, 1370, 560, span(t, 58.5, 59.8), t);
      rise('n1s', '개인전', '', 1384, 430, '#F1F0DC', t, 58.3, 60.6); rise('n2s', '국내외 아트페어', '', 1384, 810, '#F1F0DC', t, 58.7, 60.6);
      return;
    }
    /* 8. 열다섯 점의 벽 */
    if (t < 67) {
      ground('#213F37', '#F6F5F6', span(t, 61, 61.5)); u = E.io(span(t, 61, 65)); z = mix(3.4, 1, u); var ox = mix(-620, 0, u), oy = mix(140, 0, u), gap = 24, top = -508;
      WALL.forEach(function (row, r) {
        var sum = 0; row.forEach(function (id) { sum += 1 / L.data(id).ratio; }); var h = (1740 - 4 * gap) / sum, x = -(sum * h + 4 * gap) / 2;
        row.forEach(function (id, c) {
          var w = h / L.data(id).ratio, a = at(960 + ((x + w / 2) + ox) * z, 540 + (top + h / 2 + oy) * z, w * z), dl = 60.9 + L.rnd(r * 5 + c, 61) * 1.7, d = photo('wall' + id, id + '.webp', a, L.data(id).ratio);
          x += w + gap; d.used = 1; d.style.opacity = 1; slats(d, span(t, dl, dl + 1), E.soft(span(t, 66.3 + L.rnd(r * 5 + c, 62) * .3, 67)));
        });
        top += h + gap;
      });
      return;
    }
    /* 9. 빈 의자와 제목 */
    ground('#F6F5F6', '#960217', span(t, 67, 67.6)); var w15 = W('w15', A15, .8, 1), b15 = once('b15', function () { return L.before('w15', w15); }), title = once('title', function () { return tint(W('t-title', TITLE, .5, 1), '#FFFFFF'); });
    if (t < 72) { p = L.blend(b15, w15, span(t, 67.1, 69), { gap: .5, ease: E.out }, out); v = 1 - E.out(span(t, 67.2, 69.2)); st.draw(p, { yaw: v * .8, pitch: v * .1, x: A15.x }, see('#960217')); art('w15', A15, E.soft(span(t, 69, 69.4)) * (1 - span(t, 71.7, 71.95))); }
    else { p = L.blend(w15, title, span(t, 72, 73.5), { gap: .4, arc: .9, spin: 1 }, out); v = 1 - E.out(span(t, 72.1, 73.5)); st.draw(p, { yaw: -.7 * v * span(t, 72, 72.4), pitch: v * .15 * span(t, 72, 72.4) }, see('#960217', { alpha: 1 - E.soft(span(t, 73.6, 73.85)) })); word('title', '자아, 짓다.', TITLE, '#FFFFFF', E.soft(span(t, 73.4, 73.7))); }
    rise('e1', '비어 있는 자리 앞에서<br>자신의 중심을<br>새롭게 구축하게 된다', 'e', 1080, 420, '#FFFFFF', t, 69.2, 71.6);
    rise('e2', '오영숙', '', 879, 730, '#F2B866', t, 73.4); rise('fin', '', '', 0, 0, '#fff', t, 99);
  }
  function num(k, n, x, y, u, t) { if (u <= 0 || t > 60.75) return; text(k, '', 'g', x, y, '#D3D03A', 1).textContent = Math.round(n * E.out(u)); }
  /* 사진이 세로 조각으로 맞춰졌다가(a) 다시 조각으로 떠난다(b) */
  function slats(d, a, b) {
    var n = 13, w = 100 / n, s = [], i; if (a >= 1 && b <= 0) { d.style.clipPath = 'none'; return; } if (a <= 0 || b >= 1) { d.style.opacity = 0; return; }
    // 조각마다 높이가 다르게 열린다
    for (i = 0; i < n; i++) { var u = E.io(clamp(a * 1.6 - L.rnd(i, 81) * .6, 0, 1)), v = E.io(clamp(b * 1.6 - L.rnd(i, 82) * .6, 0, 1)), y0 = i % 2 ? 100 - 100 * u : 100 * v, y1 = i % 2 ? 100 - 100 * v : 100 * u; if (y1 < y0) y1 = y0; s.push([i * w, y0, (i + 1) * w + .05, y1]); }
    d.style.clipPath = 'path("' + s.map(function (r) { var W = parseFloat(d.style.width) / 100, H = parseFloat(d.style.height) / 100; return 'M' + r[0] * W + ' ' + r[1] * H + 'H' + r[2] * W + 'V' + r[3] * H + 'H' + r[0] * W + 'Z'; }).join('') + '")';
  }
  /* 연도가 굴러간다 */
  function roll(o, pr, s) {
    var d = text('year', '<i></i><i></i><i></i><i></i>', 'year', 118, 340, o.i, 1), a = String(pr ? pr.y : 2022), b = String(o.y), u = E.io(span(s, .1, .8));
    [0, 1, 2, 3].forEach(function (i) { var c = d.children[i], same = a[i] === b[i] || !pr; c.innerHTML = '<b>' + a[i] + '</b><b>' + b[i] + '</b>'; c.style.transform = 'none'; c.firstChild.style.marginTop = (same ? 0 : -250 * u) + 'px'; });
    d.style.opacity = pr ? 1 : span(s, .2, .4);
  }
  window.LENGTH = 76;
  window.seek = function (t) {
    var k; for (k in pics) pics[k].used = 0; for (k in texts) texts[k].used = 0; for (k in words) words[k].used = 0; st.clear(); draw(t);
    for (k in pics) pics[k].style.visibility = pics[k].used ? 'visible' : 'hidden'; for (k in texts) texts[k].style.visibility = texts[k].used ? 'visible' : 'hidden'; for (k in words) words[k].style.visibility = words[k].used ? 'visible' : 'hidden';
  };
  window.ready = async function () {
    for (var t = 0; t < 76; t += .5) seek(t);
    await Promise.all(['400 100px "Gasoek One"', '700 44px "IBM Plex Sans KR"', '400 34px "IBM Plex Sans KR"'].map(function (s) { return document.fonts.load(s, '오영숙 의자를 그리는 화가 세우다 잇다 흔들리다 다시 짓다 0123456789'); }));
    await document.fonts.ready; await Promise.all(Array.from(document.images).map(function (i) { return i.decode(); })); return true;
  };
  function size() { f.style.transform = 'scale(' + Math.min(innerWidth / 1920, innerHeight / 1080) + ')'; } addEventListener('resize', size); size();
  if (q.has('t')) ready().then(function () { seek(+q.get('t')); }); else if (q.has('play')) ready().then(function () { var a = performance.now(); (function go() { seek(((performance.now() - a) / 1000 + (+q.get('play') || 0)) % 76); requestAnimationFrame(go); })(); });
})();
