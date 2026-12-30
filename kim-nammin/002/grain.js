/* 물감 알갱이. 원작 사진에서 색을 읽어 점 하나하나로 그린다.
   Grain(canvas, 그림들) 은 draw({a,b,p,intro,out,...}) 로 두 그림 사이의 한 순간을 그린다. */
function Grain(canvas, imgs, N) {
  'use strict';
  var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  var VS = [
    'precision highp float;',
    'attribute vec2 uv; attribute vec4 r;',
    'uniform vec2 V, M; uniform vec4 RA, RB; uniform float p, intro, fall, time, px, n, hov, show, dustA; uniform sampler2D TA, TB;',
    'varying vec4 col; varying float rnd;',
    'float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }',
    'float ns(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }',
    'float ez(float t){ t = clamp(t, 0., 1.); return t*t*(3.-2.*t); }',
    'void main(){',
    '  float m = min(V.x, V.y);',
    '  vec2 cloud = (r.yz * 1.16 - .08) * V + vec2(sin(time*.11 + r.x*40.), cos(time*.09 + r.w*40.)) * 22.;',
    '  vec2 pos; float size, al; vec3 c;',
    '  if (r.x > 1.) {',                                   /* 언제나 떠다니는 금가루 */
    '    pos = cloud + vec2(0., mod(time*(3.+r.w*7.), V.y*1.16)); pos.y = mod(pos.y + .08*V.y, V.y*1.16) - .08*V.y;',
    '    size = 1. + r.w*r.w*2.2; al = dustA * (.2 + .5*r.w) * (.6 + .4*sin(time*.8 + r.y*50.)); c = vec3(.80,.66,.40); rnd = 1.;',
    '  } else {',
    '    float d = r.x*.16 + ns(uv*3.)*.54;',
    '    float e = ez(p*1.7 - d);',
    '    vec2 A = RA.xy + uv*RA.zw, B = RB.xy + uv*RB.zw;',
    '    float arc = sin(3.14159*e);',
    '    float an = 6.2832*2.*ns(uv*2.3 + r.yz*.16 + e*1.1);',
    '    pos = mix(A, B, e) + vec2(cos(an), sin(an)) * arc * m * (.10 + .30*r.w*r.w);',
    '    pos.y -= arc * m * .07;',
    '    float far = clamp(length((uv - .5)*2.), 0., 1.);',
    '    float ie = ez(intro*1.9 - (.55*(1.-far) + .35*r.x));',
    '    float sw = (1.-ie)*ie*4.;',
    '    pos = mix(cloud, pos, ie) + vec2(cos(an), sin(an)) * sw * m * .06;',
    '    float o = clamp(fall*1.7 - (r.x*.35 + (1.-uv.y)*.35), 0., 1.);',
    '    pos += vec2((ns(uv*5. + r.yz) - .5) * 260. * o, o*o*V.y*(.45 + .5*r.w));',
    '    float fly = max(max(arc, 1.-ie), min(1., o*3.));',
    '    vec2 dm = pos - M; float L = hov * smoothstep(130., 0., length(dm)); L *= step(.45, r.w);',
    '    pos += normalize(dm + .001) * L * 34. * r.w; ',
    '    float cell = RA.z / n;',
    '    size = mix(cell*1.35, .9 + r.w*r.w*3.6, clamp(fly*2.2 + L, 0., 1.));',
    '    c = mix(texture2D(TA, uv).rgb, texture2D(TB, uv).rgb, smoothstep(.25, .75, e));',
    '    c = mix(c, c*1.45 + .06, fly);',
    '    al = max(show, L) * mix(1., .3 + .7*step(.35, r.w), clamp(fly*1.5, 0., 1.));',
    '    al *= mix(mix(.08, .8, step(.8, r.w)), 1., smoothstep(0., .5, ie)) * (1. - smoothstep(.7, 1., o));',
    '    rnd = clamp(fly*2. + L, 0., 1.);',
    '  }',
    '  gl_Position = vec4(pos.x/V.x*2.-1., 1.-pos.y/V.y*2., 0., 1.); gl_PointSize = max(1., size*px); col = vec4(c*al, al);',
    '}'].join('\n');
  var FS = 'precision mediump float; varying vec4 col; varying float rnd; void main(){ float d = length(gl_PointCoord - .5); if (rnd > .3 && d > .5) discard; gl_FragColor = col; }';
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  var U = {}; ['V', 'M', 'RA', 'RB', 'p', 'intro', 'fall', 'time', 'px', 'n', 'hov', 'show', 'dustA', 'TA', 'TB'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
  var DUST = 260, total = N * N + DUST, d = new Float32Array(total * 6), k = 0, i;
  for (i = 0; i < total; i++) {
    var dust = i >= N * N;
    d[k++] = dust ? 0 : (i % N + .5) / N; d[k++] = dust ? 0 : (Math.floor(i / N) + .5) / N;
    d[k++] = dust ? 2 : Math.random(); d[k++] = Math.random(); d[k++] = Math.random(); d[k++] = Math.random();
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
  [['uv', 2, 0], ['r', 4, 8]].forEach(function (a) { var l = gl.getAttribLocation(pr, a[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], gl.FLOAT, false, 24, a[2]); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  var tex = imgs.map(function (im) {
    var c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(im, 0, 0, 512, 512);
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  });
  var W = 0, H = 0, dpr = 1;
  this.size = function () { dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; };
  this.draw = function (s) {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[s.a]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[s.b]);
    gl.uniform1i(U.TA, 0); gl.uniform1i(U.TB, 1); gl.uniform2f(U.V, W, H); gl.uniform2f(U.M, s.mx || -999, s.my || -999);
    gl.uniform4fv(U.RA, s.ra); gl.uniform4fv(U.RB, s.rb);
    ['p', 'intro', 'fall', 'time', 'hov', 'show', 'dustA'].forEach(function (q) { gl.uniform1f(U[q], s[q] || 0); });
    gl.uniform1f(U.px, dpr); gl.uniform1f(U.n, N); gl.drawArrays(gl.POINTS, 0, total);
  };
  this.size();
}

/* 물감의 결. 사진의 명암을 높이로 보고 한쪽에서 빛을 비춘다. */
function Lamp(canvas) {
  'use strict';
  var gl = canvas.getContext('webgl', { alpha: false }); if (!gl) return;
  var VS = 'attribute vec2 a; varying vec2 v; void main(){ v = vec2(a.x*.5+.5, .5-a.y*.5); gl_Position = vec4(a, 0., 1.); }';
  var FS = [
    'precision highp float; varying vec2 v; uniform sampler2D T; uniform vec2 L; uniform float full, w;',
    'float h(vec2 q){ return dot(texture2D(T, q).rgb, vec3(.35,.45,.2)); }',
    'vec2 gr(float s){ return vec2(h(v+vec2(s,0.))-h(v-vec2(s,0.)), h(v+vec2(0.,s))-h(v-vec2(0.,s))); }',
    'void main(){',
    '  vec3 c = texture2D(T, v).rgb; vec2 g = gr(1.2/w)*1.5 + gr(3.5/w)*1.5 + gr(9./w)*.8;',
    '  vec3 n = normalize(vec3(-g*1.05, 1.)); vec3 l = vec3(L - v, .16); float d = length(l.xy); l = normalize(l);',
    '  float at = 1./(1. + d*d*11.); float df = max(dot(n, l), 0.);',
    '  float sp = pow(max(dot(n, normalize(l + vec3(0.,0.,1.))), 0.), 38.);',
    '  vec3 lit = c*(.06 + df*at*1.75*vec3(1.08,1.,.88)) + sp*at*.14*vec3(1.,.9,.7);',
    '  gl_FragColor = vec4(mix(lit, c, full), 1.);',
    '}'].join('\n');
  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  var u = { L: gl.getUniformLocation(pr, 'L'), full: gl.getUniformLocation(pr, 'full'), w: gl.getUniformLocation(pr, 'w') };
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); });
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE); });
  this.ready = false; var iw = 1;
  this.image = function (im) { iw = im.naturalWidth; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); this.ready = true; };
  this.draw = function (x, y, full) {
    var d = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * d); if (canvas.width !== w) canvas.width = canvas.height = w;
    gl.viewport(0, 0, w, w); gl.uniform2f(u.L, x, y); gl.uniform1f(u.full, full); gl.uniform1f(u.w, Math.min(iw, w * 1.2)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
