/* Category trays (Products page and Gallery page).
   Products: adds a product count to each tab. Both: keeps the tray under the menu,
   fades the right edge while more tabs can be swiped to, and keeps the chosen tab in view. */
(function () {
  'use strict';
  var nav = document.getElementById('navbar');

  function setup(tray, btnSel, counts) {
    function count() {
      var cards = document.querySelectorAll('.product-card');
      tray.querySelectorAll(btnSel).forEach(function (b) {
        var f = b.getAttribute('data-filter'), n = 0;
        cards.forEach(function (c) { if (f === 'all' || c.getAttribute('data-category') === f) n++; });
        var badge = b.querySelector('.ft-count');
        if (!badge) { badge = document.createElement('span'); badge.className = 'ft-count'; badge.setAttribute('aria-hidden', 'true'); b.appendChild(badge); }
        badge.textContent = n;
      });
    }
    /* fade on the right only while there are more tabs to swipe to */
    function edge() {
      var more = tray.scrollWidth > tray.clientWidth + 2;
      tray.classList.toggle('ft-scroll', more);
      tray.classList.toggle('ft-end', !more || tray.scrollLeft + tray.clientWidth >= tray.scrollWidth - 4);
    }
    function stickTop() { if (nav) tray.style.top = (nav.offsetHeight + 10) + 'px'; }

    tray.addEventListener('scroll', edge, { passive: true });
    tray.addEventListener('click', function (e) {
      var b = e.target.closest(btnSel);
      if (!b) return;
      var l = b.offsetLeft - (tray.clientWidth - b.offsetWidth) / 2;
      tray.scrollTo({ left: Math.max(0, l), behavior: 'smooth' });
    });

    if (counts) count();
    stickTop(); edge();
    window.addEventListener('resize', function () { stickTop(); edge(); }, { passive: true });

    /* products added in the admin arrive a moment later */
    if (counts && window.MutationObserver) {
      var t, grid = document.getElementById('products-grid');
      var again = function () { clearTimeout(t); t = setTimeout(function () { count(); edge(); }, 120); };
      new MutationObserver(again).observe(tray, { childList: true });
      if (grid) new MutationObserver(again).observe(grid, { childList: true });
    }
  }

  var p = document.querySelector('.filter-tabs');
  if (p) setup(p, '.filter-btn', true);
  var g = document.querySelector('.gallery-filter');
  if (g) setup(g, '.gallery-filter-btn', false);
})();
