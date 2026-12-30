// 목록은 bin/serve.py 가 폴더를 훑어 만든다. 이름과 순서는 sites.json 에서 고친다.
(async () => {
  const list = document.getElementById('list'), sum = document.getElementById('sum');
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
  const a = (href, text) => el('a', { href, textContent: text, target: '_blank', rel: 'noopener' });
  const li = (...kids) => el('li', {}, ...kids);

  let all;
  // 이 컴퓨터에서는 서버가 만든 목록(list), 깃 페이지에서는 bin/publish.py 가 만들어 둔 list.json 을 읽는다
  try { let r = await fetch('list'); if (!r.ok) r = await fetch('list.json'); if (!r.ok) throw 0; all = await r.json(); }
  catch { sum.textContent = '목록을 불러오지 못했습니다. launcher 폴더의 "런처 열기.command"를 두 번 눌러 다시 열어 주세요.'; return; }

  // 제목이나 설명에 3D가 있으면 3D 전시장, 아니면 홈페이지. 종류마다 번호가 가장 큰 것이 최신이다
  const KINDS = ['홈페이지', '3D 전시장'];
  all.forEach((o) => { o.sites.forEach((s) => { s.kind = KINDS[+/3D/i.test(s.title + s.text)]; }); KINDS.forEach((k) => { const same = o.sites.filter((s) => s.kind === k); if (same.length) same.at(-1).latest = true; }); });

  const site = (s) => {
    const shot = s.img ? el('img', { src: s.img, alt: '', width: 1200, height: 750 }) : el('span', { textContent: '미리보기 그림이 아직 없습니다' });
    const go = el('a', { className: 'go', href: s.url, target: '_blank', rel: 'noopener' }, el('div', { className: 'shot' }, shot), el('p', { className: 'kind', textContent: s.kind }), el('h3', { textContent: s.title }));
    const card = el('article', { className: 'site' }, go, s.text && el('p', { textContent: s.text }),
      el('nav', { ariaLabel: `${s.title} 관련 링크` }, el('span', { className: 'path', textContent: s.path }), s.admin && a(s.admin, '관리 화면'), ...s.docs.map((d) => a(d.url, `${d.name} 문서`))));
    card.dataset.kind = s.kind; return card;
  };

  const group = (sites, label) => sites.length && el('div', { className: label ? 'group old' : 'group' }, label && el('h4', { textContent: label }), el('div', { className: 'sites' }, ...sites.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || (a.path < b.path ? 1 : -1)).map(site)));

  list.append(...all.map((o) => {
    const more = (label, items) => items.length && li(el('details', {}, el('summary', { textContent: `${label} ${items.length}개` }), el('ul', {}, ...items.map((d) => li(a(d.url, d.name))))));
    const side = el('div', { className: 'who__n' }, el('h2', { textContent: o.name }), o.who && el('p', { textContent: o.who }),
      el('ul', {}, o.live && li(a(o.live, '지금 공개된 사이트')), more('리서치 문서', o.research), more('보관한 백업', o.old)));
    return el('section', { className: 'who', id: o.id }, side, o.sites.length ? el('div', { className: 'all' }, group(o.sites.filter((s) => s.latest)), group(o.sites.filter((s) => !s.latest), '앞서 만든 것')) : el('p', { className: 'none', textContent: `아직 만든 사이트가 없습니다. ${o.id}/001 폴더에 사이트를 만들면 여기에 나옵니다.` }));
  }));

  // 종류로 고르기: 고른 종류가 없는 묶음과 이름은 함께 감춘다
  const cards = [...list.querySelectorAll('.site')], kinds = document.getElementById('kinds'), jump = document.getElementById('jump');
  const pick = (k) => {
    cards.forEach((c) => { c.hidden = !!k && c.dataset.kind !== k; });
    list.querySelectorAll('.group, .who').forEach((g) => { g.hidden = !!k && !g.querySelector('.site:not([hidden])'); });
    [...jump.children].forEach((j) => { j.hidden = document.getElementById(j.dataset.id).hidden; });
    [...kinds.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k));
  };
  kinds.append(...['', ...KINDS].map((k) => { const b = el('button', { type: 'button', textContent: `${k || '전체'} ${cards.filter((c) => !k || c.dataset.kind === k).length}`, onclick: () => pick(k) }); b.dataset.k = k; return b; }));
  jump.append(...all.map((o) => { const j = el('a', { href: `#${o.id}`, textContent: o.name }); j.dataset.id = o.id; return j; }));
  pick('');
  sum.textContent = `${all.length}곳, 사이트 ${cards.length}개`;
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
