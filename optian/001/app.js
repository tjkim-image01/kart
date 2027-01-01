const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 휴대폰 메뉴
const menu = $('.menu'), nav = $('#nav');
const openMenu = on => { menu.setAttribute('aria-expanded', on); nav.classList.toggle('open', on); document.body.style.overflow = on ? 'hidden' : ''; };
menu.onclick = () => openMenu(menu.getAttribute('aria-expanded') !== 'true');
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { openMenu(false); menu.focus(); } });
matchMedia('(min-width: 721px)').addEventListener('change', () => openMenu(false));

// 들어올 때 한 번 떠오르기
if (!still) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.sec h2, .lead:not(.card), .artist, .card, .why li, .room-v, .maker-g, .plans li, .steps li, .prep > div, .story dl, .d3 img, .ticks li').forEach(el => {
    if (el.closest('.card') && !el.matches('.card') || el.closest('.done')) return;
    const i = [...el.parentNode.children].indexOf(el);
    el.classList.add('rv'); el.style.setProperty('--dl', `${Math.min(i % 3, 3) * .08}s`);
    el.addEventListener('transitionend', e => { if (e.target === el && e.propertyName === 'transform') el.classList.remove('rv', 'on'); });
    io.observe(el);
  });
}

// 첫 화면: 흩어져 있던 사이트가 모여 한 줄로 선다
const flow = $('.flow');
if (flow) {
  const li = $$('li', flow), n = li.length, names = JSON.parse(flow.dataset.names), label = $('.flow-bar p', flow), stop = $('.stop', flow);
  let at = 0, held = still, over = false, seen = true;
  const put = () => {
    li.forEach((el, i) => {
      let d = (i - at + n) % n; if (d > n / 2) d -= n;
      const a = Math.abs(d); el.style.setProperty('--d', d); el.style.setProperty('--a', a);
      el.hidden = a > 3; $('a', el).tabIndex = d ? -1 : 0;
    });
    label.innerHTML = `<b>${names[at][0]}</b><span>${names[at][1]}</span>`;
  };
  const go = k => { flow.classList.remove('land'); at = (at + k + n) % n; put(); };
  if (!still) {
    li.forEach((el, i) => { const t = i * 2.4; el.style.setProperty('--fx', `${Math.cos(t) * 70}vw`); el.style.setProperty('--fy', `${Math.sin(t) * 60 + 20}vh`); el.style.setProperty('--fr', `${(i % 5 - 2) * 18}deg`); });
    flow.classList.add('far'); put(); flow.offsetWidth;
    requestAnimationFrame(() => { flow.classList.add('land'); flow.classList.remove('far'); });
  } else { put(); }
  const hold = on => { held = on; stop.setAttribute('aria-pressed', on); stop.textContent = on ? '재생' : '멈춤'; label.setAttribute('aria-live', on ? 'polite' : 'off'); };
  hold(held);
  $('.prev', flow).onclick = () => go(-1); $('.next', flow).onclick = () => go(1); stop.onclick = () => hold(!held);
  li.forEach((el, i) => $('a', el).addEventListener('click', e => { if (i !== at) { e.preventDefault(); go(((i - at + n + n / 2) % n) - n / 2); } }));
  flow.addEventListener('pointerenter', e => over = e.pointerType === 'mouse'); flow.addEventListener('pointerleave', () => over = false);
  flow.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) over = true; }); flow.addEventListener('focusout', () => over = false);
  let x0 = null; flow.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
  flow.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); });
  new IntersectionObserver(([e]) => seen = e.isIntersecting).observe(flow);
  setInterval(() => { if (!held && !over && seen && !document.hidden) go(1); }, 3800);
}

// 그림을 새 그림으로 덮는다
const swap = (box, src, alt) => {
  const im = new Image(); im.alt = alt; im.src = src; box.dataset.want = src;
  im.decode().catch(() => {}).then(() => { if (box.dataset.want !== src) return; im.className = 'fresh'; box.append(im); setTimeout(() => $$('img', box).filter(x => x !== im && box.contains(im)).forEach(x => x.remove()), still ? 0 : 850); });
};
const tabs = $$('[role=tab]');
tabs.forEach((t, i) => {
  t.onclick = () => {
    if (t.getAttribute('aria-selected') === 'true') return;
    tabs.forEach(o => { o.setAttribute('aria-selected', o === t); o.tabIndex = o === t ? 0 : -1; });
    const box = $('#room'); box.setAttribute('aria-labelledby', t.id); swap(box, t.dataset.src, `티메카 ${t.textContent} 화면`);
  };
  t.onkeydown = e => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); const o = tabs[(i + k + tabs.length) % tabs.length]; o.focus(); o.click(); } };
});
$$('.thumbs button').forEach(b => b.onclick = () => {
  if (b.getAttribute('aria-pressed') === 'true') return;
  $$('.thumbs button').forEach(o => o.setAttribute('aria-pressed', o === b));
  swap($('.stage'), b.dataset.src, b.dataset.t); $('.view figcaption').textContent = b.dataset.t;
});

