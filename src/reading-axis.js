(() => {
  const root = document.documentElement;
  if (!document.body.hasAttribute('data-reading-axis')) return;

  const desktop = matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('main .slide, main .note-entry > .guestbook, footer.case-footer')];
  const previous = document.querySelector('[data-slide-prev]');
  const next = document.querySelector('[data-slide-next]');
  const counter = document.querySelector('[data-slide-count]');
  const textColumns = [...document.querySelectorAll(
    '.case-reading > .case-prose:not(:has(.photo-optics)), .cv-sheet, .blog-year > ul, .guestbook > .guestbook-inner'
  )].map(columns => ({ columns, pane: columns.parentElement }));
  for (const { columns } of textColumns) columns.setAttribute('data-axis-columns', '');

  let layoutFrame = 0;
  let controlsFrame = 0;
  let positions = [];

  function limit() {
    return Math.max(0, document.scrollingElement.scrollWidth - document.scrollingElement.clientWidth);
  }

  function measure() {
    layoutFrame = 0;
    if (desktop.matches) {
      // A fixed-height multi-column box exposes its continuation columns in scrollWidth.
      // Its parent reserves that width so the next chapter follows the final column.
      const widths = textColumns.map(({ columns, pane }) => {
        if (!columns.offsetWidth) return null;
        const style = getComputedStyle(pane);
        return Math.ceil(columns.scrollWidth + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + 1);
      });
      textColumns.forEach(({ pane }, index) => {
        if (widths[index] !== null) pane.style.setProperty('--axis-measured', `${widths[index]}px`);
      });

      const max = limit();
      const points = [];
      for (const section of sections) {
        const start = Math.round(scrollX + section.getBoundingClientRect().left);
        const columns = section.querySelector('[data-axis-columns]');
        points.push(Math.min(max, start));
        if (!columns?.offsetWidth) continue;
        const step = columns.clientWidth + parseFloat(getComputedStyle(columns).columnGap);
        for (let offset = step; offset + 1 < columns.scrollWidth; offset += step) {
          points.push(Math.min(max, start + offset));
        }
      }
      positions = [...new Set(points)].sort((a, b) => a - b);
    }
    syncControls();
  }

  function queueLayout() {
    if (!layoutFrame) layoutFrame = requestAnimationFrame(measure);
  }

  function updateMode() {
    root.toggleAttribute('data-axis-active', desktop.matches);
    if (previous) previous.textContent = desktop.matches ? '←' : '↑';
    if (next) next.textContent = desktop.matches ? '→' : '↓';
    measure();
  }

  function activeIndex() {
    if (desktop.matches) {
      const position = scrollX + Math.min(60, innerWidth * .13);
      return Math.max(0, positions.findLastIndex(start => start <= position));
    }
    const readingLine = innerHeight * .42;
    const current = sections.findIndex(slide => {
      const { top, bottom } = slide.getBoundingClientRect();
      return top <= readingLine && bottom > readingLine;
    });
    return Math.max(0, current);
  }

  function syncControls() {
    controlsFrame = 0;
    if (!previous || !next || !counter || !sections.length) return;
    const size = desktop.matches ? positions.length : sections.length;
    const index = activeIndex();
    previous.setAttribute('aria-disabled', String(index <= 0));
    next.setAttribute('aria-disabled', String(index >= size - 1));
    counter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(size).padStart(2, '0')}`;
  }

  function move(direction) {
    const index = activeIndex() + direction;
    const behavior = reducedMotion.matches ? 'instant' : 'smooth';
    if (desktop.matches) {
      if (positions[index] !== undefined) scrollTo({ left: positions[index], top: 0, behavior });
    } else {
      sections[index]?.scrollIntoView({ block: 'start', behavior });
    }
  }

  function alignFragment() {
    if (!desktop.matches || !location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (!target || target.matches('[data-career-panel]')) return;
    const pane = target.closest('.blog-year, .case-slide, .guestbook') || target;
    const x = scrollX + pane.getBoundingClientRect().left;
    scrollTo({ left: x, top: 0, behavior: 'instant' });
  }

  window.addEventListener('wheel', event => {
    if (!desktop.matches || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
        event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    if (event.target instanceof Element) {
      const control = event.target.closest('textarea, .career-entries, .career-reader');
      if (control && control.scrollHeight > control.clientHeight + 2) {
        const flowingDown = event.deltaY > 0 && control.scrollTop + control.clientHeight < control.scrollHeight - 2;
        const flowingUp = event.deltaY < 0 && control.scrollTop > 1;
        if (flowingDown || flowingUp) return;
      }
    }
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerWidth : 1;
    if (event.cancelable) event.preventDefault();
    scrollBy({ left: event.deltaY * unit, top: 0, behavior: 'instant' });
  }, { passive: false });

  document.addEventListener('keydown', event => {
    if (!desktop.matches || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
        (event.target instanceof Element && event.target.closest('input, textarea, select, button, video, [contenteditable]'))) return;
    const jump = innerWidth * .88;
    const offsets = {
      ArrowUp: -42, ArrowLeft: -42, ArrowDown: 42, ArrowRight: 42, PageUp: -jump, PageDown: jump,
      ' ': event.shiftKey ? -jump : jump, Home: -limit(), End: limit()
    };
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    scrollBy({ left: offsets[event.key], top: 0, behavior: 'instant' });
  });

  previous?.addEventListener('click', () => move(-1));
  next?.addEventListener('click', () => move(1));
  if (sections.length) for (const control of [previous, next, counter]) if (control) control.hidden = false;

  window.addEventListener('resize', queueLayout, { passive: true });
  window.addEventListener('scroll', () => {
    if (!controlsFrame && counter) controlsFrame = requestAnimationFrame(syncControls);
  }, { passive: true });
  document.addEventListener('load', event => {
    if (event.target instanceof HTMLImageElement) queueLayout();
  }, { capture: true });
  const dynamic = document.querySelectorAll('[data-blog-archive], .guestbook');
  if (dynamic.length) {
    const observer = new MutationObserver(queueLayout);
    for (const content of dynamic) observer.observe(content, {
      subtree: true, childList: true, attributes: true, attributeFilter: ['hidden']
    });
  }
  document.fonts?.ready.then(queueLayout);
  window.addEventListener('hashchange', () => requestAnimationFrame(alignFragment));
  if (performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
    document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(alignFragment), { once: true });
  }
  desktop.addEventListener('change', updateMode);
  updateMode();
})();
