(() => {
  'use strict';
  // Keep old shared links useful after moving the archive off the homepage.
  function redirectLegacy() {
    if (document.body.dataset.page !== 'home') return false;
    let hash;
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch { hash = ''; }
    if (/^episode-\d+(?:\.\d+)?$/.test(hash) || ['discover', 'archive', 'numbers'].includes(hash)) {
      const destination = new URL(location.protocol === 'file:' ? 'archive/index.html' : 'archive/', location.href);
      destination.search = location.search;
      destination.hash = location.hash;
      location.replace(destination.href);
      return true;
    }
    return false;
  }
  if (redirectLegacy()) return;
  window.addEventListener('hashchange', redirectLegacy);
  // Explicit filenames keep both pages usable when opened directly from disk.
  if (location.protocol === 'file:') {
    document.querySelectorAll('a[href]').forEach(anchor => {
      const url = new URL(anchor.getAttribute('href'), location.href);
      if (url.protocol === 'file:' && url.pathname.endsWith('/')) {
        url.pathname += 'index.html';
        anchor.href = url.href;
      }
    });
  }
})();
