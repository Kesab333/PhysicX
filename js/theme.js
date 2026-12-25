/* Runs in <head>, before the page is drawn: no flash of the wrong theme, and no framing by other sites. */
(function () {
  // Another site must never show PhysicX pages inside a frame (clickjacking). The server also sends
  // frame-ancestors 'none'; this covers static hosting, where pages cannot set headers.
  if (window.top !== window.self) {
    document.documentElement.style.visibility = 'hidden';
    try { window.top.location.replace(window.self.location.href); } catch (_) { /* the page stays hidden */ }
    return;
  }
  // Only the site's own switch picks the theme (as in the app). Light until a visitor chooses.
  let theme = 'light';
  try { if (localStorage.getItem('physicx.site.theme') === 'dark') theme = 'dark'; } catch (_) { /* storage blocked */ }
  document.documentElement.setAttribute('data-theme', theme);
})();
