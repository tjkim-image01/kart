/* 005의 첫 배너. 002의 전시장만 그리며 메뉴와 재생 조작은 005에서 맡는다. */
import * as T from 'three';
import { R, LEN, EYE, arrange, build, hang, height, spots, years, lit } from '../002/src/world.js';

export function banner(canvas, rooms, onYear) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'low-power'});
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(55, 1, .08, 26);
  scene.background = new T.Color('#0f1f1a');
  arrange(rooms);
  build(scene);
  hang(scene, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
  for (const year of years) year.mesh.position.y -= .25;
  const loader = new T.TextureLoader();
  let position = years[0].s, current = -1, playing = false, frame = 0, last = 0;
  // 화면에 들어올 그림만 미리 읽는다. 멀리 이동하면 새 위치에 맞춰 다시 읽는다.
  function prepare() {
    for (const p of spots) {
      const distance = p.s - position;
      p.mesh.visible = !!p.mesh.material.map && distance > -10 && distance < 18;
      if (distance < -14 || distance > 25) {
        if (p.texture) {
          p.mesh.material.map = null;
          p.texture.dispose();
          p.texture = null;
        }
      } else if (distance > -10 && distance < 19 && !p.texture) {
        p.mesh.visible = false;
        p.texture = loader.load('../002/img/l/' + p.w.id + '.webp', texture => {
          if (p.texture !== texture) return;
          texture.colorSpace = T.SRGBColorSpace;
          texture.anisotropy = 4;
          p.mesh.material.map = texture;
          p.mesh.material.color.set(0xffffff);
          p.mesh.material.needsUpdate = true;
          p.mesh.visible = true;
          if (!playing) draw();
        });
      }
    }
  }
  // 세로 화면에서는 가로로 긴 그림을 지날 때만 서서히 화각을 넓힌다.
  function fieldOfView() {
    if (camera.aspect >= 1) return 57;
    let width = 2.15;
    for (const p of spots) {
      const delta = Math.abs(position - p.s);
      if (delta > 3.2 || p.W < 2) continue;
      const weight = 1 - T.MathUtils.smoothstep(delta, 0, 3.2);
      width = Math.max(width, 2.15 + (p.W + .25 - 2.15) * weight);
    }
    return Math.max(62, T.MathUtils.radToDeg(2 * Math.atan(width / (6.9 * camera.aspect))));
  }
  function draw() {
    // 벽을 따라 옆으로 걸으며 그림이 배너 제목 위에 오도록 시선을 낮춘다.
    const portrait = camera.aspect < 1;
    // 첫 영상처럼 세로 작품이 배너 높이의 절반 가까이 차도록 벽 쪽으로 걷는다.
    const fov = fieldOfView();
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const radius = R - 3.6, yaw = portrait ? 1.36 : 1.10;
    const angle = (position - (portrait ? .74 : 1.74)) / R;
    const x = Math.cos(angle), z = Math.sin(angle);
    camera.position.set(radius * x, height(angle) + EYE + .17, radius * z);
    camera.lookAt(camera.position.x + Math.sin(yaw - angle), camera.position.y - (portrait ? .128 : .105), camera.position.z + Math.cos(yaw - angle));
    lit.value = position + 5.6;
    renderer.render(scene, camera);
    canvas.classList.add('ready');
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, 1920 / w));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const portrait = camera.aspect < 1;
    const scale = portrait ? .50 : .68;
    for (const year of years) {
      year.mesh.scale.set(3.2 * scale, 2.5 * scale, 1);
      year.mesh.updateMatrix();
    }
    camera.updateProjectionMatrix();
    if (current >= 0) draw();
  }
  const start = y => y.s - (camera.aspect < 1 ? .25 : .85);
  function select(i) {
    current = i;
    position = start(years[i]);
    last = 0;
    prepare();
    onYear(i);
    draw();
  }
  function tick(now) {
    const dt = Math.min(.1, (now - (last || now)) / 1000);
    last = now;
    // 표지판은 지나면서 천천히 읽고, 그림 앞에서는 원래 속도로 걷는다.
    const next = years[current + 1];
    const distance = Math.abs(position - years[current].s);
    const speed = camera.aspect < 1 ? .32 + distance * .72 : .74 + distance * .42;
    position += dt * Math.min(1.65, speed);
    if (position >= LEN - 1.4) {
      position = start(years[0]);
      current = 0;
      onYear(0);
    }
    else if (next && position >= start(next)) onYear(++current);
    prepare();
    draw();
    frame = requestAnimationFrame(tick);
  }
  function run(on) {
    if (playing === on) return;
    playing = on;
    if (on) { last = 0; frame = requestAnimationFrame(tick); }
    else cancelAnimationFrame(frame);
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  return {select, run};
}
