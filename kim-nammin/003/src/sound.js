/* 잔잔한 울림. 소리 파일 없이 브라우저가 만든다. 세상마다 화음이 바뀐다 */
const CH = [[110, 164.8, 220, 277.2], [98, 146.8, 233.1, 293.7], [130.8, 196, 246.9, 329.6], [103.8, 155.6, 233.1, 311.1], [87.3, 130.8, 220, 329.6], [116.5, 174.6, 233.1, 349.2], [123.5, 185, 277.2, 370]];
let ctx, out, wet, voices = [], timer, cur = 0;
function boot() {
  ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0; const lim = ctx.createDynamicsCompressor(); out.connect(lim).connect(ctx.destination);
  const n = ctx.sampleRate * 4.5 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
  wet = ctx.createConvolver(); wet.buffer = ir; const wg = ctx.createGain(); wg.gain.value = .5; wet.connect(wg).connect(out);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; lp.connect(out); lp.connect(wet); const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .05; lg.gain.value = 240; lfo.connect(lg).connect(lp.frequency); lfo.start();
  voices = CH[cur].map((f, i) => [-3, 3].map((dt) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = dt * (1 + i); g.gain.value = i ? .035 : .07; o.connect(g).connect(lp); o.start(); return o; }));
}
function bell() { const c = CH[cur], f = c[1 + Math.random() * 3 | 0] * (Math.random() < .5 ? 2 : 4), t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.028, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 3.4); o.connect(g); g.connect(wet); g.connect(out); o.start(t); o.stop(t + 3.5); timer = setTimeout(bell, 1300 + Math.random() * 3600); }
export const sound = {
  on: false,
  set(v) { this.on = v; if (v && !ctx) boot(); if (!ctx) return; if (v) ctx.resume(); clearTimeout(timer); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v ? .8 : 0, ctx.currentTime, v ? 1.6 : .35); if (v) timer = setTimeout(bell, 1500); },
  world(k) { if (k === cur) return; cur = k; if (ctx) voices.forEach((p, i) => p.forEach((o) => o.frequency.setTargetAtTime(CH[k][i], ctx.currentTime, 1.8))); }
};
