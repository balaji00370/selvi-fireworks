/* Home hero: three product posters. Move with the arrows, the dots, the keyboard or a swipe. */
(function () {
  'use strict';
  var stage = document.querySelector('.hv-slider'); if (!stage) return;
  var slides = Array.prototype.slice.call(stage.querySelectorAll('.hv-slide'));
  var dots = Array.prototype.slice.call(stage.querySelectorAll('[data-go]'));
  var live = stage.querySelector('.hv-live'), at = 0;

  // posters 2 and 3 download after the page has loaded, so the first poster and the page load faster
  var warmed = false;
  function warm() {
    if (warmed) return; warmed = true;
    Array.prototype.forEach.call(stage.querySelectorAll('img[data-src]'), function (im) { im.src = im.getAttribute('data-src'); im.removeAttribute('data-src'); });
  }
  if (document.readyState === 'complete') setTimeout(warm, 400); else window.addEventListener('load', function () { setTimeout(warm, 400); });

  function show(n) {
    if (n !== 0) warm();
    at = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) {
      s.classList.toggle('on', i === at);
      s.setAttribute('aria-hidden', i === at ? 'false' : 'true');
    });
    dots.forEach(function (d, i) { d.classList.toggle('on', i === at); d.setAttribute('aria-current', i === at ? 'true' : 'false'); });
    if (live) live.textContent = 'Poster ' + (at + 1) + ' of ' + slides.length + ': ' + slides[at].getAttribute('data-name');
  }

  stage.addEventListener('click', function (e) {
    var a = e.target.closest('[data-step]'), d = e.target.closest('[data-go]');
    if (a) show(at + +a.getAttribute('data-step'));
    else if (d) show(+d.getAttribute('data-go'));
  });
  stage.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(at - 1);
    else if (e.key === 'ArrowRight') show(at + 1);
  });

  // swipe on phones: a sideways move changes the poster and does not open the link
  var x = null, y = 0, swiped = false;
  stage.addEventListener('touchstart', function (e) { x = e.touches[0].clientX; y = e.touches[0].clientY; swiped = false; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (x === null) return;
    var dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; x = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; show(at + (dx < 0 ? 1 : -1)); }
  }, { passive: true });
  stage.addEventListener('click', function (e) { if (swiped && e.target.closest('a')) e.preventDefault(); swiped = false; }, true);

  show(0);
})();
