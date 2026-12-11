/* Site-styled question popup (replaces the plain browser confirm box).
   SelviDialog.ask({ icon, title, text, ok, cancel }) -> Promise<true|false> */
(function (w) {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function ask(o) {
    o = o || {};
    return new Promise(function (done) {
      var prev = document.activeElement;
      var back = document.createElement('div');
      back.className = 'sd-back';
      back.innerHTML = '<div class="sd-box" role="alertdialog" aria-modal="true" aria-labelledby="sd-title" aria-describedby="sd-text">' +
        '<div class="sd-icon" aria-hidden="true">' + (o.icon || '?') + '</div>' +
        '<h3 class="sd-title" id="sd-title">' + esc(o.title || 'Are you sure?') + '</h3>' +
        '<p class="sd-text" id="sd-text">' + esc(o.text || '') + '</p>' +
        '<div class="sd-btns"><button type="button" class="sd-cancel">' + esc(o.cancel || 'Cancel') + '</button>' +
        '<button type="button" class="sd-ok">' + esc(o.ok || 'OK') + '</button></div></div>';
      document.body.appendChild(back);
      document.body.classList.add('sd-open');
      var okb = back.querySelector('.sd-ok'), nob = back.querySelector('.sd-cancel');
      var finish = function (v) {
        document.removeEventListener('keydown', onKey, true);
        back.remove(); document.body.classList.remove('sd-open');
        if (prev && prev.focus) { try { prev.focus(); } catch (e) {} }
        done(v);
      };
      var onKey = function (e) {
        if (e.key === 'Escape') { e.preventDefault(); finish(false); }
        else if (e.key === 'Tab') {   // keep the focus inside the popup
          e.preventDefault(); (document.activeElement === okb ? nob : okb).focus();
        }
      };
      document.addEventListener('keydown', onKey, true);
      okb.addEventListener('click', function () { finish(true); });
      nob.addEventListener('click', function () { finish(false); });
      back.addEventListener('mousedown', function (e) { if (e.target === back) finish(false); });
      okb.focus();
    });
  }
  /* open a photo / PDF inside the site (full-screen viewer) instead of a new browser tab */
  function toBlobUrl(u) {
    var m = /^data:([^;,]+)(;base64)?,(.*)$/.exec(u);
    if (!m) return u;
    try {
      var bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return URL.createObjectURL(new Blob([arr], { type: m[1] }));
    } catch (e) { return u; }
  }
  function view(o) {
    var url = o.url, pdf = !!o.pdf, shown = pdf ? toBlobUrl(url) : url;
    var back = document.createElement('div');
    back.className = 'sv-back';
    back.innerHTML = '<div class="sv-box" role="dialog" aria-modal="true" aria-label="' + esc(o.title || 'Preview') + '">' +
      '<div class="sv-bar"><strong>' + esc(o.title || 'Preview') + '</strong><span>' +
      '<button type="button" class="sv-dl sv-print">Print</button><a class="sv-dl" href="' + esc(shown) + '" download="' + esc(o.filename || (pdf ? 'document.pdf' : 'photo.jpg')) + '">Download</a>' +
      '<button type="button" class="sv-x" aria-label="Close">&times;</button></span></div>' +
      '<div class="sv-body">' + (pdf ? '<iframe title="' + esc(o.title || 'PDF') + '" src="' + esc(shown) + '#toolbar=0&navpanes=0&scrollbar=0&view=FitH"></iframe>' : '<img alt="' + esc(o.title || 'Photo') + '" src="' + esc(shown) + '">') + '</div></div>';
    document.body.appendChild(back); document.body.classList.add('sd-open');
    var close = function () { document.removeEventListener('keydown', onKey, true); back.remove(); document.body.classList.remove('sd-open'); if (shown !== url) { try { URL.revokeObjectURL(shown); } catch (e) {} } };
    var onKey = function (e) { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    document.addEventListener('keydown', onKey, true);
    back.querySelector('.sv-x').addEventListener('click', close);
    back.querySelector('.sv-print').addEventListener('click', function () {
      // the print page opens in a NEW tab, so this page stays exactly as it is
      try {
        sessionStorage.setItem('selvi-print-file', JSON.stringify({ url: url, pdf: pdf, title: o.title || 'Print', auto: true, back: location.pathname.replace(/^\//, '') + location.search + location.hash }));
        var tab = window.open('printfile.html', '_blank');
        if (!tab) {   // pop-up blocked: use this tab and remember the scroll position for the way back
          sessionStorage.setItem('selvi-return-y', JSON.stringify({ path: location.pathname, y: window.pageYOffset || 0 }));
          location.href = 'printfile.html';
        }
      } catch (e) { window.open(shown, '_blank'); }
    });
    back.addEventListener('mousedown', function (e) { if (e.target === back) close(); });
    back.querySelector('.sv-x').focus();
  }
  // any link written as <a data-view="address" data-kind="pdf|img" data-title="..."> opens in the viewer
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-view]');
    if (!a) return;
    e.preventDefault();
    view({ url: a.getAttribute('data-view'), pdf: a.getAttribute('data-kind') === 'pdf', title: a.getAttribute('data-title') });
  });
  // coming back from the print page: put the page where the person left it
  (function () {
    var r = null; try { r = JSON.parse(sessionStorage.getItem('selvi-return-y') || 'null'); sessionStorage.removeItem('selvi-return-y'); } catch (e) {}
    if (!r || r.path !== location.pathname || !r.y) return;
    [300, 900, 1800].forEach(function (t) { setTimeout(function () { window.scrollTo(0, r.y); }, t); });
  })();
  w.SelviDialog = { ask: ask, view: view };
})(window);
