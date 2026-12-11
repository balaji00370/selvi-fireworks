/* Selvi Fireworks — shared order helpers (payment, bill, view orders).
   NOTE: orders are kept in this browser's localStorage. There is no server yet, so orders,
   bill numbers and dispatch status are only visible on the device that placed the order.
   Every storage call goes through this file so it can later be swapped for a real backend. */
(function (w) {
  'use strict';

  var UPI = { id: 'gokulelangovan7999-1@okaxis', name: 'Selvi Fireworks' };
  var CONTACT = { phone: '+91-91590-17999', city: 'Sivakasi' };
  var KEY_PENDING = 'selvi-pending-order', KEY_ORDERS = 'selvi-orders';
  var STAGES = [
    { key: 'placed',       label: 'Order placed',  icon: '📋', note: 'We received your order and payment screenshot.' },
    { key: 'packed',       label: 'Packed',        icon: '📦', note: 'Your crackers are packed at our Sivakasi factory.' },
    { key: 'transporting', label: 'Transporting',  icon: '🚚', note: 'Your parcel is on its way to the transport office.' },
    { key: 'arrived',      label: 'Arrived',       icon: '✅',       note: 'Your parcel has arrived. Our team will call you.' }
  ];

  /* what the customer sees: Order placed -> Paid -> Packed -> Transporting -> Arrive soon */
  var TRACK = [
    { key: 'placed',       label: 'Order placed',  icon: '📋', note: 'We received your order. Please pay using the QR / UPI ID on your bill.' },
    { key: 'paid',         label: 'Paid',          icon: '💰', note: 'We received your payment. Thank you! We will pack your order soon.' },
    { key: 'packed',       label: 'Packed',        icon: '📦', note: 'Your crackers are packed at our Sivakasi factory.' },
    { key: 'transporting', label: 'Transporting',  icon: '🚚', note: 'Your parcel is on its way to the transport office.' },
    { key: 'arrived',      label: 'Arrive soon',   icon: '✅', note: 'Your parcel will arrive soon. Our team will call you.' }
  ];

  function read(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&amp;/g, '&').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    return '₹ ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function dateStr(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function digits(s) { return String(s || '').replace(/\D/g, '').slice(-10); }

  /* bill number: SF + 2-digit year + 3-digit running number, restarting every year (SF26001, SF27001 ...) */
  function nextBillNo(date) {
    var yy = String(date.getFullYear()).slice(-2), key = 'selvi-seq-' + yy;
    var n = (parseInt(localStorage.getItem(key), 10) || 0) + 1;
    try { localStorage.setItem(key, String(n)); } catch (e) {}
    return 'SF' + yy + (n < 10 ? '00' + n : n < 100 ? '0' + n : String(n));
  }


  /* UPI block at the bottom-left of the bill: QR + UPI id (the bill stays the same once paid) */
  function payBlock(o) {
    var amt = (Math.round(Number(o.total) * 100) / 100).toFixed(2);
    var link = 'upi://pay?pa=' + encodeURIComponent(UPI.id) + '&pn=' + encodeURIComponent(UPI.name) + '&am=' + amt + '&cu=INR&tn=' + encodeURIComponent('Bill ' + o.no);
    return '<div class="bill-foot"><div class="bill-pay"><div class="bill-qr" data-link="' + esc(link) + '"></div>' +
      '<div class="bill-pay-text"><b>Pay by UPI</b><span>Scan the QR with any UPI app<br>or pay to UPI ID:</span><strong>' + esc(UPI.id) + '</strong>' +
      '<span>Amount: <b>' + money(o.total) + '</b></span></div></div></div>';
  }
  /* draw the QR codes inside a bill (needs assets/js/vendor/qrcode.min.js) */
  function renderBillQr(root) {
    (root || document).querySelectorAll('.bill-qr[data-link]').forEach(function (el) {
      if (el.firstChild) return;
      if (w.QRCode) new w.QRCode(el, { text: el.getAttribute('data-link'), width: 112, height: 112, correctLevel: w.QRCode.CorrectLevel.M });
      else el.textContent = 'QR';
    });
  }

  var Orders = {
    UPI: UPI, CONTACT: CONTACT, STAGES: STAGES, TRACK: TRACK, esc: esc, money: money, dateStr: dateStr, digits: digits,

    setPending: function (o) { return write(KEY_PENDING, o); },
    getPending: function () { return read(KEY_PENDING, null); },
    clearPending: function () { try { localStorage.removeItem(KEY_PENDING); } catch (e) {} },

    all: function () { return read(KEY_ORDERS, []); },
    get: function (no) {
      no = String(no || '').trim().toUpperCase();
      return Orders.all().filter(function (o) { return o.no === no; })[0] || null;
    },
    find: function (no, mobile) {
      var o = Orders.get(no);
      return o && digits(o.customer.mobile) === digits(mobile) ? o : null;
    },
    /* returns the saved order, or null if the browser storage is full */
    create: function (pending, payment) {
      var now = new Date(), list = Orders.all();
      var order = {
        no: nextBillNo(now), date: now.toISOString(),
        customer: pending.customer, items: pending.items,
        subtotal: pending.subtotal, packing: pending.packing, total: pending.total,
        payment: payment, status: 'placed', payment_status: 'pending', account: Orders.me(),
        history: [{ status: 'placed', at: now.toISOString() }]
      };
      list.unshift(order);
      return write(KEY_ORDERS, list) ? order : null;
    },
    setStatus: function (no, status, file) {
      var list = Orders.all(), hit = false;
      list.forEach(function (o) {
        if (o.no === no) { if (status === 'cancelled') o.prev_status = o.status; o.status = status; if (status === 'packed' && file) o.packed_photo = file; if (status === 'transporting' && file) o.lr_copy = file; o.history.push({ status: status, at: new Date().toISOString() }); hit = true; }
      });
      if (hit) write(KEY_ORDERS, list);
      return hit;
    },
    /* undo the last step (test mode); the online version is the `undo` action of admin-update */
    undo: function (no) {
      var list = Orders.all(), done = false, err = null;
      list.forEach(function (o) {
        if (o.no !== no) return;
        var old = o.status, at = new Date().toISOString();
        if (old === 'cancelled') o.status = o.prev_status || 'placed';
        else if (old === 'arrived') o.status = 'transporting';
        else if (old === 'transporting') { o.status = 'packed'; delete o.lr_copy; }
        else if (old === 'packed') { o.status = 'placed'; delete o.packed_photo; }
        else if (o.payment_status === 'verified' || o.payment_status === 'rejected') { o.payment_status = 'pending'; o.history.push({ status: 'undo_payment', at: at }); done = true; return; }
        else { err = 'There is nothing to undo.'; return; }
        o.history.push({ status: 'undo_' + old, at: at }); done = true;
      });
      if (done) write(KEY_ORDERS, list);
      return err ? { error: err } : done;
    },
    /* photo of a product: the one the admin uploaded, else the old prod_N.jpg file */
    productImg: function (p) {
      if (p && p.image_path && /^data:/.test(p.image_path)) return p.image_path;
      return 'assets/images/products/prod_' + (p ? p.pid : '') + '.jpg';
    },
    paid: function (o) { return !!o && o.payment_status === 'verified'; },
    /* position on the 5-step tracker */
    trackIndex: function (o) {
      if (o.status === 'arrived') return 4;
      if (o.status === 'transporting') return 3;
      if (o.status === 'packed') return 2;
      return Orders.paid(o) ? 1 : 0;
    },
    /* link for a stored packing photo / LR copy (test mode keeps the file itself in the order) */
    fileUrl: function (p) {
      if (!p) return '';
      return /^data:/.test(p) ? p : '';
    },
    setPayment: function (no, ps) {
      var list = Orders.all(), hit = false;
      list.forEach(function (o) {
        if (o.no === no) { o.payment_status = ps; o.history.push({ status: 'payment_' + ps, at: new Date().toISOString() }); hit = true; }
      });
      if (hit) write(KEY_ORDERS, list);
      return hit;
    },
    stageIndex: function (status) {
      for (var i = 0; i < STAGES.length; i++) if (STAGES[i].key === status) return i;
      return 0;
    },

    /* the printable bill (same layout as the sample bill: customer, order, product details, totals) */
    renderBillQr: renderBillQr,
    billHtml: function (o) {
      var c = o.customer || {};
      var addr = [c.name, c.addr, [c.city, c.district].filter(Boolean).join(', ') + (c.pin ? ' - ' + c.pin : ''), c.state]
        .filter(function (x) { return x && String(x).trim() !== ''; });
      var rows = o.items.map(function (it, i) {
        return '<tr><td class="c">' + (i + 1) + '</td><td class="c">' + esc(it.code) + '</td><td>' + esc(it.name) +
          '</td><td class="r">' + money(it.rate) + '</td><td class="r">' + it.qty + '</td><td class="r">' + money(it.amt) + '</td></tr>';
      }).join('');
      var items = o.items.reduce(function (s, it) { return s + it.qty; }, 0);
      return '' +
        '<div class="bill-top"><strong>Selvi Fireworks, Sivakasi</strong><span>NEED HELP? CALL: <a href="tel:' + CONTACT.phone.replace(/[^+\d]/g, '') + '">' + esc(CONTACT.phone) + '</a> [24 x 7]</span></div>' +
        '<div class="bill-two"><div><div class="bill-head">CUSTOMER DETAILS</div>' +
        '<div class="bill-body">' + addr.map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('') +
        (c.email ? '<div>' + esc(c.email) + '</div>' : '') + '<div>' + esc(c.mobile) + '</div></div></div>' +
        '<div><div class="bill-head">ORDER DETAILS</div>' +
        '<div class="bill-body"><table class="kv">' +
        '<tr><td>Bill / Order No</td><td><strong>' + esc(o.no) + '</strong></td></tr>' +
        '<tr><td>Order Date</td><td>' + dateStr(o.date) + '</td></tr>' +
        '<tr><td>No. of Products</td><td>' + o.items.length + '</td></tr>' +
        '<tr><td>No. of Items</td><td>' + items + '</td></tr>' +
        '<tr><td>Payment</td><td>By UPI</td></tr>' +
        '<tr><td>Net Amount</td><td>' + money(o.total) + '</td></tr></table></div></div></div>' +
        '<div class="bill-head">PRODUCT DETAILS</div>' +
        '<table class="bill-items"><thead><tr><th>Sl No</th><th>Code</th><th>Product</th><th>Rate per Unit</th><th>No. of Units</th><th>Amount</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<div class="bill-totals"><div><span>Total</span><span>' + money(o.subtotal) + '</span></div>' +
        '<div><span>ADD : PACKING @ ' + (o.subtotal > 0 ? (Math.round(o.packing / o.subtotal * 10000) / 100).toFixed(2) : '3.00') + ' %</span><span>' + money(o.packing) + '</span></div>' +
        '<div class="grand"><span>GRAND TOTAL</span><span>' + money(o.total) + '</span></div></div>' +
        payBlock(o) + '<p class="bill-eoe">E.&amp;O.E.</p>';
    }
  };

  /* ===== Orders live in this browser only (no server) ===== */
  Orders.remote = false;
  Orders.refMobile = function () { return ''; };

  /* place the order: resolves with the saved order (bill number etc.) */
  Orders.submit = function (pending, payment) {
    var o = Orders.create(pending, payment);
    return o ? Promise.resolve(o) : Promise.reject(new Error('Your browser storage is full, so the order could not be saved.'));
  };
  /* look an order up by bill number + mobile */
  Orders.fetch = function (no, mobile) { var o = Orders.find(no, mobile); return Promise.resolve(o && Orders.isMine(o) ? o : null); };
  /* the mobile number of the customer who is logged in now ('' when nobody is) */
  Orders.me = function () {
    var token = ''; try { token = localStorage.getItem('selvi-customer-token') || ''; } catch (e) {}
    if (!token) return '';
    var sess = read('selvi-local-sessions', {}), prof = read('selvi-customer', null);
    return digits((sess && sess[token]) || (prof && prof.mobile));
  };
  /* an order belongs to the account that booked it; older orders (no account saved) go by their mobile number */
  Orders.isMine = function (o) {
    var me = Orders.me();
    return !!(o && me && (o.account ? o.account === me : digits(o.customer && o.customer.mobile) === me));
  };
  /* the logged-in customer's orders */
  Orders.myOrders = function () { return Promise.resolve(Orders.all().filter(Orders.isMine)); };

  /* customer review of a delivered order (shown on the home page; the admin can hide it) */
  Orders.saveReview = function (no, review) {
    var list = Orders.all(), hit = false;
    list.forEach(function (o) { if (o.no === no && o.status === 'arrived') { o.review = review; hit = true; } });
    return hit && write(KEY_ORDERS, list);
  };
  Orders.setReviewHidden = function (no, hidden) {
    var list = Orders.all(), hit = false;
    list.forEach(function (o) { if (o.no === no && o.review) { o.review.hidden = !!hidden; hit = true; } });
    return hit && write(KEY_ORDERS, list);
  };

  w.SelviOrders = Orders;
})(window);
