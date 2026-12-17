/* Motion layer for the customer pages:
   1. floating shapes (amber rings, navy half-circles, plus signs, dot grids) behind page banners
   2. sections and cards glide in as they scroll into view
   Off when the visitor's device asks for reduced motion. */
(function () {
  'use strict';
  var doc = document.documentElement;

  /* ---------- 1. floating shapes ---------- */
  var SHAPES = [
    'fx-ring fx-a', 'fx-half fx-b', 'fx-plus fx-c', 'fx-dots fx-d', 'fx-ball fx-e', 'fx-ring fx-sm fx-f'
  ];
  function addShapes(host) {
    if (host.querySelector(':scope > .fx-float')) return;
    var box = document.createElement('div');
    box.className = 'fx-float'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = SHAPES.map(function (c) { return '<i class="' + c + '"></i>'; }).join('');
    host.classList.add('fx-host');
    host.insertBefore(box, host.firstChild);
  }

  /* ---------- 2. glide in on scroll ---------- */
  var REVEAL = [
    '.section-header', '.page-hero .container > *', '.product-card', '.photo-tile', '.category-card',
    '.contact-card', '.contact-form-wrapper', '.landscape-card', '.price-cat-header', '.panel', '.ord-card',
    '.why-card', '.feature-card', '.feature-item',
    '.story-visual', '.mfg-grid > *', '.cta-banner .container > *', '.footer-grid > *', '.find-form', '.video-card'
  ].join(',');
  var io = window.IntersectionObserver ? new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('fx-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;

  function scan() {
    if (!io) return;
    var seen = new Map();
    document.querySelectorAll(REVEAL).forEach(function (el) {
      if (el.classList.contains('fx-rev') || el.closest('[class*="anim-"], .fx-rev, #productModal, .notice-overlay, .lightbox')) return;
      if (/\banim-/.test(el.className)) return;   // main.js already animates these
      /* cards in the same row come in one after another */
      var n = seen.get(el.parentNode) || 0; seen.set(el.parentNode, n + 1);
      el.style.setProperty('--fx-d', Math.min(n % 6, 5) * 70 + 'ms');
      el.classList.add('fx-rev');
      io.observe(el);
    });
  }

  /* ---------- 3. floating badges (wording already used on the site) ---------- */
  var BADGES = {
    products:   [['🎆', '500+ products'], ['✅', 'Quality assured']],
    about:      [['🏭', 'Direct from Sivakasi'], ['👷', 'Skilled artisans']],
    gallery:    [['📸', 'Real product photos'], ['🎇', 'Gift boxes & more']],
    contact:    [['💬', 'Call or WhatsApp'], ['⏱️', 'Reply within 24 hours']],
    booknow:    [['🏷️', 'Factory rates'], ['🚚', 'Safe & reliable delivery']],
    vieworders: [['📍', 'Track your order'], ['🧾', 'Bill with UPI QR']]
  };
  function addBadges() {
    var page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
    var list = BADGES[page], host = document.querySelector('.page-hero, .bn-hero');
    if (!list || !host || host.querySelector('.fx-badge')) return;
    list.forEach(function (b, i) {
      var el = document.createElement('span');
      el.className = 'fx-badge fx-badge-' + (i ? 'r' : 'l'); el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<i>' + b[0] + '</i>' + b[1];
      host.appendChild(el);
    });
  }

  /* footer: "Back to top" button */
  function addTopButton() {
    var legal = document.querySelector('footer .footer-legal');
    if (!legal || legal.querySelector('.to-top')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'to-top'; b.innerHTML = 'Back to top <span aria-hidden="true">&#8593;</span>';
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    legal.appendChild(b);
  }

  /* endless animations only run while they are on screen (saves battery and keeps scrolling smooth) */
  function pauseOffscreen() {
    if (!window.IntersectionObserver) return;
    var watch = new IntersectionObserver(function (list) {
      list.forEach(function (e) { e.target.classList.toggle('fx-paused', !e.isIntersecting); });
    }, { rootMargin: '80px' });
    document.querySelectorAll('.fx-float > *, .fx-badge, .hv-chip, .sv-seal, .city-ic, .fab-stack .fab').forEach(function (el) { watch.observe(el); });
  }

  function start() {
    addBadges(); addTopButton();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('.hero.hero-modern, .page-hero, .bn-hero, .cta-banner').forEach(addShapes);
    doc.classList.add('fx-on');
    scan();
    setTimeout(pauseOffscreen, 1200);
    /* product cards, reviews and photos are built a moment later by other scripts */
    setTimeout(scan, 900); setTimeout(scan, 2500);
    /* safety: never leave anything hidden */
    setTimeout(function () { document.querySelectorAll('.fx-rev:not(.fx-in)').forEach(function (el) {
      var r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('fx-in');
    }); }, 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
