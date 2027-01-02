/* 첫 화면의 3D 갤러리. gallery/ 를 장면만 보이게 깔아 두고, 들어가면 같은 창을 화면 가득 넓힌다.
   3D를 못 쓰거나 아직 덜 열렸으면 그림 한 장이 보이고, 단추는 갤러리 페이지로 가는 보통 링크로 움직인다. */
(function () {
  'use strict';
  var hero = document.querySelector('.hero'), scene = hero.querySelector('.hero__scene'), view = scene.querySelector('iframe');
  var hd = document.querySelector('.hd'), rest = [hero.querySelector('.hero__txt'), hd].concat([].slice.call(document.querySelectorAll('main > section:not(.hero), .ft, .skip')));
  var ready = false, open = false, seen = false, loaded = document.readyState === 'complete', from = null;
  if (location.protocol === 'file:' || (navigator.connection && navigator.connection.saveData)) return;

  function api() { return ready && view.contentWindow.gallery; }
  function wake() { if (seen && loaded && !view.getAttribute('src')) { view.hidden = false; view.src = scene.dataset.src; } }
  function colors(g, i) { hero.style.setProperty('--g', g); hero.style.setProperty('--i', i); dispatchEvent(new Event('resize')); }

  function grow() {
    if (open) return; open = true; from = document.activeElement;
    history.pushState({ gallery: 1 }, '');
    scene.classList.add('is-open'); document.documentElement.style.overflow = 'hidden';
    rest.forEach(function (o) { o.inert = true; }); view.removeAttribute('tabindex'); view.focus();
  }
  function shrink() {
    if (!open) return; open = false;
    scene.classList.remove('is-open'); document.documentElement.style.overflow = '';
    rest.forEach(function (o) { o.inert = false; }); view.tabIndex = -1;
    if (api()) api().home();
    if (from && from.focus) from.focus({ preventScroll: true });
  }
  addEventListener('popstate', shrink);
  addEventListener('message', function (e) {
    if (e.origin !== location.origin || e.source !== view.contentWindow || !e.data || !e.data.gallery) return;
    var m = e.data.gallery;
    if (m === 'ready') { ready = true; scene.classList.add('is-ready'); api().visible(seen || open); }
    else if (m === 'color' && !open) colors(e.data.g, e.data.i);
    else if (m === 'enter') grow();
    else if (m === 'home') history.back();
  });
  // 장면이 새로 열리는 동안에는 다시 그림 한 장을 보여 준다
  view.addEventListener('load', function () { try { view.contentWindow.addEventListener('pagehide', function () { ready = false; scene.classList.remove('is-ready'); }); } catch (e) { /* 그림이 그대로 보인다 */ } });

  hero.querySelectorAll('[data-go]').forEach(function (a) {
    a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || !api()) return; e.preventDefault(); api().act(a.dataset.go); });
  });

  // 배너에서는 화면 넘기기가 먼저다. 옆으로 끌면 돌고, 의자를 누르면 들어간다.
  var last = null, gone = 0;
  scene.addEventListener('pointerdown', function (e) { if (e.button) return; last = { x: e.clientX, y: e.clientY }; gone = 0; scene.setPointerCapture(e.pointerId); });
  scene.addEventListener('pointermove', function (e) {
    if (!last) return; var dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; gone += Math.abs(dx) + Math.abs(dy);
    if (gone > 6 && api()) api().swing(dx, e.pointerType === 'mouse' ? dy : 0);
  });
  scene.addEventListener('pointerup', function (e) { if (last && gone < 6 && api()) { var b = view.getBoundingClientRect(); api().tap(e.clientX - b.left, e.clientY - b.top); } last = null; });
  scene.addEventListener('pointercancel', function () { last = null; });

  // 고정 머리글 뒤로 가려진 첫 화면은 재생하지 않는다.
  new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; wake(); if (api()) api().visible(seen || open); }, { rootMargin: '-' + hd.offsetHeight + 'px 0px 0px' }).observe(hero);
  if (!loaded) addEventListener('load', function () { loaded = true; wake(); });
})();
