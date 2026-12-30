// 작품을 2D 팝업으로 띄우지 않고, 3D 공간에 걸린 그림 앞으로 카메라가 직접 다가가 확대한다.
import * as T from '../lib/three.module.js'

const $ = s => document.querySelector(s)
const { lerp, damp, clamp } = T.MathUtils
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) }

export function createCloseup({ camera, art, title, locations, rooms, reduced, sharpen }) {
  const hud = $('#closeup')
  const note = $('#closeNote')
  const info = $('#closeInfo')
  const root = 'https://kimjunyoung.kro.kr/works/'
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scale = new T.Vector3()
  const to = new T.Vector3()
  const live = new T.Vector3()
  const liveQ = new T.Quaternion()
  const fwdA = new T.Vector3()
  const fwdB = new T.Vector3()

  let s = null
  let unsharpen = null

  function releaseHiRes() {
    if (unsharpen) { unsharpen(); unsharpen = null }
  }

  // 조작판과 작품 설명 패널을 제외한, 그림이 놓일 화면 영역
  function viewportBox() {
    const slim = innerWidth < 800
    const open = !note.hidden
    const top = slim ? 74 : 78
    const bottom = slim ? (open ? innerHeight * 0.44 + 68 : 108) : 92
    const right = open && !slim ? Math.min(410, innerWidth * 0.36) + 74 : slim ? 14 : 84
    const left = slim ? 14 : 84
    const w = Math.max(80, innerWidth - left - right)
    const h = Math.max(80, innerHeight - top - bottom)
    return { w, h, x: left + w / 2 - innerWidth / 2, y: top + h / 2 - innerHeight / 2 }
  }

  function worldSize() {
    s.mesh.updateWorldMatrix(true, false)
    s.mesh.matrixWorld.decompose(pos, quat, scale)
    return { w: Math.max(0.01, scale.x), h: Math.max(0.01, scale.y) }
  }

  const unit = (z, b = worldSize(), r = viewportBox()) => Math.max(b.w / r.w, b.h / r.h) / z

  function clampPan(v, z) {
    const b = worldSize(), r = viewportBox(), u = unit(z, b, r)
    const maxX = Math.max(0, (b.w - r.w * u) / 2)
    const maxY = Math.max(0, (b.h - r.h * u) / 2)
    v.x = clamp(v.x, -maxX, maxX)
    v.y = clamp(v.y, -maxY, maxY)
  }

  function fill() {
    const id = s.id
    const w = art(id) || {}
    const heading = title(id)
    const roomIdx = s.room
    const seq = `${String(s.index + 1).padStart(2, '0')} / ${rooms[roomIdx].length}`
    $('#closeSeq').textContent = `${locations[roomIdx]}  ·  ${seq}`
    $('#closeTitle').textContent = heading

    $('#closeNoteHead').textContent = `${locations[roomIdx]}  /  ${s.index + 1} · ${rooms[roomIdx].length}`
    $('#closeName').textContent = heading
    const meta = [w.year, w.material].filter(Boolean).join(' · ')
    $('#closeMeta').textContent = meta
    $('#closeMeta').hidden = !meta

    const body = $('#closeText')
    body.replaceChildren()
    if (w.note) {
      const strong = document.createElement('strong')
      strong.textContent = '작품 설명 · 글 김준영'
      body.append(strong)
      for (const para of w.note.split(/\n{2,}/)) {
        const p = document.createElement('p')
        p.textContent = para.trim()
        body.append(p)
      }
    }
    if (id === 54) {
      const p = document.createElement('p')
      p.textContent = '졸업작품전 회고와 함께 보는 참고 그림입니다.'
      body.append(p)
    }
    const links = document.createElement('div')
    links.className = 'closeLinks'
    const orig = document.createElement('a')
    orig.href = `${root}${id}/`
    orig.target = '_blank'
    orig.rel = 'noopener'
    orig.textContent = '작가 홈페이지 원문 ↗'
    links.append(orig)
    if (typeof library !== 'undefined') {
      const rel = library.filter(row => row[4].includes(id))
      if (rel.length) {
        const col = document.createElement('a')
        col.href = rel[0][3]
        col.target = '_blank'
        col.rel = 'noopener'
        col.textContent = `${rel[0][0]} · ${rel[0][2]} ↗`
        links.append(col)
      }
    }
    body.append(links)
    note.scrollTop = 0

    releaseHiRes()
    if (sharpen) unsharpen = sharpen(id)
  }

  function computeGap(mesh) {
    mesh.updateWorldMatrix(true, false)
    mesh.matrixWorld.decompose(pos, quat, scale)
    return clamp(Math.max(scale.x, scale.y) * 1.12, 2.8, 6.2)
  }

  function open(ctx) {
    if (!ctx?.mesh) return
    if (s && !s.out) {
      // 이미 확대 중이라면 부드럽게 새 작품으로 전환
      s.from = { p: camera.position.clone(), q: camera.quaternion.clone(), f: camera.fov }
      s.mesh = ctx.mesh
      s.id = ctx.id
      s.room = ctx.room
      s.index = ctx.index
      s.gap = ctx.gap ?? computeGap(ctx.mesh)
      s.stepFn = ctx.step
      s.done = ctx.done
      s.phase = 0
      s.time = reduced ? 0.01 : 0.85
      s.zoom = s.power = 1
      s.want = { x: 0, y: 0 }
      s.pan = { x: 0, y: 0 }
      $('#closeBack').textContent = ctx.back
      fill()
      return
    }
    s = {
      mesh: ctx.mesh,
      id: ctx.id,
      room: ctx.room,
      index: ctx.index,
      gap: ctx.gap ?? computeGap(ctx.mesh),
      stepFn: ctx.step,
      done: ctx.done,
      phase: 0,
      from: null,
      out: false,
      zoom: 1,
      power: 1,
      want: { x: 0, y: 0 },
      pan: { x: 0, y: 0 },
      sx: undefined,
      sy: undefined,
      time: reduced ? 0.01 : 0.92
    }
    note.hidden = true
    info.setAttribute('aria-expanded', 'false')
    $('#closeBack').textContent = ctx.back
    $('#closeFit').textContent = '1.0×'
    fill()
    hud.hidden = false
    document.body.classList.add('zooming')
  }

  function leave() {
    if (!s || s.out) return
    s.out = true
    s.from = { p: camera.position.clone(), q: camera.quaternion.clone(), f: camera.fov }
    s.phase = 0
    s.time = reduced ? 0.01 : 0.78
    hud.hidden = true
    note.hidden = true
    info.setAttribute('aria-expanded', 'false')
    document.body.classList.remove('zooming')
    releaseHiRes()
  }

  function cancel() {
    if (!s) return
    releaseHiRes()
    hud.hidden = true
    note.hidden = true
    info.setAttribute('aria-expanded', 'false')
    document.body.classList.remove('zooming')
    const done = s.done
    s = null
    camera.fov = 54
    camera.updateProjectionMatrix()
    done?.()
  }

  function step(d) {
    if (!s || s.out || s.phase < 0.45) return
    const nextCtx = s.stepFn?.(d)
    if (!nextCtx?.mesh) return
    s.from = { p: camera.position.clone(), q: camera.quaternion.clone(), f: camera.fov }
    s.mesh = nextCtx.mesh
    s.id = nextCtx.id
    s.index = nextCtx.index
    s.gap = nextCtx.gap ?? computeGap(nextCtx.mesh)
    s.phase = 0
    s.time = reduced ? 0.01 : 0.88
    s.zoom = s.power = 1
    s.want = { x: 0, y: 0 }
    s.pan = { x: 0, y: 0 }
    fill()
  }

  function zoom(factor, x, y, center = false) {
    if (!s || s.out) return
    const r = viewportBox()
    const b = worldSize()
    const ox = (x ?? innerWidth / 2 + r.x) - innerWidth / 2 - r.x
    const oy = (y ?? innerHeight / 2 + r.y) - innerHeight / 2 - r.y
    const u0 = unit(s.zoom, b, r)
    s.zoom = clamp(s.zoom * factor, 1, 6.5)
    const u1 = center ? 0 : unit(s.zoom, b, r)
    s.want.x += ox * (u0 - u1)
    s.want.y -= oy * (u0 - u1)
    clampPan(s.want, s.zoom)
  }

  function drag(dx, dy) {
    if (!s || s.out) return
    const u = unit(s.zoom)
    s.want.x -= dx * u
    s.want.y += dy * u
    clampPan(s.want, s.zoom)
  }

  function tap(x, y) {
    if (!s || s.out || s.phase < 0.85) return
    const b = worldSize()
    const r = viewportBox()
    const u = unit(s.power, b, r)
    const hitX = Math.abs(s.pan.x + (x - innerWidth / 2 - r.x) * u) <= b.w / 2
    const hitY = Math.abs(s.pan.y - (y - innerHeight / 2 - r.y) * u) <= b.h / 2
    if (!hitX || !hitY) { leave(); return }
    s.zoom > 5.8 ? zoom(1 / 7) : zoom(2.15, x, y, true)
  }

  function tick(dt) {
    if (!s) return
    s.phase = clamp(s.phase + dt / s.time, 0, 1)
    const p = smooth(s.phase)
    live.copy(camera.position)
    liveQ.copy(camera.quaternion)
    const lf = camera.fov

    if (s.out) {
      camera.position.lerpVectors(s.from.p, live, p)
      camera.quaternion.slerpQuaternions(s.from.q, liveQ, p)
      camera.fov = lerp(s.from.f, lf, p)
      camera.updateProjectionMatrix()
      if (s.phase === 1) {
        const done = s.done
        s = null
        done?.()
      }
      return
    }

    clampPan(s.want, s.zoom)
    s.power = damp(s.power, s.zoom, 10, dt)
    s.pan.x = damp(s.pan.x, s.want.x, 14, dt)
    s.pan.y = damp(s.pan.y, s.want.y, 14, dt)
    const r = viewportBox()
    const b = worldSize()
    const u = unit(s.power, b, r)
    s.sx = damp(s.sx ?? r.x, r.x, 9, dt)
    s.sy = damp(s.sy ?? r.y, r.y, 9, dt)

    to.set((s.pan.x - s.sx * u) / scale.x, (s.pan.y + s.sy * u) / scale.y, s.gap / scale.z)
      .applyMatrix4(s.mesh.matrixWorld)

    const a = s.from ?? { p: live, q: liveQ, f: lf }
    const far = a.p.distanceTo(to)
    camera.position.lerpVectors(a.p, to, p)
    // 옆 작품으로 옮길 때는 벽과 액자를 스치지 않게 부드럽게 물러섰다가 다가간다
    if (s.from) {
      fwdA.set(0, 0, 1).applyQuaternion(a.q)
      fwdB.set(0, 0, 1).applyQuaternion(quat)
      fwdA.add(fwdB)
      if (fwdA.lengthSq() > 0.001) {
        fwdA.normalize()
        camera.position.addScaledVector(fwdA, Math.sin(p * Math.PI) * Math.min(far * 0.24, s.gap * 0.78))
      }
    }
    camera.quaternion.slerpQuaternions(a.q, quat, p)
    const targetFov = clamp(2 * Math.atan((u * innerHeight) / 2 / s.gap) * 180 / Math.PI, 4, 82)
    camera.fov = lerp(a.f, targetFov, p)
    camera.updateProjectionMatrix()

    const label = s.power.toFixed(1) + '×'
    if ($('#closeFit').textContent !== label) $('#closeFit').textContent = label
  }

  function key(e) {
    if (!s || s.out) return false
    const c = e.code
    const panStep = innerWidth * 0.14
    if (c === 'Escape') { leave(); return true }
    if (e.shiftKey && c.startsWith('Arrow')) {
      const delta = { ArrowLeft: [panStep, 0], ArrowRight: [-panStep, 0], ArrowUp: [0, panStep], ArrowDown: [0, -panStep] }[c]
      if (delta) drag(...delta)
      return true
    }
    if (c === 'ArrowLeft' || c === 'KeyA') { step(-1); return true }
    if (c === 'ArrowRight' || c === 'KeyD') { step(1); return true }
    if (['ArrowUp', 'KeyW', 'Equal', 'NumpadAdd'].includes(c)) { zoom(1.5); return true }
    if (['ArrowDown', 'KeyS', 'Minus', 'NumpadSubtract'].includes(c)) { zoom(1 / 1.5); return true }
    if (c === 'Digit0') { zoom(1 / 7); return true }
    if (c === 'KeyI' || c === 'Enter' || c === 'Space') { info.click(); return true }
    return false
  }

  $('#closeBack').onclick = leave
  $('#closePrev').onclick = () => step(-1)
  $('#closeNext').onclick = () => step(1)
  $('#closeIn').onclick = () => zoom(1.55)
  $('#closeOut').onclick = () => zoom(1 / 1.55)
  $('#closeFit').onclick = () => zoom(1 / 7)
  info.onclick = () => {
    note.hidden = !note.hidden
    info.setAttribute('aria-expanded', String(!note.hidden))
  }
  $('#closeNoteDismiss').onclick = () => {
    note.hidden = true
    info.setAttribute('aria-expanded', 'false')
  }

  return {
    open,
    leave,
    cancel,
    step,
    zoom,
    drag,
    tap,
    tick,
    key,
    get on() { return !!s },
    get active() { return !!s && !s.out },
    get index() { return s ? s.index : -1 },
    get zoomed() { return !!s && !s.out && s.power > 1.03 },
    get deep() { return !!s && (s.out ? 1 - s.phase : s.from ? 1 : s.phase) > 0.14 }
  }
}
