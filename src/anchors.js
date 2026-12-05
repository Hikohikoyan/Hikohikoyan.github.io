(() => {
  const hash = location.hash;
  if (!hash) return;

  const anchor = document.getElementById(hash.slice(1));
  const navigation = performance.getEntriesByType('navigation')[0];
  if (!anchor || navigation?.type === 'back_forward') return;

  // WebKit can restore an earlier scroll position after reloading a fragment link.
  if (navigation?.type === 'reload' && history.scrollRestoration === 'auto') {
    history.scrollRestoration = 'manual';
    const listeners = new AbortController();
    function restoreNativeScrolling() {
      history.scrollRestoration = 'auto';
      listeners.abort();
    }
    for (const event of ['pointerdown', 'keydown', 'wheel', 'popstate', 'pagehide']) {
      window.addEventListener(event, restoreNativeScrolling, { signal: listeners.signal, passive: true });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    requestAnimationFrame(() => {
      if (location.hash !== hash) return;
      const slide = anchor.closest('.slide');
      const align = slide && slide.offsetHeight <= innerHeight + 4 ? slide : anchor;
      align.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }, { once: true });
})();
