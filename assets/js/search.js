/* Header search box. On Products and Book Now it filters the list while you type;
   on other pages it opens the Products page with the search word (products.html?q=word). */
(function () {
  'use strict';
  var form = document.querySelector('.nav-search'); if (!form) return;
  var input = form.querySelector('input');
  var onProducts = !!document.getElementById('products-grid'), onBook = !!document.getElementById('price-list');
  if (!onProducts && !onBook) return;   // other pages: the form simply submits to products.html

  var note = document.createElement('p');
  note.className = 'sq-note'; note.hidden = true; note.textContent = 'No products match your search.';
  var host = document.getElementById('products-grid') || document.getElementById('price-list');
  host.parentNode.insertBefore(note, host);

  function run() {
    var q = input.value.trim().toLowerCase(), shown = 0;
    if (onProducts) {
      document.querySelectorAll('#products-grid .product-card').forEach(function (c) {
        var hit = !q || c.textContent.toLowerCase().indexOf(q) > -1;
        c.classList.toggle('sq-hide', !hit); if (hit) shown++;
      });
    } else {
      document.querySelectorAll('#price-list .price-section').forEach(function (sec) {
        var any = 0;
        sec.querySelectorAll('tbody tr').forEach(function (tr) {
          var hit = !q || tr.textContent.toLowerCase().indexOf(q) > -1;
          tr.classList.toggle('sq-hide', !hit); if (hit) any++;
        });
        sec.classList.toggle('sq-hide', !any); shown += any;
      });
    }
    note.hidden = !q || shown > 0;
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
  input.addEventListener('input', run);
  var q0 = new URLSearchParams(location.search).get('q');
  if (q0) { input.value = q0; setTimeout(run, 400); setTimeout(run, 1500); }
})();
