/* Pages that need a customer login (Book Now, Payment, View Orders).
   Accounts live in this browser. */
(function () {
  'use strict';
  var O = window.SelviOrders;
  if (!O) return;
  var token = ''; try { token = localStorage.getItem('selvi-customer-token') || ''; } catch (e) {}
  var next = location.pathname.split('/').pop() + location.search;
  var toLogin = function () { location.replace('login.html?next=' + encodeURIComponent(next)); };
  if (!token) { document.documentElement.style.visibility = 'hidden'; toLogin(); return; }
})();
