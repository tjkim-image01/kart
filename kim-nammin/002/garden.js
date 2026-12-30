/* 003의 입체 정원을 홈페이지에서 조용히 미리 본다. */
(() => {
  const section = document.querySelector('#garden');
  const find = (selector) => section.querySelector(selector);
  const stage = find('.garden__scene'), canvas = find('canvas'), poster = find('img');
  const play = find('.garden__play'), title = find('.garden__meta button');
  const number = find('.garden__meta span'), bar = find('.garden__bar span'), enter = find('a');
  const dialog = document.querySelector('.view'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const order = ['w08','w07','w06','w12','w09','w10','w11','w05','w03','w04','w02','w01','w13','w14','w15','w16'];
  const count = order.length, hold = 3.8, travel = 3.6, duration = hold + travel;
  let index = 0, elapsed = 0, time = 0, paused = reduce.matches, visible = false;
  let frame = 0, last = 0, draw, started = false, current = -1;
  function describe(i) {
    if (i === current) return;
    current = i;
    const work = WORKS.find(w => w.id === order[i]);
    number.textContent = String(i + 1).padStart(2, '0') + ' / ' + count;
    title.textContent = work.t;
    title.title = work.t + ' 원작 크게 보기';
    find('.garden__look').setAttribute('aria-label', title.title);
    section.querySelectorAll('[data-open]').forEach(b => b.dataset.open = work.id);
    enter.href = '../003/index.html?stop=' + i;
    if (!draw) { poster.src = 'img/' + work.id + '.webp'; poster.alt = work.a; }
  }
  function label() {
    play.classList.toggle('is-paused', paused);
    play.title = paused ? '미리보기 재생' : '미리보기 멈추기';
    play.setAttribute('aria-label', play.title);
  }
  function render() {
    const u = Math.max(0, (elapsed - hold) / travel);
    describe((index + (u >= .5 ? 1 : 0)) % count);
    bar.style.transform = 'scaleX(' + (index + elapsed / duration) / count + ')';
    if (draw) draw(index, u, time);
  }
  function shown() { return visible && !document.hidden && !dialog.open; }
  function tick(now) {
    frame = 0;
    if (!shown()) return;
    const dt = Math.min(.2, (now - (last || now)) / 1000);
    last = now;
    if (!paused) {
      time += dt;
      elapsed += dt;
      if (elapsed >= duration) { index = (index + 1) % count; elapsed -= duration; }
    }
    render();
    if (!paused) frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (!shown()) { cancelAnimationFrame(frame); frame = 0; last = 0; return; }
    if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
  }
  function step(by) {
    index = (current + by + count) % count;
    elapsed = 0;
    describe(index);
    wake();
  }
  play.addEventListener('click', () => {
    paused = !paused;
    if (!paused) load();
    label(); wake();
  });
  section.querySelectorAll('[data-skip]').forEach(b => b.addEventListener('click', () => step(+b.dataset.skip)));
  section.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); }
  });
  document.addEventListener('visibilitychange', wake);
  new MutationObserver(wake).observe(dialog, {attributes:true, attributeFilter:['open']});
  reduce.addEventListener('change', () => { paused = reduce.matches; label(); if (!paused && visible) load(); wake(); });
  new IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting;
    if (visible && !paused) load();
    wake();
  }).observe(section);
  describe(0); label();

  function fallback() {
    draw = null;
    stage.classList.remove('is-ready');
    current = -1;
    describe(index);
    wake();
  }
  async function load() {
    if (started || location.protocol === 'file:' || !window.WebGL2RenderingContext) return;
    started = true;
    try {
      const [T, {STOPS}, {buildWorld, U}, {buildWorks}] = await Promise.all([
        import('three'), import('../003/src/stops.js'), import('../003/src/world.js'), import('../003/src/works.js')
      ]);
      const context = canvas.getContext('webgl2', {antialias:false});
      if (!context) return;
      STOPS.forEach((s, i) => order[i] = s.id);
      T.ColorManagement.enabled = false;
      const renderer = new T.WebGLRenderer({canvas, antialias:false});
      renderer.outputColorSpace = T.LinearSRGBColorSpace;
      const small = stage.clientWidth <= 860;
      // 작은 미리보기는 760px 그림과 전시실의 깊이 지도를 사용한다.
      T.DefaultLoadingManager.setURLModifier(src => '../003/' + src.replace(/(w\d+)\.webp$/, '$1-s.webp'));
      const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, .1, 900);
      const world = buildWorld(scene, small ? .22 : .4);
      const art = buildWorks(scene, small ? 104 : 156);
      const dist = {}, positions = STOPS.map(() => new T.Vector3()), paths = [];
      const tan = Math.tan(25 * Math.PI / 180);
      let pixelRatio = Math.min(devicePixelRatio, small ? 1.4 : 1.15);
      function resize() {
        const w = stage.clientWidth, h = stage.clientHeight;
        if (!w || !h) return;
        const phone = w <= 860;
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.setViewOffset(w, h, phone ? 0 : -.19 * w, 0, w, h);
        U.dpr.value = pixelRatio;
        U.proj.value = h * pixelRatio / (2 * tan);
        STOPS.forEach((s, i) => {
          const d = Math.max(s.H / .69, s.W / (camera.aspect * (phone ? .8 : .46))) / (2 * tan);
          dist[s.id] = d;
          positions[i].copy(s.c).addScaledVector(s.n, d);
        });
        // 부채는 옆으로 돌아가고, 캔버스 그림은 펼쳐진 점 사이로 지나간다.
        for (let i = 0; i < count - 1; i++) {
          const s = STOPS[i], next = positions[i+1];
          const mid = s.c.clone().addScaledVector(new T.Vector3(s.n.z, 0, -s.n.x), s.side * s.W * .86);
          const arc = mid.clone().lerp(next,.46);
          arc.y += 1.4;
          paths[i] = new T.CatmullRomCurve3([positions[i], mid, arc, next]);
          paths[i].updateArcLengths();
        }
      }
      resize();
      const ahead = new T.Vector3(), target = new T.Vector3();
      const smooth = v => v * v * (3 - 2 * v);
      let samples = 0, sampleStart = 0;
      function paint(i, u, seconds) {
        const s = STOPS[i], next = STOPS[(i + 1) % count], pos = camera.position;
        const f = smooth(u);
        // 작품 앞에서도 잠시 천천히 가까워진 뒤 점 사이를 통과한다.
        camera.zoom = .96 + .08 * (u ? 1 - f : smooth(elapsed / hold));
        camera.updateProjectionMatrix();
        if (i < count - 1) {
          paths[i].getPointAt(f, pos);
          paths[i].getTangentAt(f, ahead);
          target.copy(s.n).negate().lerp(ahead, Math.min(1, f * 5));
          target.lerp(ahead.copy(next.n).negate(), smooth(Math.max(0, (f - .4) / .6)));
          camera.lookAt(target.add(pos));
        } else {
          const k = u < .5 ? i : 0;
          pos.copy(positions[k]).addScaledVector(STOPS[k].n, u < .5 ? -f * 12 : (1 - f) * 22);
          camera.lookAt(STOPS[k].c);
        }
        canvas.style.opacity = i === count-1 && u ? Math.min(1, Math.abs(u-.5)*6) : '';
        U.cam.value.copy(pos);
        U.time.value = seconds;
        U.focus.value = Math.max(7, Math.min(pos.distanceTo(s.c),pos.distanceTo(next.c)));
        art.update(pos, dist);
        renderer.render(scene,camera);
        stage.classList.add('is-ready');
        if (!paused && ++samples === 45) {
          if (seconds - sampleStart > 1.8 && pixelRatio > .8) {
            pixelRatio = Math.max(.8, pixelRatio * .8);
            world.thin(.7);
            resize();
          }
          sampleStart = seconds;
          samples = 0;
        }
      }
      canvas.addEventListener('webglcontextlost', fallback, {once:true});
      const textures = new Promise(resolve => { T.DefaultLoadingManager.onLoad = resolve; });
      art.update(positions[index], dist);
      await Promise.all([renderer.compileAsync(scene, camera), textures]);
      T.DefaultLoadingManager.onLoad = wake;
      if (context.isContextLost()) return;
      draw = paint;
      new ResizeObserver(() => { resize(); wake(); }).observe(stage);
      wake();
    } catch { fallback(); }
  }
})();
