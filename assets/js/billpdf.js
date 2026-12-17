/* Download a bill sheet as a real PDF file (bill page and admin page share this). */
(function (w) {
  'use strict';
  /* find the last table-row line (light grey rule) in the lower part of this page slice; returns its y (canvas px) or 0 */
  function rowEnd(canvas, y, h) {
    var cx = canvas.getContext('2d'), x0 = Math.round(canvas.width * 0.55), n = Math.round(canvas.width * 0.3);
    var from = y + h - 14, to = Math.max(y + 80, y + h - 400);
    for (var r = from; r > to; r--) {
      var d = cx.getImageData(x0, r, n, 2).data, ok = 0, tot = 0;
      for (var i = 0; i < d.length; i += 4 * 6) { tot++; if (d[i] > 200 && d[i] < 240 && Math.abs(d[i] - d[i + 1]) < 6 && Math.abs(d[i] - d[i + 2]) < 6) ok++; }
      if (ok > tot * 0.9) return r + 12;
    }
    return 0;
  }
  /* the two PDF libraries are big, so they are fetched only when someone asks for a PDF (not on every page view) */
  function loadScript(src) {
    return new Promise(function (res) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = res; document.head.appendChild(s); });
  }
  function libs() {
    return Promise.all([w.html2canvas ? 0 : loadScript('assets/js/vendor/html2canvas.min.js'), w.jspdf ? 0 : loadScript('assets/js/vendor/jspdf.umd.min.js')]);
  }
  w.SelviBillPdf = {
    download: function (sheet, no, btn, fallback) {
      if (!w.html2canvas || !w.jspdf) {
        var self = this, label = btn ? btn.textContent : '';
        if (btn) { btn.disabled = true; btn.textContent = 'Preparing PDF\u2026'; }
        return libs().then(function () {
          if (btn) { btn.disabled = false; btn.textContent = label; }
          if (!w.html2canvas || !w.jspdf) { if (fallback) fallback(); return; }
          return self.download(sheet, no, btn, fallback);
        });
      }
      var old = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Preparing PDF\u2026'; }
      // work on an A4-width copy placed off screen, so the row positions we measure are the ones that get drawn
      var wrap = document.createElement('div');
      wrap.style.cssText = 'position:fixed;left:-12000px;top:0;width:794px;background:#fff;z-index:-1';
      var copy = sheet.cloneNode(true); copy.removeAttribute('id'); copy.hidden = false;
      copy.style.cssText = 'box-shadow:none;border-radius:0;max-width:none;width:794px;min-height:1123px;margin:0';
      var oc = sheet.querySelectorAll('canvas'), cc = copy.querySelectorAll('canvas');
      for (var i = 0; i < cc.length; i++) { if (!oc[i].offsetParent) continue; var im = document.createElement('img'); try { im.src = oc[i].toDataURL('image/png'); } catch (e) {} im.style.cssText = 'width:' + (oc[i].style.width || oc[i].width + 'px') + ';height:' + (oc[i].style.height || oc[i].height + 'px') + ';display:block'; cc[i].parentNode.replaceChild(im, cc[i]); }
      // html2canvas draws text a few pixels lower than the browser does: lift it so it does not touch the lines
      var fix = document.createElement('style');
      fix.textContent = '.bill-sheet .bill-head{padding:1px 8px 7px!important}.bill-items th{padding:0 5px 9px!important;line-height:1.2!important;vertical-align:middle}.bill-items td{padding:1px 5px 5px!important}.bill-sheet .bill-top{padding-bottom:10px!important}';
      wrap.appendChild(fix); wrap.appendChild(copy); document.body.appendChild(wrap);
      var imgsReady = Promise.all(Array.prototype.map.call(copy.querySelectorAll('img'), function (m) { return m.complete ? 0 : new Promise(function (r) { m.onload = m.onerror = r; }); }));
      return imgsReady.then(function () {
        return w.html2canvas(copy, { scale: 2, backgroundColor: '#ffffff', useCORS: true, windowWidth: 1000 });
      })
        .then(function (canvas) {
          var pdf = new w.jspdf.jsPDF({ unit: 'pt', format: 'a4' });
          var pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), m = 26;   // blank border on every page
          var width = pw - 2 * m, pageH = ph - 2 * m, scale = width / canvas.width, sliceH = Math.floor(pageH / scale), y = 0, first = true;
          var k = canvas.width / 794;   // canvas pixels per css pixel
          while (y < canvas.height) {
            var h = Math.min(sliceH, canvas.height - y);
            if (y + h < canvas.height) { var cut = rowEnd(canvas, y, h); if (cut) h = cut - y; }   // end the page after the last whole table row
            var part = document.createElement('canvas');
            part.width = canvas.width; part.height = h;
            var cx = part.getContext('2d'); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, part.width, h);
            cx.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
            if (!first) pdf.addPage();
            pdf.addImage(part.toDataURL('image/jpeg', 0.95), 'JPEG', m, m, width, h * scale);
            y += h; first = false;
          }
          pdf.save('Selvi-Fireworks-Bill-' + no + '.pdf');
        }).catch(function () { if (fallback) fallback(); })
        .then(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); })
        .then(function () { if (btn) { btn.disabled = false; btn.textContent = old; } });
    }
  };
})(window);