// 사례 카드 위에 올리면 안쪽 화면이 넘어간다
if (!still && matchMedia('(hover: hover)').matches) $$('.card').forEach(c => {
  const box = $('.shot', c), first = $('img', box), base = first.getAttribute('src').replace(/-0(-s)?\.webp$/, ''), s = c.classList.contains('lead') ? '' : '-s';
  let t, k = 0;
  c.addEventListener('pointerenter', () => {
    const step = () => { k = (k + 1) % +c.dataset.n; const im = new Image(); im.alt = ''; im.src = `${base}-${k}${s}.webp`; im.decode().then(() => { if (!t) return; box.append(im); if (box.children.length > 3) box.children[1].remove(); }).catch(() => {}); };
    t = setInterval(step, 1300); step();
  });
  c.addEventListener('pointerleave', () => { clearInterval(t); t = 0; k = 0; $$('img', box).slice(1).forEach(x => x.remove()); });
});

// 사례 고르기
const filters = $$('.filter button');
const pick = f => {
  filters.forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  $$('.grid.all .card').forEach(c => { c.hidden = f !== 'all' && c.dataset.group !== f; c.dataset.lead ??= +c.classList.contains('lead'); c.classList.toggle('lead', f === 'all' && c.dataset.lead === '1'); });
};
filters.forEach(b => b.onclick = () => { pick(b.dataset.f); history.replaceState(null, '', b.dataset.f === 'all' ? location.pathname : '#' + b.dataset.f); });
if (filters.some(b => b.dataset.f === location.hash.slice(1))) pick(location.hash.slice(1));

// 첫 화면 견본
const mk = $('#mk');
if (mk) {
  const v = $('#mk-v'), KIND = { artist: ['작품', '작가노트', '전시', '작품 보기'], shop: ['상품', '이야기', '오시는 길', '상품 보기'], church: ['말씀', '예배 안내', '소식', '처음 오셨나요'], company: ['하는 일', '사례', '문의', '하는 일 보기'], class: ['수업', '자료실', '선생님', '첫 수업 보기'] };
  let mood;
  const draw = () => {
    const d = new FormData(mk), name = d.get('name').trim() || '이름', k = KIND[d.get('kind')];
    $('.mk-top b', v).textContent = name; $('.mk-h', v).textContent = name; $('.mk-p', v).textContent = d.get('line').trim();
    $('.mk-top span', v).replaceChildren(...k.slice(0, 3).map(t => Object.assign(document.createElement('span'), { textContent: t })));
    $('.mk-b', v).textContent = k[3]; $('.mk-mark i', v).textContent = [...name][0];
    $('.mk-h', v).style.fontSize = [...name].length > 7 ? '5.4cqw' : '';
    if (mood !== d.get('mood')) { mood = d.get('mood'); v.dataset.mood = mood; v.classList.remove('go'); v.offsetWidth; v.classList.add('go'); }
    const q = new URLSearchParams({ name: d.get('name').trim(), line: d.get('line').trim(), mood: $('[name=mood]:checked + span', mk).textContent });
    const a = $('#mk-go'); a.href = a.getAttribute('href').split('?')[0] + '?' + q;
  };
  mk.addEventListener('input', draw); mk.addEventListener('submit', e => e.preventDefault()); draw();
}

// 제작문의
const ask = $('#ask');
if (ask) {
  const q = new URLSearchParams(location.search), F = ask.elements;
  if (q.get('name')) F.name.value = q.get('name');
  if (q.get('mood')) F.msg.value = `${q.get('line') || ''}\n바라는 느낌: ${q.get('mood')}\n`.trimStart();
  const must = [F.name, F.contact, F.msg], err = { name: 'e-n', contact: 'e-c', msg: 'e-m' };
  const check = el => { const bad = !el.value.trim() || (el === F.contact && !/@.+\.|\d{3,}/.test(el.value)); el.setAttribute('aria-invalid', bad); el.setAttribute('aria-describedby', err[el.name]); $('#' + err[el.name]).hidden = !bad; return bad; };
  must.forEach(el => el.addEventListener('input', () => el.getAttribute('aria-invalid') === 'true' && check(el)));
  ask.onsubmit = e => {
    e.preventDefault();
    const bad = must.filter(check); if (bad.length) return bad[0].focus();
    const d = new FormData(ask), text = [['이름', d.get('name')], ['연락처', d.get('contact')], ['종류', d.get('kind')], ['가진 것', d.getAll('have').join(', ')], ['마음에 든 사례', d.get('work')], ['열고 싶은 때', d.get('when')], ['내용', '\n' + d.get('msg').trim()]].filter(r => r[1].trim()).map(r => `${r[0]}: ${r[1]}`).join('\n');
    $('#out').textContent = text; const box = $('#done'); box.hidden = false; box.focus();
    if (ask.dataset.mail) location.href = `mailto:${ask.dataset.mail}?subject=${encodeURIComponent('제작문의: ' + d.get('name'))}&body=${encodeURIComponent(text)}`;
  };
  $('#copy').onclick = async () => {
    const s = $('#copy span');
    try { await navigator.clipboard.writeText($('#out').textContent); s.textContent = '복사했습니다'; }
    catch { getSelection().selectAllChildren($('#out')); s.textContent = '글을 골라 두었습니다. 복사해 주세요'; }
  };
}
