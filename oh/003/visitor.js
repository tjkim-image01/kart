/* 오년의 색과 작품 벽에서 쓰는 관람객. 이동과 해설은 같은 관람 상태를 따른다. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const gallery = $('#works'), hall = $('.hall'), run = $('.hall__run'), walk = $('#walk');
  const path = $('#path'), visitors = new Map();
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  let active = null, frame = 0, previous = 0, drag = null;

  // The gallery scale is in centimetres. Keep the supporting foot planted and
  // solve the knee from the hip and ankle instead of sliding a rigid silhouette.
  function draw(v, stride, look) {
    const canvas = v.canvas, h = canvas.clientHeight, w = canvas.clientWidth;
    if (!h || !w) return;
    const d = Math.min(devicePixelRatio || 1, 2), ratio = h * d / 186;
    if (canvas.width !== Math.round(w*d) || canvas.height !== Math.round(h*d)) {
      canvas.width = Math.round(w*d);
      canvas.height = Math.round(h*d);
    }
    const c = canvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.translate(canvas.width/2, canvas.height - 7*ratio);
    c.scale(v.face*ratio, -ratio);
    const ink = '#17161A', far = '#615E65', pink = '#D4246F';
    function line(x, y, X, Y, width, color) {
      c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y);
      c.lineWidth = width; c.strokeStyle = color; c.stroke();
    }
    c.fillStyle = '#17161A32';
    c.beginPath(); c.ellipse(3, 0, 36 + stride*10, 4, 0, 0, 2*Math.PI); c.fill();
    const phase = v.phase, hip = 85 - 3.5*stride*Math.pow(Math.cos(phase), 2) - look;
    const shoulder = hip + 52, lean = 2 + stride*2 - look*4;
    function leg(p, side, color) {
      const t = (p / (2*Math.PI)) % 1;
      const swing = t > .5 ? Math.sin((t-.5)*2*Math.PI) : 0;
      const x = mix(side*(6+look*7), (t<.5 ? 1-4*t : -Math.cos((t-.5)*2*Math.PI))*25, stride);
      const y = 3 + swing*12*stride;
      const length = Math.hypot(x, hip-y);
      const bend = Math.sqrt(Math.max(0, 42*42-length*length/4));
      const kneeX = x/2 + bend*(hip-y)/length;
      const kneeY = (hip+y)/2 + bend*x/length;
      line(0, hip, kneeX, kneeY, 10, color);
      line(kneeX, kneeY+1, x, y, 7, color);
      line(x-3, y, x+12, y-swing*3*stride, 5, color);
    }
    function arm(side, color) {
      const angle = side*Math.cos(phase)*.46*stride;
      const elbowX = mix(lean + Math.sin(angle)*29, side===1 ? 22 : 10, look);
      const elbowY = shoulder - mix(3+Math.cos(angle)*29, side===1 ? 20 : 29, look);
      const handX = mix(elbowX+Math.sin(angle+.22)*26, side===1 ? 8 : 23, look);
      const handY = mix(elbowY-Math.cos(angle+.22)*26, shoulder+(side===1 ? 7 : -19), look);
      line(lean, shoulder-3, elbowX, elbowY, 7, color);
      line(elbowX, elbowY, handX, handY, 5.5, color);
      line(handX, handY-2, handX, handY+3, 6, color);
    }
    leg(phase+Math.PI, -1, far);
    arm(-1, far);
    leg(phase, 1, ink);
    line(0, hip-5, lean, shoulder+2, 21, ink);
    line(-8, hip+5, lean-8, shoulder-2, 3, pink);
    line(lean, shoulder, lean+1, shoulder+12, 7, ink);
    c.save();
    c.translate(lean+1, shoulder+9);
    c.rotate(.24*look - .055*stride);
    line(1, -2, 1, 21, 18, ink);
    line(-8, -1, -8, 19, 5, ink);
    line(11, 6, 11, 10, 3, ink);
    c.restore();
    arm(1, pink);
  }

  function create(area, canvas, control) {
    const v = { area, canvas, control, wall: area===hall, visible:false, auto:!calm.matches,
      x:0, scroll:0, phase:0, face:1, dir:1, stride:0, look:0, hold:0, width:0 };
    visitors.set(area, v);
    control.addEventListener('click', () => {
      setWalking(v, active?.v===v || !v.auto);
    });
    observer.observe(area);
    return v;
  }
  // 작품을 넘겨도 관람객의 걷기 설정은 유지한다. 전시 벽은 따로 움직인다.
  function setWalking(v, on, direction) {
    if (active?.v===v) stop();
    for (const other of visitors.values()) {
      if (other.wall !== v.wall) continue;
      other.auto = on;
      other.hold = 0;
      if (direction) other.dir = direction;
      labelWalk(other);
    }
    wake();
  }
  function labelWalk(v) {
    const listening = active?.v===v;
    const label = listening ? '다시 걷기' : v.auto ? '걷기 멈춤' : '걷기';
    v.control.setAttribute('aria-label', label);
    v.control.title = label;
    v.control.textContent = v.wall ? label : '걷기';
    v.control.classList.toggle('is-walking', !listening && v.auto);
  }

  function label(session, state) {
    const { button, guide } = session;
    session.state = state;
    const action = { walking:'이동 취소', loading:'준비 취소', playing:'일시정지', paused:'이어 듣기', retry:'다시 듣기' }[state];
    button.dataset.state = state;
    button.setAttribute('aria-label', guide.title + ', ' + action);
    button.textContent = action;
    if (state==='playing' || state==='paused') remaining(session);
  }
  function remaining(s) {
    if (active!==s || !['playing','paused'].includes(s.state)) return;
    const seconds = Math.ceil(Math.max(0, s.guide.seconds - s.audio.currentTime));
    s.button.textContent = (s.state==='playing' ? '일시정지 ' : '이어 듣기 ') +
      Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2, '0');
  }
  function stop() {
    if (!active) return;
    const {v, audio, button, text, aria, item} = active;
    active = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    item.classList.remove('is-listening');
    delete button.dataset.state;
    button.textContent = text;
    button.setAttribute('aria-label', aria);
    labelWalk(v);
    v.hold = .35;
    wake();
  }
  function play(s) {
    label(s, 'loading');
    s.audio.play().then(() => {
      if (active===s) label(s, 'playing');
    }).catch(() => {
      if (active===s) label(s, 'retry');
    });
  }
  function listen(button, guide) {
    const area = button.closest('.room, .is-wall .hall');
    const v = visitors.get(area);
    if (!v) return false; // Gallery grid and other sections retain the full viewer.
    if (active?.button===button) {
      if (active.state==='playing') { active.audio.pause(); label(active, 'paused'); }
      else if (active.state==='paused' || active.state==='retry') play(active);
      else stop();
      return true;
    }
    stop();
    const audio = new Audio();
    const s = active = {v, button, guide, audio, item:button.closest('li, .room'),
      text:button.textContent, aria:button.getAttribute('aria-label'), elapsed:0};
    s.item.classList.add('is-listening');
    label(s, 'walking');
    labelWalk(v);
    audio.onended = () => { if (active===s) stop(); };
    audio.ontimeupdate = () => remaining(s);
    audio.preload = 'auto';
    audio.src = guide.src;
    audio.load();
    wake();
    return true;
  }
  window.OHVisit = {listen, stop};

  // Positions on the long wall are measured in wall space, not viewport space.
  function destination(s, width, height, maxScroll) {
    const v = s.v;
    if (!v.wall) {
      const face = v.x < width/2 ? 1 : -1;
      const rect = v.canvas.parentElement.getBoundingClientRect();
      const room = face===1 ? rect.left : innerWidth-rect.right;
      const space = clamp(room-height*.15, 0, height*.18);
      return { x:face===1 ? -space : width+space, scroll:0, face };
    }
    const rect = s.item.querySelector('img').getBoundingClientRect();
    const centre = rect.left - run.getBoundingClientRect().left + run.scrollLeft + rect.width/2;
    const face = v.x <= centre ? 1 : -1;
    const gap = Math.min(height*.155, width*.16);
    const x = centre - face*(rect.width/2 + gap);
    const scroll = clamp(centre - width/2 - face*gap*.6, 0, maxScroll);
    const margin = Math.min(width*.11, height*.14);
    return {x:clamp(x,scroll+margin,scroll+width-margin), scroll, face};
  }
  function approach(s, width, height, maxScroll, dt) {
    const v = s.v;
    if (!s.route || v.width!==width || v.height!==height || v.max!==maxScroll) {
      const end = destination(s,width,height,maxScroll);
      const distance = Math.max(Math.abs(end.x-v.x), Math.abs(end.scroll-v.scroll));
      s.route = {end, x:v.x, scroll:v.scroll, duration:clamp(distance/(height*.86), .45, 3)};
      s.elapsed = 0;
    }
    const {x,scroll,end,duration} = s.route;
    s.elapsed += dt;
    const settled = (calm.matches && !v.auto) || s.state!=='walking';
    const t = settled ? 1 : clamp(s.elapsed/duration,0,1);
    const eased = smooth(t);
    v.x = mix(x,end.x,eased);
    v.scroll = mix(scroll,end.scroll,eased);
    v.face = t<.92 && Math.abs(x-end.x)>3 ? Math.sign(end.x-x) : end.face;
    v.look = settled ? 1 : smooth(clamp((s.elapsed-duration)/.5,0,1));
    if (v.look===1 && s.state==='walking') play(s);
  }
  function update(v,dt) {
    const width = v.wall ? run.clientWidth : v.canvas.parentElement.clientWidth;
    const height = v.canvas.clientHeight;
    if (!height || !width) return;
    const max = v.wall ? run.scrollWidth-width : 0;
    const margin = v.wall ? Math.min(height*.15,width*.14) : 0;
    if (!v.width) v.x = margin + width*.12;
    if (v.wall && Math.abs(v.scroll-run.scrollLeft)>2 && active?.v!==v) {
      v.x += run.scrollLeft-v.scroll;
      v.scroll = run.scrollLeft;
    }
    const before = v.x;
    if (active?.v===v) approach(active,width,height,max,dt);
    else {
      v.look = calm.matches && !v.auto ? 0 : Math.max(0,v.look-dt*2.5);
      v.hold = Math.max(0,v.hold-dt);
      if (v.auto && !v.hold && !v.look && !drag && !$('.view').open) {
        v.face = v.dir;
        v.x += v.dir*height*(v.wall ? .32 : .48)*dt;
      }
      const end = max+width-margin;
      if (v.x>=end && v.dir>0 || v.x<=margin && v.dir<0) { v.dir *= -1; v.hold = .65; }
      if (v.wall) {
        v.x = clamp(v.x,margin,end);
        // Follow only while walking. Dragging, pausing or releasing a pose must not snap the wall.
        if (v.x!==before && !v.hold && !v.look) {
          const follow = clamp(v.scroll,v.x-width*.62,v.x-width*.38);
          v.scroll = mix(v.scroll,follow,Math.min(1,dt*6));
        }
      } else if (v.width!==width) v.x=clamp(v.x,0,width);
    }
    if (v.wall) {
      v.scroll = clamp(v.scroll,0,max);
      if (active?.v===v || (!drag && !v.hold && v.auto && !calm.matches)) run.scrollLeft = v.scroll;
    }
    const distance = Math.abs(v.x-before);
    const moving = distance>.001 && (v.auto || !calm.matches);
    v.phase += distance/height*186*Math.PI/50;
    v.stride = mix(v.stride, moving?1:0, Math.min(1,dt*10));
    if (v.stride<.01) v.stride=0;
    v.canvas.style.transform = 'translateX('+(v.x-v.scroll)+'px) translateX(-50%)';
    draw(v,v.stride*(1-v.look),v.look);
    v.width=width; v.height=height; v.max=max;
  }
  function wake() { if (!frame) frame = requestAnimationFrame(tick); }
  function tick(now) {
    const dt = previous ? Math.min(.07,(now-previous)/1000) : 0;
    previous=now;
    frame=0;
    for (const v of visitors.values()) {
      const shown = v.visible && (v.wall ? gallery.classList.contains('is-wall') :
        !path.classList.contains('is-live') || v.area.classList.contains('is-on'));
      if (!shown) {
        if (active?.v===v) stop();
        continue;
      }
      update(v,dt);
      const moving = active?.v===v ? v.look<1 : v.auto || v.stride || v.look;
      if (moving && (!calm.matches || v.auto || v.stride)) wake();
    }
    if (!frame) previous=0;
  }
  const observer = new IntersectionObserver(entries => {
    for (const e of entries) visitors.get(e.target).visible = e.isIntersecting;
    wake();
  });
  const wall = create(hall,$('.hall__man'),walk);
  for (const room of document.querySelectorAll('.room')) {
    const figure = room.querySelector('figure'), b = room.querySelector('.listen');
    const c = document.createElement('canvas'), controls = document.createElement('div');
    const pause = document.createElement('button');
    c.className='room__man';
    c.setAttribute('aria-hidden','true');
    controls.className='room__controls';
    pause.type='button'; pause.className='room__pause';
    const group = document.createElement('div');
    group.className='room__walk';
    group.setAttribute('role','group');
    group.setAttribute('aria-label','관람객 걷기');
    figure.append(c,controls);
    controls.append(b,group);
    const v = create(room,c,pause);
    function directionButton(direction, label) {
      const button = document.createElement('button');
      button.type='button';
      button.className='room__direction';
      button.title=label;
      button.setAttribute('aria-label',label);
      button.addEventListener('click',()=>setWalking(v,true,direction));
      return button;
    }
    group.append(directionButton(-1,'왼쪽으로 걷기'),pause,directionButton(1,'오른쪽으로 걷기'));
    labelWalk(v);
  }
  labelWalk(wall);
  calm.addEventListener('change', () => {
    for (const v of visitors.values()) {
      v.auto = !calm.matches;
      labelWalk(v);
    }
    wake();
  });
  new MutationObserver(wake).observe(path,{subtree:true,attributes:true,attributeFilter:['class']});
  new MutationObserver(wake).observe(gallery,{attributes:true,attributeFilter:['class']});
  addEventListener('resize',wake);
  addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop(); });
  document.addEventListener('keydown',e=>{ if (e.key==='Escape') stop(); });

  // User navigation takes priority over the automatic camera.
  function manual() {
    if (active?.v===wall) stop();
    wall.hold=3;
    wake();
  }
  run.addEventListener('dragstart',e=>e.preventDefault());
  run.addEventListener('pointerdown',e=>{
    wall.hold=2;
    if (e.pointerType==='mouse' && !e.button && gallery.classList.contains('is-wall'))
      drag={x:e.clientX,scroll:run.scrollLeft};
  });
  addEventListener('pointermove',e=>{
    if (!drag) return;
    const delta=drag.x-e.clientX;
    if (Math.abs(delta)>6 || run.classList.contains('is-drag')) {
      manual();
      run.classList.add('is-drag');
      run.scrollLeft=drag.scroll+delta;
    }
  });
  function release() {
    drag=null;
    setTimeout(()=>run.classList.remove('is-drag'),0);
  }
  addEventListener('pointerup',release);
  addEventListener('pointercancel',release);
  run.addEventListener('click',e=>{
    if (run.classList.contains('is-drag')) { e.preventDefault(); e.stopPropagation(); }
  },true);
  run.addEventListener('wheel',e=>{if (e.deltaX || e.shiftKey) manual();},{passive:true});
  run.addEventListener('touchmove',manual,{passive:true});
  run.addEventListener('focusin',()=>{wall.hold=4;});
  run.addEventListener('pointermove',e=>{
    if (!drag && e.pointerType==='mouse' && e.target.closest('button')) wall.hold=1;
  });
  run.addEventListener('keydown',e=>{ if (['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) manual(); });
})();
