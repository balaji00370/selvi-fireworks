/* Admin dashboard: sales report for one day, week, month or year.
   Sales = value of orders booked in the period (cancelled orders are not counted). */
(function (w) {
  'use strict';
  var O = w.SelviOrders;
  var box = document.getElementById('v-dashboard'); if (!box || !O) return;
  var esc = O.esc, money = O.money;
  var period = 'day', anchor = new Date(), orders = [], sig = '';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var NAMES = { day: 'Day', week: 'Week', month: 'Month', year: 'Year' };
  var STATUS = { placed: 'Order placed', packed: 'Packed', transporting: 'Transporting', arrived: 'Arrive Soon', cancelled: 'Cancelled' };

  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var day = function (y, m, d) { return new Date(y, m, d); };
  var dmy = function (d) { return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); };

  /* start (included) and end (not included) of the period around a date */
  function range(p, a) {
    var y = a.getFullYear(), m = a.getMonth(), d = a.getDate();
    if (p === 'day') return [day(y, m, d), day(y, m, d + 1)];
    if (p === 'week') { var mon = d - (a.getDay() + 6) % 7; return [day(y, m, mon), day(y, m, mon + 7)]; }
    if (p === 'month') return [day(y, m, 1), day(y, m + 1, 1)];
    return [day(y, 0, 1), day(y + 1, 0, 1)];
  }
  function step(p, a, n) {
    var y = a.getFullYear(), m = a.getMonth(), d = a.getDate();
    if (p === 'day') return day(y, m, d + n);
    if (p === 'week') return day(y, m, d + 7 * n);
    if (p === 'month') return day(y, m + n, 1);
    return day(y + n, 0, 1);
  }
  function title(p, r) {
    if (p === 'day') return DOW[(r[0].getDay() + 6) % 7] + ', ' + dmy(r[0]);
    if (p === 'week') return dmy(r[0]) + ' – ' + dmy(day(r[1].getFullYear(), r[1].getMonth(), r[1].getDate() - 1));
    if (p === 'month') return MON[r[0].getMonth()] + ' ' + r[0].getFullYear();
    return String(r[0].getFullYear());
  }
  var inRange = function (r) { return orders.filter(function (o) { var t = new Date(o.created_at); return t >= r[0] && t < r[1]; }); };
  function totals(list) {
    var t = { orders: 0, sales: 0, received: 0, pending: 0, items: 0, cancelled: 0 };
    list.forEach(function (o) {
      if (o.status === 'cancelled') { t.cancelled++; return; }
      var v = Number(o.total) || 0;
      t.orders++; t.sales += v;
      if (o.payment_status === 'verified') t.received += v; else t.pending += v;
      (o.order_items || []).forEach(function (i) { t.items += Number(i.qty) || 0; });
    });
    return t;
  }
  /* the bars of the chart */
  function buckets(p, r, list) {
    var b = [], i;
    if (p === 'day') for (i = 0; i < 24; i++) b.push({ label: (i % 12 || 12) + (i < 12 ? 'am' : 'pm'), full: (i % 12 || 12) + ':00 ' + (i < 12 ? 'am' : 'pm'), v: 0, n: 0 });
    else if (p === 'week') for (i = 0; i < 7; i++) { var d = day(r[0].getFullYear(), r[0].getMonth(), r[0].getDate() + i); b.push({ label: DOW[i], full: DOW[i] + ', ' + dmy(d), v: 0, n: 0 }); }
    else if (p === 'month') { var n = day(r[0].getFullYear(), r[0].getMonth() + 1, 0).getDate(); for (i = 1; i <= n; i++) b.push({ label: String(i), full: i + ' ' + MON[r[0].getMonth()], v: 0, n: 0 }); }
    else for (i = 0; i < 12; i++) b.push({ label: MON[i], full: MON[i] + ' ' + r[0].getFullYear(), v: 0, n: 0 });
    list.forEach(function (o) {
      if (o.status === 'cancelled') return;
      var t = new Date(o.created_at), k = p === 'day' ? t.getHours() : p === 'week' ? (t.getDay() + 6) % 7 : p === 'month' ? t.getDate() - 1 : t.getMonth();
      if (b[k]) { b[k].v += Number(o.total) || 0; b[k].n++; }
    });
    return b;
  }
  /* round number at the top of the axis */
  function niceMax(v) {
    if (v <= 0) return 1000;
    var e = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), f = v / e;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 4 ? 4 : f <= 5 ? 5 : 10) * e;
  }
  var short = function (v) { var f = function (x) { return String(Math.round(x * 100) / 100); }; return '₹' + (v >= 1e7 ? f(v / 1e7) + 'Cr' : v >= 1e5 ? f(v / 1e5) + 'L' : v >= 1e3 ? f(v / 1e3) + 'K' : f(v)); };

  function chart(p, b) {
    var max = niceMax(Math.max.apply(null, b.map(function (x) { return x.v; }))), top = -1, topV = 0;
    b.forEach(function (x, i) { if (x.v > topV) { topV = x.v; top = i; } });
    var every = p === 'day' ? 3 : p === 'month' ? 5 : 1;
    return '<div class="db-chart" role="group" aria-label="Sales chart"><div class="db-y" aria-hidden="true"><span>' + short(max) + '</span><span>' + short(max / 2) + '</span><span>0</span></div>' +
      '<div class="db-plot"><div class="db-grid" aria-hidden="true"><i></i><i></i><i></i></div><div class="db-bars">' +
      b.map(function (x, i) {
        var h = x.v ? Math.max(1.5, x.v / max * 100) : 0, tip = x.full + ' · ' + money(x.v) + ' · ' + x.n + ' order' + (x.n === 1 ? '' : 's');
        return '<div class="db-col" tabindex="0" data-tip="' + esc(tip) + '" aria-label="' + esc(tip) + '"><div class="db-slot"><div class="db-bar" style="height:' + h + '%">' +
          (i === top ? '<b>' + short(x.v) + '</b>' : '') + '</div></div><span class="db-x">' + (i % every === 0 ? x.label : '') + '</span></div>';
      }).join('') + '</div></div><div class="db-tip" hidden></div></div>' + (topV ? '' : '<p class="db-empty">No sales in this period.</p>');
  }

  function draw() {
    var r = range(period, anchor), list = inRange(r), t = totals(list), prev = totals(inRange(range(period, step(period, anchor, -1))));
    var b = buckets(period, r, list);
    var change = function (now, was) {
      var word = 'previous ' + period;
      if (!was) return now ? 'Nothing in the ' + word : 'Same as the ' + word;
      var pc = Math.round((now - was) / was * 100);
      return pc === 0 ? 'Same as the ' + word : (pc > 0 ? '▲ ' + pc + '% more' : '▼ ' + (-pc) + '% less') + ' than the ' + word;
    };
    var tile = function (label, value, note, cls) { return '<div class="db-tile' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span><strong>' + value + '</strong><small>' + note + '</small></div>'; };
    var prods = {};
    list.forEach(function (o) {
      if (o.status === 'cancelled') return;
      (o.order_items || []).forEach(function (i) { var p = prods[i.name] || (prods[i.name] = { name: i.name, qty: 0, amt: 0 }); p.qty += Number(i.qty) || 0; p.amt += Number(i.amount) || 0; });
    });
    var best = Object.keys(prods).map(function (k) { return prods[k]; }).sort(function (x, y) { return y.amt - x.amt || y.qty - x.qty; }).slice(0, 10);
    var now = new Date(), atEnd = r[1] > now;

    box.innerHTML =
      '<div class="db-controls"><div class="db-periods" role="group" aria-label="Report period">' +
      Object.keys(NAMES).map(function (k) { return '<button type="button" data-p="' + k + '" class="' + (k === period ? 'on' : '') + '" aria-pressed="' + (k === period) + '">' + NAMES[k] + '</button>'; }).join('') +
      '</div><div class="db-nav"><button type="button" data-step="-1" aria-label="Previous ' + period + '">‹</button>' +
      '<input type="date" id="db-date" aria-label="Choose a date" value="' + iso(anchor) + '" max="' + iso(now) + '">' +
      '<button type="button" data-step="1" aria-label="Next ' + period + '"' + (atEnd ? ' disabled' : '') + '>›</button>' +
      '<button type="button" data-today>Today</button></div>' +
      '<button type="button" class="btn btn-outline btn-sm" id="db-csv"' + (list.length ? '' : ' disabled') + '>Download report (CSV)</button></div>' +
      '<h2 class="db-title">Sales report · ' + title(period, r) + '</h2>' +
      '<div class="db-tiles">' +
      tile('Total sales', money(t.sales), change(t.sales, prev.sales), 'big') +
      tile('Orders', t.orders, change(t.orders, prev.orders)) +
      tile('Money received', money(t.received), 'Orders marked Paid') +
      tile('Payment pending', money(t.pending), 'Not yet marked Paid') +
      tile('Average order', money(t.orders ? t.sales / t.orders : 0), t.items + ' items sold') +
      tile('Cancelled', t.cancelled, 'Not counted in sales') + '</div>' +
      '<section class="db-card"><h3>Sales by ' + (period === 'day' ? 'hour' : period === 'year' ? 'month' : 'day') + '</h3>' + chart(period, b) +
      '<details class="db-more"><summary>Show the figures as a table</summary><div class="db-scroll"><table class="db-table"><thead><tr><th>' + (period === 'day' ? 'Time' : period === 'year' ? 'Month' : 'Date') + '</th><th class="r">Orders</th><th class="r">Sales</th></tr></thead><tbody>' +
      (b.filter(function (x) { return x.n; }).map(function (x) { return '<tr><td>' + x.full + '</td><td class="r">' + x.n + '</td><td class="r">' + money(x.v) + '</td></tr>'; }).join('') || '<tr><td colspan="3">No sales in this period.</td></tr>') + '</tbody></table></div></details></section>' +
      '<section class="db-card"><h3>Top products</h3><div class="db-scroll"><table class="db-table"><thead><tr><th>#</th><th>Product</th><th class="r">Qty</th><th class="r">Amount</th></tr></thead><tbody>' +
      (best.map(function (p, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td class="r">' + p.qty + '</td><td class="r">' + money(p.amt) + '</td></tr>'; }).join('') || '<tr><td colspan="4">No products sold in this period.</td></tr>') + '</tbody></table></div></section>' +
      '<section class="db-card"><h3>Orders in this period (' + list.length + ')</h3><div class="db-scroll"><table class="db-table"><thead><tr><th>Bill</th><th>Date</th><th>Customer</th><th>City</th><th>Status</th><th>Payment</th><th class="r">Total</th></tr></thead><tbody>' +
      (list.map(function (o) { return '<tr><td><b>' + esc(o.bill_no) + '</b></td><td>' + O.dateStr(o.created_at) + '</td><td>' + esc(o.cust_name) + '</td><td>' + esc(o.cust_city) + '</td><td>' + (STATUS[o.status] || esc(o.status)) + '</td><td>' + (o.payment_status === 'verified' ? 'Paid' : 'Pending') + '</td><td class="r">' + money(o.total) + '</td></tr>'; }).join('') || '<tr><td colspan="7">No orders in this period.</td></tr>') + '</tbody></table></div></section>';
  }

  function csv() {
    var r = range(period, anchor), list = inRange(r);
    var cell = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var rows = [['Bill no', 'Date', 'Customer', 'Mobile', 'City', 'Status', 'Payment', 'Sub total', 'Packing', 'Total']].concat(list.map(function (o) {
      return [o.bill_no, iso(new Date(o.created_at)), o.cust_name, o.cust_mobile, o.cust_city, STATUS[o.status] || o.status, o.payment_status === 'verified' ? 'Paid' : 'Pending', o.subtotal, o.packing, o.total];
    }));
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(function (x) { return x.map(cell).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = 'Selvi-sales-' + period + '-' + iso(r[0]) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  function load(force) {
    if (!w.SelviDB) return;
    w.SelviDB.from('orders').select('*').then(function (res) {
      if (res.error) { box.innerHTML = '<p class="db-empty">Could not load the report: ' + esc(res.error.message) + '</p>'; return; }
      var list = (res.data || []).slice().sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); }), s = JSON.stringify(list);
      if (!force && s === sig) return;
      var open = box.querySelector('.db-more') && box.querySelector('.db-more').open;
      sig = s; orders = list; draw();
      if (open) box.querySelector('.db-more').open = true;
    });
  }

  box.addEventListener('click', function (e) {
    var p = e.target.closest('[data-p]'), s = e.target.closest('[data-step]');
    if (p) { period = p.getAttribute('data-p'); draw(); }
    else if (s) { anchor = step(period, anchor, +s.getAttribute('data-step')); if (anchor > new Date()) anchor = new Date(); draw(); }
    else if (e.target.closest('[data-today]')) { anchor = new Date(); draw(); }
    else if (e.target.closest('#db-csv')) csv();
  });
  box.addEventListener('change', function (e) {
    if (e.target.id !== 'db-date' || !e.target.value) return;
    var v = e.target.value.split('-'); anchor = day(+v[0], +v[1] - 1, +v[2]); draw();
  });
  /* value of a bar on hover, tap or keyboard focus */
  function tip(e) {
    var col = e.target.closest && e.target.closest('.db-col'), t = box.querySelector('.db-tip'); if (!t) return;
    if (!col) { t.hidden = true; return; }
    t.textContent = col.getAttribute('data-tip'); t.hidden = false;
    var c = col.getBoundingClientRect(), h = t.parentNode.getBoundingClientRect();
    t.style.left = Math.max(0, Math.min(h.width - t.offsetWidth, c.left - h.left + c.width / 2 - t.offsetWidth / 2)) + 'px';
  }
  box.addEventListener('mouseover', tip);
  box.addEventListener('focusin', tip);
  box.addEventListener('mouseleave', function () { var t = box.querySelector('.db-tip'); if (t) t.hidden = true; });

  // refresh while the dashboard is on screen
  var visible = function () { return !box.hidden && !document.hidden; };
  setInterval(function () { if (visible()) load(); }, 5000);
  w.addEventListener('storage', function (e) { if (e.key === 'selvi-orders' && visible()) load(); });

  w.SelviDashboard = { show: function () { load(true); } };
})(window);
