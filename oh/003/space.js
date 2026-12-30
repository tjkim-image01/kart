/* 작품이 짓는 공간: 작품의 선을 두께 있는 조각으로 띄우고, 정면에 서면 원작과 겹친다.
   라이브러리 없이 WebGL 로 그린다. 자료는 space-data.js (tools/make_space.py 가 만든다) */
(function () {
  'use strict';
  var VS = 'attribute vec3 p,n,c;attribute vec4 r;attribute vec3 k;attribute float s;' +
    'uniform mat4 V;uniform vec4 P;uniform vec2 Z;uniform float T,B,G;uniform vec3 L;varying vec3 vc;varying float va;' +
    'vec3 rot(vec3 v,vec3 a,float t){float c=cos(t),s=sin(t);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}' +
    'void main(){float e=clamp((T-r.w*.62)/.38,0.,1.);e=1.-pow(1.-e,3.6);float o=1.-e;' +
    'vec3 q=p,m=n;' +
    // s: 0 그림자와 벽, 1 세로(아래에서 솟는다), 2 가로(옆에서 들어온다), 3 가는 선(깊은 곳에서 날아온다)
    'if(s>.5){vec3 ax=normalize(r.xyz+vec3(.01,.02,.03));float t=o*(s>2.5?2.6:s>1.5?.5:.35)*(r.x>0.?1.:-1.);q=c+rot(p-c,ax,t);m=rot(n,ax,t);' +
    'vec3 d=s>2.5?vec3(r.x*1.1,r.y*.9,r.z*1.3-.2):s>1.5?vec3((r.x>0.?1.5:-1.5)+r.x*.4,r.y*.12,r.z*.7):vec3(r.x*.12,(r.y>0.?-1.35:1.35)-r.y*.3,r.z*.7);' +
    'q+=d*o*B;}' +
    'vec4 v=V*vec4(q,1.);float w=-v.z;gl_Position=vec4(v.x*P.x+P.z*w,v.y*P.y+P.w*w,(Z.x*w+Z.y),w);' +
    'float f=dot(normalize(m),normalize(L));vc=s<.5?k:abs(n.z)>.5?k*(.86+.2*f):mix(k*.62,k*1.25+vec3(.16,.16,.30),smoothstep(-.7,.9,f));' +
    'if(s>.5&&n.z>.9)vc=mix(vc,k,e);va=s<.5?G:smoothstep(.0,.10,e+.02)*smoothstep(.16,.34,w);}';
  var FS = 'precision mediump float;varying vec3 vc;varying float va;void main(){gl_FragColor=vec4(vc*va,va);}';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* 조각 자료를 삼각형으로 편다 */
  function mesh(D) {
    var A = [], W = D.w, H = D.h, F = D.f, center = {};
    function at(x, y, p, back) {
      var u = (x - W / 2) / W, v = -(y - H / 2) / W, w = p[0] * u + p[1] * v + p[2];
      if (back) w = w / (1 + back * w / F);
      return [u / w, v / w, -F / w];
    }
    D.pieces.forEach(function (q) {
      var c = center[q.g] || (center[q.g] = [0, 0, 0, 0]);
      for (var i = 0; i < q.v.length; i += 2) { var a = at(q.v[i] / 2, q.v[i + 1] / 2, q.p, 0); c[0] += a[0]; c[1] += a[1]; c[2] += a[2]; c[3]++; }
    });
    function put(a, n, c, r, k, s) { A.push(a[0], a[1], a[2], n[0], n[1], n[2], c[0], c[1], c[2], r[0], r[1], r[2], r[3], k[0], k[1], k[2], s); }
    if (D.wall) {
      var m = 0, z = [0, 0, D.wall], b = [[m, m], [W - m, m], [W - m, H - m], [m, H - m]].map(function (e) { return at(e[0], e[1], z, 0); }), bk = D.bg.map(function (e) { return e / 255; });
      [0, 1, 2, 0, 2, 3].forEach(function (i) { put(b[i], [0, 0, 1], [0, 0, 0], [0, 0, 0, 0], bk, 0); });
    }
    D.pieces.forEach(function (q, id) {
      var t = q.k === 'ghost' ? 0 : q.k === 'line' || q.k === 'slab' ? 3 : q.k === 'flat' || q.k === 'top' ? 2 : 1;
      var g = center[q.g], one = t === 3 || D.wall === 0, c, n = q.v.length / 2, i, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      var f = [], bks = [], col = (q.c || D.ink).map(function (e) { return e / 255; });
      for (i = 0; i < n; i++) { f.push(at(q.v[2 * i] / 2, q.v[2 * i + 1] / 2, q.p, 0)); bks.push(at(q.v[2 * i] / 2, q.v[2 * i + 1] / 2, q.p, q.d));
        x0 = Math.min(x0, q.v[2 * i]); x1 = Math.max(x1, q.v[2 * i]); y0 = Math.min(y0, q.v[2 * i + 1]); y1 = Math.max(y1, q.v[2 * i + 1]); }
      c = one ? [g[0] / g[3], g[1] / g[3], g[2] / g[3]] : at((x0 + x1) / 4, (y0 + y1) / 4, q.p, 0);
      if (t === 1 && x1 - x0 > (y1 - y0) * 1.6) t = 2;
      var s = one ? q.g : id + 500, order = t === 1 ? .0 + .45 * Math.abs(rnd(s + .5)) : t === 2 ? .25 + .45 * Math.abs(rnd(s + .5)) : .5 + .5 * Math.abs(rnd(s + .5));
      var r = [rnd(s), rnd(s + .13), rnd(s + .37), order];
      for (i = 0; i < q.t.length; i++) put(f[q.t[i]], [0, 0, 1], c, r, col, t);
      if (!t) return;
      for (i = q.t.length - 1; i >= 0; i--) put(bks[q.t[i]], [0, 0, -1], c, r, col, t);
      var start = 0;
      q.e.forEach(function (end) {
        for (var j = start; j < end; j++) {
          var k = j + 1 < end ? j + 1 : start, a = f[j], b = f[k], d = bks[j], e = bks[k];
          var ux = b[0] - a[0], uy = b[1] - a[1], l = Math.hypot(ux, uy) || 1, nn = [uy / l, -ux / l, 0];
          [a, d, b, b, d, e].forEach(function (v) { put(v, nn, c, r, col, t); });
        }
        start = end;
      });
    });
    return new Float32Array(A);
  }

  function shader(gl, type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }

  /* fig 안의 그림 자리에 공간을 연다. 실패하면 false 를 돌려주고 그림은 그대로 보인다 */
  function space(fig) {
    var D = (window.OSPACE || {})[fig.dataset.space], pic = fig.querySelector('.space__pic'), img = pic.querySelector('img');
    var host = fig.dataset.stage ? fig.closest(fig.dataset.stage) : pic, mode = fig.dataset.play, again = fig.querySelector('.space__again');
    var cv = document.createElement('canvas'), gl;
    if (calm || !D) return false;
    cv.className = 'space__cv'; cv.setAttribute('aria-hidden', 'true');
    gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return false;
    var pr, data, buf, U = {}, count;
    function setup() {
      pr = gl.createProgram(); gl.attachShader(pr, shader(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(pr, shader(gl, gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr); buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      var off = 0; [['p', 3], ['n', 3], ['c', 3], ['r', 4], ['k', 3], ['s', 1]].forEach(function (a) { var l = gl.getAttribLocation(pr, a[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], gl.FLOAT, false, 68, off * 4); off += a[1]; });
      'V P Z T B G L'.split(' ').forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    }
    try { data = mesh(D); count = data.length / 17; setup(); } catch (e) { return false; }
    host.insertBefore(cv, host.firstChild); fig.classList.add('is-space');

    var zP = -D.f / D.pivot, start = 0, seen = false, raf = 0, last = 0, t = 0;
    var yaw = 0, pit = 0, wantY = 0, wantP = 0, hold = false, free = 0, lost = false, solid = false;
    var long = mode === 'scroll' ? 4200 : 5200;

    function size() {
      var d = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 1.75 : 2), r = cv.getBoundingClientRect(), w = Math.round(r.width * d), h = Math.round(r.height * d);
      if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
      return r;
    }
    function draw(y, p, near, T) {
      var a = size(), b = pic.getBoundingClientRect(), w = cv.width, h = cv.height; if (!w || !b.width) return;
      // 그림 자리와 눈높이가 정확히 맞도록 투영을 옮긴다
      var sx = 2 * b.width / a.width * D.f, sy = 2 * b.width / a.height * D.f;
      var ox = (b.left + b.width / 2 - a.left) / a.width * 2 - 1, oy = 1 - (b.top + b.height / 2 - a.top) / a.height * 2;
      var cy = Math.cos(y), s = Math.sin(y), cp = Math.cos(p), q = Math.sin(p), zc = zP + near;
      gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // V = 옮기기(zc) · 끄덕임 · 돌기 · 옮기기(-zP)
      gl.uniformMatrix4fv(U.V, false, [cy, q * s, -cp * s, 0, 0, cp, q, 0, s, -q * cy, cp * cy, 0, -s * zP, q * cy * zP, -cp * cy * zP + zc, 1]);
      gl.uniform4f(U.P, sx, sy, ox, oy); var n = .12, f = 9; gl.uniform2f(U.Z, (f + n) / (f - n), -2 * f * n / (f - n));
      gl.uniform1f(U.T, T); gl.uniform1f(U.B, 1); gl.uniform1f(U.G, clamp((T - .62) / .3, 0, 1)); gl.uniform3f(U.L, -.35, .8, .45);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
    function photo(on) { if (on !== solid) { solid = on; fig.classList.toggle('is-solid', on); } }
    function frame(now) {
      raf = 0; if (lost) return;
      var dt = Math.min(50, now - (last || now)); last = now;
      if (start) t = clamp(t + dt / long, 0, 1);
      var turn = 1 - ease(clamp((t - .1) / .9, 0, 1)), r = host.getBoundingClientRect(), away = 0;
      // 화면을 지나 올라가면 그림이 다시 공간으로 열린다
      if (mode === 'scroll') { var sec = fig.closest('section').getBoundingClientRect(); away = clamp((-sec.top - innerHeight * .06) / Math.max(1, sec.height - innerHeight * .5), 0, 1); away = away * 1.05; }
      else away = clamp((-r.top - r.height * .08) / r.height, 0, 1) * .75;
      var ty = wantY + away, tp = wantP + away * .16, g = 1 - Math.pow(.0022, dt / 1000);
      yaw += (ty - yaw) * g; pit += (tp - pit) * g;
      var settle = t >= 1 && Math.abs(yaw) + Math.abs(pit) < .004 && Math.abs(ty) + Math.abs(tp) < .004;
      var spin = mode === 'scroll' ? 1.25 : -1.02;
      draw(yaw + turn * spin, pit + turn * .3, turn * (mode === 'scroll' ? .15 : .42) - Math.min(.3, Math.abs(yaw) * .25), t);
      if (t > .8) fig.classList.add('is-told');
      photo(settle);
      var moving = t < 1 || hold || Math.abs(ty - yaw) + Math.abs(tp - pit) > .0006;
      if (seen && moving) go(); else last = 0;
    }
    function go() { if (!raf && seen && !lost) raf = requestAnimationFrame(frame); }

    var io = new IntersectionObserver(function (en) {
      seen = en[en.length - 1].isIntersecting; if (seen && !start && en[en.length - 1].intersectionRatio > .2) start = 1; if (seen) go();
    }, { threshold: [0, .22] });
    io.observe(pic);
    addEventListener('scroll', go, { passive: true }); addEventListener('resize', go);
    /* 마우스는 올려 움직이고, 손가락은 옆으로 끈다 */
    function aim(e) { var b = pic.getBoundingClientRect(); wantY = ((e.clientX - b.left) / b.width - .5) * 1.5; wantP = ((e.clientY - b.top) / b.height - .5) * .55; go(); }
    function rest() { hold = false; wantY = wantP = 0; go(); }
    pic.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') aim(e); else if (hold) { wantY = clamp(wantY + (e.clientX - free) / 220, -.95, .95); free = e.clientX; go(); } });
    pic.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { hold = true; free = e.clientX; go(); } });
    pic.addEventListener('pointerleave', rest); pic.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') rest(); }); pic.addEventListener('pointercancel', rest);
    if (again) { again.hidden = false; again.addEventListener('click', function () { t = 0; start = 1; fig.classList.remove('is-told'); wantY = wantP = 0; photo(false); go(); }); }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; fig.classList.add('is-solid'); });
    cv.addEventListener('webglcontextrestored', function () { try { setup(); lost = false; solid = true; go(); } catch (e) { /* 그림이 그대로 보인다 */ } });
    return true;
  }
  document.querySelectorAll('[data-space]').forEach(function (f) { try { if (!space(f)) f.classList.add('is-solid'); } catch (e) { f.classList.remove('is-space'); f.classList.add('is-solid'); } });
})();
