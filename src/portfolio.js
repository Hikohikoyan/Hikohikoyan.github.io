(() => {
  // The downloadable site can be opened directly without a server.
  if (location.protocol === 'file:') {
    for (const a of document.links) {
      if (a.protocol === 'file:' && a.pathname.endsWith('/')) a.pathname += 'index.html';
    }
  }

  const film = document.querySelector('video[data-preview]');
  if (!film || !('IntersectionObserver' in window)) return;
  const card = film.closest('[data-wall-card]');
  const dialog = document.querySelector('dialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;

  // One silent pass per visit. The full-size film only plays on request.
  function update() {
    const active = visible && !document.hidden && !dialog?.open && !reduced.matches
      && !navigator.connection?.saveData && (!card || card.hasAttribute('data-wall-active'));
    if (!active) {
      film.pause();
    } else if (!film.ended) {
      if (!film.hasAttribute('src')) film.src = film.dataset.preview;
      film.play().catch(() => {});
    }
  }

  film.addEventListener('playing', () => film.setAttribute('data-playing', ''));
  film.addEventListener('ended', () => film.removeAttribute('data-playing'));
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
    update();
  }, { threshold: [0, 0.35] });
  observer.observe(film);
  if (card) new MutationObserver(update).observe(card, { attributeFilter: ['data-wall-active'] });
  if (dialog) new MutationObserver(update).observe(dialog, { attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', update);
  film.closest('a, .wall-film, .campaign')?.addEventListener('pointerenter', () => {
    if (film.ended) film.currentTime = 0;
    update();
  });
})();
