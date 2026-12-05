(() => {
  const rail = document.querySelector('.reading-rail');
  if (!rail || !('IntersectionObserver' in window)) return;

  const sections = new Map();
  const counts = new Map();
  for (const slide of document.querySelectorAll('main .slide')) {
    const heading = slide.querySelector('h1') ||
      document.getElementById(slide.getAttribute('aria-labelledby')) ||
      slide.querySelector('h2');
    const label = (heading?.textContent || slide.getAttribute('aria-label') || '').trim();
    if (!label) continue;
    const segment = document.createElement('span');
    segment.className = 'reading-rail__segment';
    sections.set(slide, { label, segment });
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  if (sections.size < 2) return;

  const occurrences = new Map();
  const segments = document.createDocumentFragment();
  for (const { label, segment } of sections.values()) {
    const index = (occurrences.get(label) || 0) + 1;
    occurrences.set(label, index);
    const total = counts.get(label);
    segment.dataset.railLabel = total > 1 ? `${label} · ${index}/${total}` : label;
    segments.append(segment);
  }
  rail.style.setProperty('--rail-segments', sections.size);
  rail.append(segments);

  const desktop = window.matchMedia('(min-width: 1000px)');
  const visible = new Set();
  let active;
  let frame = 0;

  function update() {
    frame = 0;
    const horizontal = document.documentElement.hasAttribute('data-axis-active');
    const viewport = horizontal ? window.innerWidth : window.innerHeight;
    const readingLine = viewport * .42; // Match the slide controls' reading point.
    let current;
    let bestCoverage = 0;

    for (const slide of visible) {
      const rect = slide.getBoundingClientRect();
      const start = horizontal ? rect.left : rect.top;
      const stop = horizontal ? rect.right : rect.bottom;
      const size = horizontal ? rect.width : rect.height;
      if (!size) continue;
      const overlap = Math.min(stop, viewport) - Math.max(start, 0);
      // Taller chapters can occupy the whole viewport without reaching 40%
      // of their own height. Measure against what could be visible.
      const coverage = overlap / Math.min(size, viewport);
      if (coverage < .4) continue;
      if (start <= readingLine && stop > readingLine) {
        current = slide;
        break;
      }
      if (coverage > bestCoverage) {
        current = slide;
        bestCoverage = coverage;
      }
    }
    if (current === active) return;

    sections.get(active)?.segment.removeAttribute('data-active');
    sections.get(current)?.segment.setAttribute('data-active', '');
    active = current;
  }

  function queueUpdate() {
    if (desktop.matches && !frame) frame = requestAnimationFrame(update);
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    queueUpdate();
  }, { threshold: [0, .4] });

  function syncViewport() {
    if (desktop.matches) {
      for (const slide of sections.keys()) observer.observe(slide);
    } else {
      observer.disconnect();
      visible.clear();
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  desktop.addEventListener('change', syncViewport);
  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate);
  syncViewport();
})();
