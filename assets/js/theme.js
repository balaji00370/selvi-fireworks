/* The site runs in light mode only. This keeps every page on the light theme. */
(function () {
  document.documentElement.setAttribute('data-theme', 'light');
  try { localStorage.removeItem('selvi-theme'); } catch (e) {}
})();
