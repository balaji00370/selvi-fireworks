/* Home page "What Our Customers Say": reviews of 4 stars and above (the ones in the page plus the ones customers
   write in View Orders) are listed from the highest rating to the lowest, in a row you can scroll.
   The admin can hide a customer review from the order details. */
(function () {
  'use strict';
  var grid = document.querySelector('.testimonials-grid'); if (!grid) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var MIN_STARS = 4;   // only positive reviews (4 and 5 stars) are shown here

  // the reviews already written in the page
  var fixed = Array.prototype.slice.call(grid.querySelectorAll('.testimonial-card'));
  fixed.forEach(function (c) {
    c.className = 'testimonial-card';   // no slide-in animation inside the scrolling row
    var s = c.querySelector('.stars');
    c.__stars = s ? (s.textContent.match(/★/g) || []).length : 0;
    c.__at = 0;
  });

  grid.classList.add('rev-scroller');
  grid.setAttribute('tabindex', '0');
  grid.setAttribute('role', 'region');
  grid.setAttribute('aria-label', 'Customer reviews, highest rated first. Scroll sideways for more.');
  var nav = document.createElement('div');
  nav.className = 'rev-nav';
  nav.innerHTML = '<button type="button" class="rev-arrow" data-dir="-1" aria-label="Previous reviews">&#8249;</button>' +
    '<button type="button" class="rev-arrow" data-dir="1" aria-label="More reviews">&#8250;</button>';
  grid.parentNode.insertBefore(nav, grid.nextSibling);

  function arrows() {
    var max = grid.scrollWidth - grid.clientWidth;
    nav.hidden = max <= 4;
    nav.firstChild.disabled = grid.scrollLeft <= 4;
    nav.lastChild.disabled = grid.scrollLeft >= max - 4;
  }
  nav.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dir]'); if (!b) return;
    var card = grid.querySelector('.testimonial-card'); if (!card) return;
    grid.scrollBy({ left: +b.getAttribute('data-dir') * (card.getBoundingClientRect().width + 20), behavior: 'smooth' });
  });
  grid.addEventListener('scroll', arrows, { passive: true });
  window.addEventListener('resize', arrows);

  function customerCards() {
    var orders = [];
    try { orders = JSON.parse(localStorage.getItem('selvi-orders') || '[]') || []; } catch (e) {}
    return orders.filter(function (o) { return o.status === 'arrived' && o.review && !o.review.hidden && Number(o.review.stars) >= MIN_STARS; }).map(function (o) {
      var r = o.review, n = Math.max(1, Math.min(5, parseInt(r.stars, 10) || 5));
      var initials = String(r.name || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('');
      var card = document.createElement('div');
      card.className = 'testimonial-card live-review';
      card.innerHTML = '<div class="stars" aria-label="' + n + ' out of 5 stars">' + '★★★★★'.slice(0, n) + '<span class="stars-off">' + '★★★★★'.slice(n) + '</span></div>' +
        '<p class="testimonial-text">"' + esc(r.text) + '"</p>' +
        (/^data:image\/[a-z]+;base64,[A-Za-z0-9+\/=]+$/.test(r.photo || '') ? '<a class="rev-thumb" href="#" data-view="' + r.photo + '" data-kind="img" data-title="Photo from ' + esc(r.name) + '"><img src="' + r.photo + '" alt="Photo from ' + esc(r.name) + '"></a>' : '') +
        '<div class="testimonial-author"><div class="author-avatar">' + esc(initials) + '</div><div><div class="author-name">' + esc(r.name) + '</div>' +
        (r.city ? '<div class="author-loc">📍 ' + esc(r.city) + '</div>' : '') + '</div></div>';
      card.__stars = n;
      card.__at = new Date(r.at).getTime() || 0;
      return card;
    });
  }

  var lastSig = null;
  function show() {
    var live = customerCards(), sig = live.map(function (c) { return c.innerHTML; }).join('|');
    if (sig === lastSig) { arrows(); return; }
    lastSig = sig;
    grid.querySelectorAll('.testimonial-card').forEach(function (e) { e.remove(); });
    // highest rating first; same rating: newest customer review first
    live.concat(fixed).sort(function (a, b) { return (b.__stars - a.__stars) || (b.__at - a.__at); })
      .forEach(function (c) { grid.appendChild(c); });
    grid.scrollLeft = 0;
    arrows();
  }
  show();
  window.addEventListener('storage', function (e) { if (e.key === 'selvi-orders') show(); });
  window.addEventListener('pageshow', show);
  window.addEventListener('load', arrows);
})();
