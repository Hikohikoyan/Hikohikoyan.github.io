(() => {
  const slides = [...document.querySelectorAll('.slide')];
  if (!slides.length) return;

  const previous = document.querySelector('[data-slide-prev]');
  const next = document.querySelector('[data-slide-next]');
  const counter = document.querySelector('[data-slide-count]');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let frame = 0;

  function activeIndex() {
    const readingLine = innerHeight * .42;
    const current = slides.findIndex(slide => {
      const { top, bottom } = slide.getBoundingClientRect();
      return top <= readingLine && bottom > readingLine;
    });
    return current === -1 ? 0 : current;
  }

  function syncControls() {
    frame = 0;
    const index = activeIndex();
    previous?.setAttribute('aria-disabled', String(index === 0));
    next?.setAttribute('aria-disabled', String(index === slides.length - 1));
    if (counter) {
      const total = String(slides.length).padStart(2, '0');
      counter.textContent = `${String(index + 1).padStart(2, '0')} / ${total}`;
    }
  }

  function queueControls() {
    if (!frame) frame = requestAnimationFrame(syncControls);
  }

  function move(direction) {
    const target = slides[activeIndex() + direction];
    if (!target) return;
    target.scrollIntoView({ block: 'start', behavior: motion.matches ? 'smooth' : 'instant' });
  }

  previous?.addEventListener('click', () => move(-1));
  next?.addEventListener('click', () => move(1));
  for (const control of [previous, next, counter]) {
    if (control) control.hidden = false;
  }

  window.addEventListener('resize', queueControls, { passive: true });
  window.addEventListener('scroll', queueControls, { passive: true });
  syncControls();
})();
