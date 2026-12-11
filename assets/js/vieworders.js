/* View Orders page: find an order, show dispatch progress (Packed -> Transporting -> Arrived), open the bill. */
(function () {
  'use strict';
  var O = window.SelviOrders;
  var list = document.getElementById('orders-list');
  if (!list) return;
  var params = new URLSearchParams(location.search);
  var target = (params.get('order') || '').toUpperCase();
  var isNew = params.get('new') === '1';
  var staff = params.get('staff') === '1' && !O.remote;   // test buttons exist only without a server
  var shown = null;            // order opened by a manual search (may not be in the device list)

  function tracker(o) {
    var at = O.trackIndex(o);
    var steps = O.TRACK.map(function (s, i) {
      var cls = i < at ? 'done' : i === at ? 'now' : '';
      var when = '';
      (o.history || []).forEach(function (h) { if (h.status === s.key || (s.key === 'paid' && h.status === 'payment_verified')) when = O.dateStr(h.at); });
      return '<li class="trk-step ' + cls + '"><span class="trk-dot">' + (i <= at ? s.icon : '') + '</span>' +
        '<span class="trk-label">' + s.label + '</span><span class="trk-when">' + (i <= at ? when : '') + '</span></li>';
    }).join('');
    var cur = O.TRACK[at];
    var pct = Math.round(at / (O.TRACK.length - 1) * 100);
    return '<ol class="trk" style="--p:' + pct + '%">' + steps + '</ol>' +
      '<p class="trk-note ' + (o.status === 'arrived' ? 'ok' : '') + '">' + cur.icon + ' ' + O.esc(cur.note) +
      (o.status === 'arrived' ? ' <strong>You will receive a call on ' + O.esc(o.customer.mobile) + '.</strong>' : '') + '</p>';
  }

  function card(o) {
    var items = o.items.reduce(function (s, it) { return s + it.qty; }, 0);
    var stage = O.TRACK[O.trackIndex(o)];
    var detailRows = o.items.map(function (it) {
      return '<tr><td>' + O.esc(it.name) + '</td><td class="r">' + it.qty + '</td><td class="r">' + O.money(it.amt) + '</td></tr>';
    }).join('');
    var photo = O.fileUrl(o.packed_photo), lr = O.fileUrl(o.lr_copy);
    var isPdf = function (u) { return /^data:application\/pdf/.test(u) || /\.pdf($|\?)/i.test(u); };
    var fileTile = function (title, u, alt) {   // opens in the site's own viewer (dialog.js)
      return '<div class="ord-file"><span class="ord-file-t">' + title + '</span>' +
        (isPdf(u) ? '<a class="btn btn-outline btn-sm" href="' + u + '" data-view="' + u + '" data-kind="pdf" data-title="' + title.replace(/<[^>]*>|&#\d+;/g, '').trim() + ' - ' + O.esc(o.no) + '">Open PDF</a>'
                  : '<a href="' + u + '" data-view="' + u + '" data-kind="img" data-title="' + title.replace(/<[^>]*>|&#\d+;/g, '').trim() + ' - ' + O.esc(o.no) + '" title="Tap to enlarge"><img src="' + u + '" alt="' + alt + '"></a>') + '</div>';
    };
    var shot = (photo || lr) ? '<div class="ord-files">' + (photo ? fileTile('&#128247; Packing photo', photo, 'Packing photo for ' + O.esc(o.no)) : '') +
      (lr ? fileTile('&#128196; LR copy (transport receipt)', lr, 'LR copy for ' + O.esc(o.no)) : '') + '</div>' : '';
    var staffRow = staff
      ? '<div class="ord-staff"><span>Staff test controls:</span>' + O.STAGES.map(function (s) {
          return '<button type="button" data-set="' + s.key + '" data-no="' + O.esc(o.no) + '"' + (s.key === o.status ? ' class="on"' : '') + '>' + s.label + '</button>';
        }).join('') + '</div>' : '';
    return '<article class="ord-card' + (o.no === target ? ' hl' : '') + '" id="o-' + O.esc(o.no) + '">' +
      '<header class="ord-head"><div><div class="ord-no">' + O.esc(o.no) + '</div><div class="ord-meta">' + O.dateStr(o.date) + ' &middot; ' +
      o.items.length + ' product' + (o.items.length === 1 ? '' : 's') + ' &middot; ' + items + ' items</div></div>' +
      '<div class="ord-right"><span class="chip st-' + o.status + '">' + stage.icon + ' ' + stage.label + '</span><div class="ord-total">' + O.money(o.total) + '</div></div></header>' +
      tracker(o) + reviewBox(o) + shot +
      '<details class="ord-more"><summary>Items ordered</summary><table><tbody>' + detailRows + '</tbody></table></details>' +
      '<div class="ord-actions"><a class="btn btn-primary btn-sm" href="bill.html?no=' + encodeURIComponent(o.no) + '">' + (O.paid(o) ? 'View bill' : 'View bill &amp; pay') + '</a>' +
      '<a class="btn btn-outline btn-sm" href="bill.html?no=' + encodeURIComponent(o.no) + '&pdf=1">Download PDF</a></div>' + staffRow + '</article>';
  }

  /* ---------- review (only after the order reached "Arrive soon") ---------- */
  var drafts = {};   // what the customer has typed, kept while the list refreshes
  var photoThumb = function (u, title) { return /^data:image\//.test(u || '') ? '<a class="rev-thumb" href="#" data-view="' + u + '" data-kind="img" data-title="' + title + '"><img src="' + u + '" alt="' + title + '"></a>' : ''; };
  var starText = function (n) { return '★★★★★'.slice(0, n) + '<span class="stars-off">' + '★★★★★'.slice(n) + '</span>'; };
  function reviewBox(o) {
    if (o.status !== 'arrived') return '';
    var no = O.esc(o.no), d = drafts[o.no];
    if (!d) {
      if (o.review) return '<div class="rev-box rev-done"><strong>Your review</strong><div class="rev-stars-view">' + starText(o.review.stars) + '</div><p>' + O.esc(o.review.text) + '</p>' + photoThumb(o.review.photo, 'My review photo') +
        '<small>Thank you, ' + O.esc(o.review.name) + '!</small> <button type="button" class="rev-link" data-rev-open="' + no + '">Edit review</button></div>';
      return '<div class="rev-box rev-ask"><span>Received your package? Tell us how it was.</span><button type="button" class="btn btn-primary btn-sm" data-rev-open="' + no + '">&#11088; I received it, write a review</button></div>';
    }
    var stars = [1, 2, 3, 4, 5].map(function (i) { return '<button type="button" class="rev-star' + (i <= d.stars ? ' on' : '') + '" data-star="' + i + '" aria-label="' + i + ' star' + (i > 1 ? 's' : '') + '" aria-pressed="' + (i === d.stars) + '">&#9733;</button>'; }).join('');
    return '<form class="rev-box rev-form" data-rev-form="' + no + '" novalidate><strong>Rate your order</strong><div class="rev-stars">' + stars + '</div>' +
      '<label>Your review<textarea name="text" rows="3" maxlength="500" placeholder="How were the crackers, packing and delivery?">' + O.esc(d.text) + '</textarea></label>' +
      '<div class="rev-photo-field"><span>Add a photo <em>(optional)</em></span>' +
      (d.photo ? '<div class="rev-preview"><img src="' + d.photo + '" alt="Your photo"><button type="button" class="rev-link" data-photo-remove="' + no + '">Remove photo</button></div>' : '') +
      '<div class="rev-btns"><label class="rev-pick rev-cam">&#128247; Take photo<input type="file" accept="image/*" capture="environment" data-photo="' + no + '"></label>' +
      '<label class="rev-pick"><span class="on-phone">&#128444; Choose from gallery</span><span class="on-desk">&#128193; Choose from files</span><input type="file" accept="image/*" data-photo="' + no + '"></label></div></div>' +
      '<div class="rev-two"><label>Your name<input name="name" type="text" maxlength="60" value="' + O.esc(d.name) + '"></label>' +
      '<label>City<input name="city" type="text" maxlength="60" value="' + O.esc(d.city) + '"></label></div>' +
      '<p class="rev-msg" hidden></p><div class="rev-btns"><button type="submit" class="btn btn-primary btn-sm">Submit review</button>' +
      '<button type="button" class="btn btn-outline btn-sm" data-rev-cancel="' + no + '">Cancel</button></div>' +
      '<small>Your name, city, review and photo may be shown on our home page.</small></form>';
  }

  /* make a phone photo small before saving it (about 900 px JPEG) */
  function shrinkPhoto(file) {
    return new Promise(function (ok, bad) {
      if (!/^image\//.test(file.type)) return bad(new Error('Please choose a photo.'));
      var r = new FileReader();
      r.onerror = function () { bad(new Error('Could not read that photo.')); };
      r.onload = function () {
        var img = new Image();
        img.onerror = function () { bad(new Error('Could not read that photo. Please try another one.')); };
        img.onload = function () {
          var sc = Math.min(1, 900 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(img.width * sc)); cv.height = Math.max(1, Math.round(img.height * sc));
          var cx = cv.getContext('2d'); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
          ok(cv.toDataURL('image/jpeg', 0.72));
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  var cache = [], extra = [];   // extra = orders found with the search box
  function render() {
    var all = cache.slice();
    extra.concat(shown ? [shown] : []).reverse().forEach(function (x) { if (!all.some(function (o) { return o.no === x.no; })) all.unshift(x); });
    list.innerHTML = all.length ? all.map(card).join('') : '';
    document.getElementById('orders-empty').hidden = all.length > 0;
    document.getElementById('orders-title').hidden = all.length === 0;
  }
  var lastSig = '';
  function reload() {
    return O.myOrders().then(function (l) {
      var sig = JSON.stringify(l) + JSON.stringify(shown || '') + JSON.stringify(extra);
      if (sig === lastSig) return;   // nothing changed: keep the page (and any open "Items ordered") as it is
      lastSig = sig; cache = l; render();
    });
  }

  if (isNew && target) {
    document.getElementById('new-banner').hidden = false;
    document.getElementById('new-no').textContent = target;
  }

  document.getElementById('find-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var no = document.getElementById('f-no').value.trim().toUpperCase();
    var mob = document.getElementById('f-mobile').value;
    var msg = document.getElementById('find-msg');
    var btn = this.querySelector('button[type=submit]');
    msg.hidden = true;
    if (!no && !String(mob).replace(/\D/g, '')) { msg.textContent = 'Please enter your bill number or your mobile number.'; msg.hidden = false; return; }
    if (!no || !String(mob).replace(/\D/g, '')) {   // only one of them: look through the orders this device / account can see
      var d = function (x) { return String(x || '').replace(/\D/g, '').slice(-10); };
      btn.disabled = true;
      O.myOrders().then(function (l) {
        btn.disabled = false;
        var hit = l.filter(function (o) { return no ? o.no === no : d(o.customer.mobile) === d(mob); });
        if (!hit.length) { msg.textContent = 'We could not find an order with that ' + (no ? 'bill number' : 'mobile number') + (O.remote ? '. Please log in, or enter both the bill number and the mobile number' : ' on this device') + '. You can also call us on ' + O.CONTACT.phone + '.'; msg.hidden = false; return; }
        extra = hit; shown = hit[0]; target = hit[0].no; render();
        var el = document.getElementById('o-' + hit[0].no); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, function () { btn.disabled = false; msg.textContent = 'Something went wrong. Please try again.'; msg.hidden = false; });
      return;
    }
    btn.disabled = true;
    O.fetch(no, mob).then(function (o) {
      btn.disabled = false;
      if (!o) {
        msg.textContent = 'We could not find an order with that bill number and mobile number' + (O.remote ? '' : ' on this device') + '. Please check them, or call us on ' + O.CONTACT.phone + '.';
        msg.hidden = false; return;
      }
      target = o.no; shown = o; render();
      var el = document.getElementById('o-' + o.no); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, function (err) {
      btn.disabled = false;
      msg.textContent = err && err.message ? err.message : 'Something went wrong. Please try again.';
      msg.hidden = false;
    });
  });

  list.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-set]');
    if (!b) return;
    O.setStatus(b.getAttribute('data-no'), b.getAttribute('data-set'));
    if (shown && shown.no === b.getAttribute('data-no')) shown = O.get(shown.no);
    reload();
  });

  list.addEventListener('click', function (e) {
    var open = e.target.closest('[data-rev-open]'), cancel = e.target.closest('[data-rev-cancel]'), star = e.target.closest('[data-star]');
    if (open) {
      var no = open.getAttribute('data-rev-open'), o = O.get(no); if (!o) return;
      var r = o.review || {}, c = o.customer || {};
      drafts[no] = { stars: r.stars || 0, text: r.text || '', name: r.name || c.name || '', city: r.city || c.city || '', photo: r.photo || '' };
      render();
    } else if (cancel) { delete drafts[cancel.getAttribute('data-rev-cancel')]; render(); }
    else if (star) {
      var f = star.closest('[data-rev-form]'), n = +star.getAttribute('data-star');
      drafts[f.getAttribute('data-rev-form')].stars = n; f.querySelector('.rev-msg').hidden = true;
      f.querySelectorAll('[data-star]').forEach(function (b) { var i = +b.getAttribute('data-star'); b.classList.toggle('on', i <= n); b.setAttribute('aria-pressed', i === n); });
    }
  });
  list.addEventListener('change', function (e) {
    var no = e.target.getAttribute && e.target.getAttribute('data-photo'), file = no && e.target.files && e.target.files[0];
    if (!file || !drafts[no]) return;
    shrinkPhoto(file).then(function (url) { if (drafts[no]) { drafts[no].photo = url; render(); } },
      function (err) { var m = list.querySelector('[data-rev-form="' + no + '"] .rev-msg'); if (m) { m.textContent = err.message; m.hidden = false; } });
  });
  list.addEventListener('click', function (e) {
    var rm = e.target.closest('[data-photo-remove]'); if (!rm) return;
    var no = rm.getAttribute('data-photo-remove'); if (drafts[no]) { drafts[no].photo = ''; render(); }
  });
  list.addEventListener('input', function (e) {
    var f = e.target.closest('[data-rev-form]'); if (f && e.target.name && e.target.type !== 'file') drafts[f.getAttribute('data-rev-form')][e.target.name] = e.target.value;
  });
  list.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-rev-form]'); if (!f) return;
    e.preventDefault();
    var no = f.getAttribute('data-rev-form'), d = drafts[no], msg = f.querySelector('.rev-msg');
    var say = function (t) { msg.textContent = t; msg.hidden = false; };
    if (!d.stars) return say('Please tap a star to rate your order.');
    if (d.text.trim().length < 5) return say('Please write a few words about your order.');
    if (d.name.trim().length < 2) return say('Please enter your name.');
    if (!O.saveReview(no, { stars: d.stars, text: d.text.trim(), name: d.name.trim(), city: d.city.trim(), photo: d.photo || '', at: new Date().toISOString() })) return say(d.photo ? 'Sorry, the photo could not be saved (storage is full). Remove the photo and try again.' : 'Sorry, the review could not be saved.');
    delete drafts[no];
    if (shown && shown.no === no) shown = O.get(no);
    extra = extra.map(function (x) { return x.no === no ? O.get(no) : x; });
    lastSig = ''; reload();
  });

  /* live updates: when the admin changes a status the page refreshes by itself (no reload needed) */
  function refreshLive() {
    var again = shown && O.remote ? O.fetch(shown.no, shown.customer.mobile).then(function (o) { if (o) shown = o; }, function () {}) : Promise.resolve();
    if (shown && !O.remote) shown = O.get(shown.no) || shown;
    return again.then(reload).catch(function () {});
  }
  window.addEventListener('storage', function (e) { if (e.key === 'selvi-orders') refreshLive(); });     // test mode: admin in another tab
  setInterval(function () { if (!document.hidden) refreshLive(); }, 4000);                                 // online mode: check every 8 seconds
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refreshLive(); });
  window.addEventListener('focus', refreshLive); window.addEventListener('pageshow', refreshLive);

  reload().then(function () {
    if (target) { var el = document.getElementById('o-' + target); if (el) setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 300); }
  });
})();
