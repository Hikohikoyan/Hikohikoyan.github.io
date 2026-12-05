(() => {
  const interval = 5500;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  for (const gallery of document.querySelectorAll('[data-article-gallery]')) {
    const frames = [...gallery.querySelectorAll('[data-gallery-frame]')];
    const controls = gallery.querySelector('[data-gallery-controls]');
    const previous = controls?.querySelector('[data-gallery-prev]');
    const next = controls?.querySelector('[data-gallery-next]');
    const toggle = controls?.querySelector('[data-gallery-toggle]');
    const count = controls?.querySelector('[data-gallery-count]');
    if (frames.length < 2 || !previous || !next || !toggle || !count) continue;

    const status = document.createElement('span');
    status.className = 'article-gallery-status';
    status.setAttribute('role', 'status');
    controls.append(status);

    let index = 0;
    let timer = 0;
    let visible = !('IntersectionObserver' in window);
    let paused = false;
    let hovered = false;
    let explicitlyPlaying = false;

    function show(indexToShow, announce = false) {
      index = (indexToShow + frames.length) % frames.length;
      frames.forEach((frame, frameIndex) => {
        const active = frameIndex === index;
        frame.setAttribute('aria-hidden', String(!active));
        frame.inert = !active;
      });
      count.textContent = `${index + 1} / ${frames.length}`;
      if (announce) {
        const alternative = frames[index].querySelector('img')?.alt;
        status.textContent = [count.textContent, alternative].filter(Boolean).join(' · ');
      }
    }

    function schedule() {
      clearTimeout(timer);
      toggle.hidden = reduced.matches;
      toggle.textContent = paused ? toggle.dataset.play : toggle.dataset.pause;
      const engaged = hovered || gallery.matches(':focus-within');
      if (paused || reduced.matches || document.hidden || !visible || (engaged && !explicitlyPlaying)) return;
      timer = setTimeout(() => {
        show(index + 1);
        schedule();
      }, interval);
    }

    function step(direction) {
      explicitlyPlaying = false;
      show(index + direction, true);
      schedule();
    }

    previous.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    toggle.addEventListener('click', () => {
      paused = !paused;
      explicitlyPlaying = !paused;
      schedule();
    });
    gallery.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      hovered = true;
      explicitlyPlaying = false;
      schedule();
    });
    gallery.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      hovered = false;
      schedule();
    });
    gallery.addEventListener('focusin', event => {
      if (!gallery.contains(event.relatedTarget)) explicitlyPlaying = false;
      schedule();
    });
    gallery.addEventListener('focusout', () => queueMicrotask(schedule));
    reduced.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= .4;
        schedule();
      }, { threshold: .4 }).observe(gallery);
    }

    show(0);
    gallery.setAttribute('data-gallery-ready', '');
    controls.hidden = false;
    schedule();
  }
})();
