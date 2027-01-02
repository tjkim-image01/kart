/* 작품의 선으로 의자를 짓는 엔진. 홈페이지(story.js)와 영상(tools/film/)이 함께 쓴다.
   자료는 lines-data.js. 막대 하나의 자세는 숫자 13개: 자리 xyz, 크기 xyz, 회전 xyzw, 색 rgb.
   카메라 정면에서는 앞뒤로 떠 있는 막대도 원작과 정확히 겹친다. 화면 세로가 -1 ~ 1 이다. */
(function () {
  'use strict';
  var N = 800, K = 13, D = 3;                       // 막대 수, 막대 하나의 숫자, 눈까지의 거리
  function rnd(i, k) { var x = Math.sin(i * 127.1 + k * 311.7 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function span(x, a, b) { return clamp((x - a) / (b - a), 0, 1); }
  var ease = {
    out: function (t) { return 1 - Math.pow(1 - t, 4); },
    io: function (t) { return t < .5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; },
    soft: function (t) { return t * t * (3 - 2 * t); },
    back: function (t) { var c = 1.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  };
  function hex(h) { return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; }
  function quat(yaw, pitch, roll) {                 // y, x, z 차례로 돌린다
    var a = Math.sin(yaw / 2), b = Math.cos(yaw / 2), c = Math.sin(pitch / 2), d = Math.cos(pitch / 2), e = Math.sin(roll / 2), f = Math.cos(roll / 2);
    return [b * c * f + a * d * e, a * d * f - b * c * e, b * d * e - a * c * f, b * d * f + a * c * e];
  }

  /* 작품 자료: 긴 막대부터 차례로 놓아, 작품이 바뀔 때 큰 선은 큰 선으로 이어지게 한다 */
  var cache = {};
  function data(id) {
    if (cache[id]) return cache[id];
    var w = window.OLINES[id], list = [], b = w.bars;
    for (var i = 0; i < b.length; i += 6) list.push({ x: b[i] / 1e4, y: b[i + 1] / 1e4, l: b[i + 2] / 1e4, t: b[i + 3] / 1e4, a: b[i + 4] / 100 * Math.PI / 180, c: b[i + 5], n: i / 6 });
    list.sort(function (p, q) { return q.l * Math.sqrt(q.t) - p.l * Math.sqrt(p.t); });
    list.forEach(function (o) { var a = Math.abs(Math.sin(o.a)); o.up = a > .8; o.flat = a < .5; });
    return cache[id] = { w: w.w, h: w.h, ratio: w.h / w.w, bg: hex(w.bg), pal: w.pal.map(hex), back: w.back, list: list };
  }

  /* 작품 자세. at: 가운데 x, y 와 너비(화면 단위). deep: 앞뒤로 띄우는 정도, thick: 막대의 두께감 */
  function work(id, at, deep, thick, out) {
    var d = data(id), list = d.list, n = d.pal.length; out = out || new Float32Array(N * K);
    for (var i = 0; i < N; i++) {
      var o = i * K, q = list[i];
      if (!q) {                                     // 남는 막대는 어느 선 속에 접어 둔다
        q = list[i % list.length];
        var m = 1; out[o + 3] = out[o + 4] = out[o + 5] = 0;
      } else m = 0;
      var z = deep * ((q.c + rnd(q.n, 1)) / n - .62) + .0025 * q.c + .0000025 * q.n, k = (D - z) / D, c = d.pal[q.c];
      out[o] = (at.x + q.x * at.w) * k; out[o + 1] = (at.y + q.y * at.w) * k; out[o + 2] = z;
      if (!m) { out[o + 3] = q.l * at.w * k; out[o + 4] = q.t * at.w * k; out[o + 5] = Math.min(q.t * at.w * 1.4, .05) * thick; }
      out[o + 6] = 0; out[o + 7] = 0; out[o + 8] = Math.sin(q.a / 2); out[o + 9] = Math.cos(q.a / 2);
      out[o + 10] = c[0]; out[o + 11] = c[1]; out[o + 12] = c[2];
    }
    return out;
  }
  function copy(a) { return new Float32Array(a); }

  /* 두 자세 사이. order(i): 0~1 막대마다의 차례, gap: 차례의 폭, arc: 가는 길에 앞으로 부푸는 정도 */
  function blend(a, b, t, o, out) {
    o = o || {}; out = out || new Float32Array(N * K); var gap = o.gap == null ? .5 : o.gap, e = o.ease || ease.io, arc = o.arc || 0, spin = o.spin || 0;
    if (t <= 0) { out.set(a); return out; } if (t >= 1) { out.set(b); return out; }
    for (var i = 0; i < N; i++) {
      var p = i * K, r = o.order ? o.order(i) : rnd(i, 2), u = e(clamp((t - r * gap) / (1 - gap), 0, 1)), s = Math.sin(Math.PI * clamp(u, 0, 1)), j;
      for (j = 0; j < 6; j++) out[p + j] = mix(a[p + j], b[p + j], u);
      if (arc) { out[p] += s * arc * (rnd(i, 3) - .5) * 1.4; out[p + 1] += s * arc * (rnd(i, 4) - .5) * 1.2; out[p + 2] += s * arc * rnd(i, 5) * 1.5; }
      var dot = a[p + 6] * b[p + 6] + a[p + 7] * b[p + 7] + a[p + 8] * b[p + 8] + a[p + 9] * b[p + 9], g = dot < 0 ? -1 : 1, q = [0, 0, 0, 0], l = 0;
      for (j = 0; j < 4; j++) q[j] = mix(a[p + 6 + j], g * b[p + 6 + j], u);
      if (spin) { q[0] += s * spin * (rnd(i, 6) - .5); q[1] += s * spin * (rnd(i, 7) - .5); q[2] += s * spin * (rnd(i, 8) - .5); }
      l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; for (j = 0; j < 4; j++) out[p + 6 + j] = q[j] / l;
      for (j = 10; j < 13; j++) out[p + j] = mix(a[p + j], b[p + j], clamp(u * 1.3 - .15, 0, 1));
    }
    return out;
  }

  /* 짓기 전: 세로선은 바닥 아래에서, 가로선은 옆에서, 비스듬한 선은 앞에서 온다 */
  function before(id, a, way) {
    var out = copy(a), list = data(id).list;
    for (var i = 0; i < N; i++) {
      var p = i * K, q = list[i % list.length];
      if (q.up) out[p + 1] += (way || -1) * 3.2; else if (q.flat) out[p] += (rnd(i, 9) < .5 ? -1 : 1) * 9; else { out[p] *= 2.4; out[p + 1] *= 2.4; out[p + 2] += 3.4; }
    }
    return out;
  }
  /* 흩어진 자세: 공간에 가득 떠 있는 선 */
  function scatter(a, wide, seed) {
    var out = copy(a); seed = seed || 0;
    for (var i = 0; i < N; i++) {
      var p = i * K, q = quat((rnd(i, 21 + seed) - .5) * 2.2, (rnd(i, 22 + seed) - .5) * 1.6, rnd(i, 23 + seed) * 6.28);
      out[p] = (rnd(i, 24 + seed) - .5) * 4.4 * wide; out[p + 1] = (rnd(i, 25 + seed) - .5) * 2.8 * wide; out[p + 2] = (rnd(i, 26 + seed) - .72) * 5 * wide;
      out[p + 5] = Math.max(out[p + 5], Math.min(out[p + 4], .03)); for (var j = 0; j < 4; j++) out[p + 6 + j] = q[j];
    }
    return out;
  }
  /* 무너진 자세: 바닥에 쌓인 선 */
  function heap(a, floor, cx) {
    var out = copy(a); cx = cx || 0;
    for (var i = 0; i < N; i++) {
      var p = i * K, x = (a[p] - cx) * .85 + (rnd(i, 31) - .5) * .8, z = (rnd(i, 32) - .5) * 1.5 - .1, r = Math.exp(-(x * x * 1.5 + z * z * 2.2));
      var q = quat(rnd(i, 33) * 6.28, 0, (rnd(i, 34) - .5) * .5 * r);
      out[p] = cx + x; out[p + 2] = z; out[p + 1] = floor + a[p + 4] / 2 + rnd(i, 35) * .42 * r + .004; out[p + 5] = Math.min(Math.max(a[p + 4], .004), .05);
      for (var j = 0; j < 4; j++) out[p + 6 + j] = q[j];
    }
    return out;
  }
  /* 무너지기: 위에서부터 떨어지고 한 번 튄다 */
  function fall(a, b, t, out) {
    out = out || new Float32Array(N * K);
    for (var i = 0; i < N; i++) {
      var p = i * K, high = clamp((a[p + 1] + 1) / 2, 0, 1), wait = .32 * (1 - high) * .6 + rnd(i, 36) * .2, u = clamp((t - wait) / (.3 + .18 * Math.sqrt(high)), 0, 1), v = u * u, j;
      var hop = t > wait + .3 + .18 * Math.sqrt(high) ? 0 : 0, after = clamp((t - wait - .3 - .18 * Math.sqrt(high)) / .16, 0, 1);
      hop = 4 * after * (1 - after) * .11 * rnd(i, 37);
      for (j = 0; j < 13; j++) out[p + j] = mix(a[p + j], b[p + j], j === 1 ? v : u);
      out[p + 1] += hop;
      var g = a[p + 6] * b[p + 6] + a[p + 7] * b[p + 7] + a[p + 8] * b[p + 8] + a[p + 9] * b[p + 9] < 0 ? -1 : 1, l = 0;
      for (j = 6; j < 10; j++) { out[p + j] = mix(a[p + j], g * b[p + j], ease.soft(u)); l += out[p + j] * out[p + j]; }
      l = Math.sqrt(l) || 1; for (j = 6; j < 10; j++) out[p + j] /= l;
    }
    return out;
  }
  /* 흔들기: 바닥을 축으로 기울고, 막대마다 조금씩 어긋난다 */
  function shake(a, amt, time, floor) {
    if (amt <= 0) return a; var s = Math.sin(time * 7.3) * .6 + Math.sin(time * 11.9) * .4;
    for (var i = 0; i < N; i++) {
      var p = i * K, h = a[p + 1] - floor, j = Math.sin(time * (9 + rnd(i, 41) * 14) + i) * amt;
      a[p] += h * s * amt * .16 + j * .028; a[p + 1] += j * .018 * Math.sin(i); a[p + 2] += j * .05;
      var z = (s * .1 * amt + j * .06) / 2, qx = a[p + 6], qy = a[p + 7], qz = a[p + 8], qw = a[p + 9], c = Math.cos(z), n = -Math.sin(z);
      a[p + 6] = c * qx - n * qy; a[p + 7] = c * qy + n * qx; a[p + 8] = c * qz + n * qw; a[p + 9] = c * qw - n * qz;
    }
    return a;
  }

  var VS = '#version 300 es\nprecision highp float;layout(location=0)in vec3 v;layout(location=1)in vec3 n;layout(location=2)in vec3 P;layout(location=3)in vec3 S;layout(location=4)in vec4 Q;layout(location=5)in vec3 C;' +
    'uniform mat4 V;uniform vec4 J;uniform vec3 G;uniform float F,W,H;uniform vec3 E;out vec3 c;' +
    'vec3 r(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}' +
    'void main(){vec3 w=P+r(Q,v*S),m=r(Q,n);if(W>.5){float h=max(w.y-H,0.);w=vec3(w.x+h*.42,H,w.z-h*.3);}' +
    'vec4 e=V*vec4(w,1.);float d=-e.z;gl_Position=vec4(e.x*J.x,e.y*J.y,d*J.z+J.w,d);' +
    'float f=dot(normalize(m),normalize(vec3(-.35,.8,.45)));vec3 side=mix(C*.6,C*1.12+vec3(.13,.13,.2),smoothstep(-.6,.95,f));' +
    'c=n.z>.5?C:side;if(W>.5)c=E;c=mix(c,G,1.-exp(-F*max(d-3.,0.)));}';
  var FS = '#version 300 es\nprecision mediump float;in vec3 c;out vec4 o;uniform float A;void main(){o=vec4(c*A,A);}';

  function Stage(cv, opt) {
    opt = opt || {};
    var gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: !!opt.keep, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    var U = {}, inst;
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    this.setup = function () {
      var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      var m = [], f = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
      f.forEach(function (n) {                        // 앞면이 z=0 이고 두께는 뒤로 자란다
        var a = Math.abs(n[2]) ? [1, 0, 0] : [0, 0, 1], b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]];
        [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (k) { for (var i = 0; i < 3; i++) m.push((n[i] + a[i] * k[0] + b[i] * k[1]) / 2 - (i === 2 ? .5 : 0)); m.push(n[0], n[1], n[2]); });
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); var at = 0;
      [3, 3, 4, 3].forEach(function (n, i) { gl.enableVertexAttribArray(i + 2); gl.vertexAttribPointer(i + 2, n, gl.FLOAT, false, K * 4, at); gl.vertexAttribDivisor(i + 2, 1); at += n * 4; });
      ['V', 'J', 'G', 'F', 'W', 'H', 'E', 'A'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    };
    this.size = function (w, h) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } };
    /* cam: yaw, pitch, roll, near(앞으로 간 거리), x, y(도는 중심). see: bg, fog, floor(그림자를 떨어뜨릴 바닥), alpha */
    this.clear = function () { gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
    this.draw = function (pose, cam, see) {
      cam = cam || {}; see = see || {}; var asp = cv.width / cv.height, y = cam.yaw || 0, p = cam.pitch || 0, r = cam.roll || 0;
      var cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r), X = cam.x || 0, Y = cam.y || 0, Z = cam.z || 0;
      // 행: 카메라 축. 점 (X,Y,Z)를 중심으로 돈다
      var a = [cy, 0, sy], b = [sp * sy, cp, -sp * cy], c = [-cp * sy, sp, cp * cy];
      var u = [0, 1, 2].map(function (i) { return cr * a[i] - sr * b[i]; }), v = [0, 1, 2].map(function (i) { return sr * a[i] + cr * b[i]; });
      var tx = X - (u[0] * X + u[1] * Y + u[2] * Z) + (cam.px || 0), ty = Y - (v[0] * X + v[1] * Y + v[2] * Z) + (cam.py || 0), tz = Z - (c[0] * X + c[1] * Y + c[2] * Z) - D + (cam.near || 0);
      gl.uniformMatrix4fv(U.V, false, [u[0], v[0], c[0], 0, u[1], v[1], c[1], 0, u[2], v[2], c[2], 0, tx, ty, tz, 1]);
      var n = .06, f = 30; gl.uniform4f(U.J, D / asp, D, (f + n) / (f - n), -2 * f * n / (f - n));
      var bg = see.bg || [1, 1, 1]; gl.uniform3f(U.G, bg[0], bg[1], bg[2]); gl.uniform1f(U.F, see.fog || 0); gl.uniform1f(U.A, see.alpha == null ? 1 : see.alpha);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, pose, gl.DYNAMIC_DRAW);
      if (see.floor != null) {
        var k = see.dark == null ? .84 : see.dark, l = bg[0] + bg[1] + bg[2] < .5;
        gl.uniform1f(U.W, 1); gl.uniform1f(U.H, see.floor); gl.uniform3f(U.E, l ? bg[0] * .5 : bg[0] * k, l ? bg[1] * .5 : bg[1] * k, l ? bg[2] * .5 : bg[2] * k);
        gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, pose.length / K); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      }
      gl.uniform1f(U.W, 0); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, pose.length / K);
    };
    this.setup(); this.gl = gl;
  }
  window.OLines = { N: N, K: K, D: D, Stage: Stage, data: data, work: work, before: before, blend: blend, scatter: scatter, heap: heap, fall: fall, shake: shake, copy: copy, rnd: rnd, clamp: clamp, mix: mix, span: span, ease: ease, hex: hex, quat: quat };
})();
