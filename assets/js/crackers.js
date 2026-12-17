/* Home hero: a burning sparkler.
   Drawn on its own canvas behind the text. Stops when off screen; off for "reduce motion". */
(function () {
  'use strict';
  var hero = document.querySelector('.hero.hero-modern'); if (!hero) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cv = document.createElement('canvas'); cv.className = 'crackers-canvas'; cv.setAttribute('aria-hidden', 'true');
  hero.insertBefore(cv, hero.firstChild);
  var cx = cv.getContext('2d');
  var W = 0, H = 0, S = 1, parts = [], running = false, seen = true, last = 0, t = 0;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (l) { return l[(Math.random() * l.length) | 0]; };

  function size() {
    var r = hero.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height; S = W < 700 ? 0.62 : 1;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    cx.setTransform(d, 0, 0, d, 0, 0);
    if (typeof run === "function") run();
  }
  /* where the sparkler stands (computers only) */
  function spots() {
    return { sparkler: W <= 960 ? null : { x: W * 0.515, y: H * 0.47 } };
  }
  function add(x, y, vx, vy, life, color, g, w) { if (parts.length < 700) parts.push({ x: x, y: y, vx: vx, vy: vy, age: 0, life: life, c: color, g: g, w: w }); }

  function emit(dt, s) {
    var k = dt * 60, i, a, v;
    if (s.sparkler) {
      for (i = 0; i < 2.4 * k; i++) {
        a = rnd(0, Math.PI * 2); v = rnd(30, 120);
        add(s.sparkler.x, s.sparkler.y, Math.cos(a) * v, Math.sin(a) * v, rnd(0.18, 0.5), pick(['#FFB020', '#FFC85A', '#1B2340']), 40, rnd(0.9, 1.8));
      }
    }
  }

  function bodies(s) {
    if (s.sparkler) {
      cx.strokeStyle = '#8a93a8'; cx.lineWidth = 2.5; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(s.sparkler.x - 28, s.sparkler.y + 86); cx.lineTo(s.sparkler.x, s.sparkler.y); cx.stroke();
      glow(s.sparkler.x, s.sparkler.y, 20);
    }
  }
  function glow(x, y, r) {
    var f = r * (0.85 + Math.random() * 0.3), g = cx.createRadialGradient(x, y, 0, x, y, f);
    g.addColorStop(0, 'rgba(255, 214, 120, 0.95)'); g.addColorStop(0.4, 'rgba(255, 176, 32, 0.45)'); g.addColorStop(1, 'rgba(255, 176, 32, 0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, f, 0, Math.PI * 2); cx.fill();
  }

  function frame(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; t += dt;
    var s = spots();
    cx.clearRect(0, 0, W, H);
    emit(dt, s);
    cx.lineCap = 'round';
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.age += dt;
      if (p.age >= p.life) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      cx.globalAlpha = 1 - p.age / p.life; cx.strokeStyle = p.c; cx.lineWidth = p.w;
      cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032); cx.stroke();
    }
    cx.globalAlpha = 1;
    bodies(s);
    requestAnimationFrame(frame);
  }
  function run() {
    var go = seen && !document.hidden && W > 960;   // the sparkler is shown on computers only
    if (!go) cx.clearRect(0, 0, W, H);
    if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!go) running = false;
  }
  size();
  window.addEventListener('resize', size);
  window.addEventListener('load', size);
  if (window.ResizeObserver) new ResizeObserver(size).observe(hero);
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; run(); }).observe(hero);
  document.addEventListener('visibilitychange', run);
  run();
})();
