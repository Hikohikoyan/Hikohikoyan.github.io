(() => {
  const viewport = document.querySelector('[data-wall]');
  const track = viewport?.querySelector('.wall-track');
  if (!track) return;

  const desktop = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('.wall-header');
  const footer = document.querySelector('.wall-footer');
  const previous = footer?.querySelector('[data-wall-prev]');
  const next = footer?.querySelector('[data-wall-next]');
  const meter = footer?.querySelector('[data-wall-progress]');
  const mode = footer?.querySelector('[data-wall-mode]');
  const toggle = footer?.querySelector('[data-wall-toggle]');
  const overview = document.querySelector('[data-wall-overview]');
  const previewControls = '[data-card-preview][data-card-interaction], '
    + '[data-card-preview] :is(button, input, select, textarea, label, summary, [contenteditable], '
    + '[tabindex], [role="slider"], [data-card-interaction], [data-card-scroll], [data-console-stream])';
  let cards = [];
  let current = 0;
  let targetUntil = 0;
  let frame = 0;
  let autoTimer = 0;
  let wheelTime = -Infinity;
  let wheelDelta = 0;
  let wheelMoved = false;
  let departingCard = '';
  let previewPointerId = null;
  let paused = Boolean(location.hash && location.hash !== '#thoughts');

  function previewControl(target) {
    return target instanceof Element && target.closest(previewControls);
  }

  function updateButtons() {
    meter?.style.setProperty('--wall-completion', cards.length > 1 ? current / (cards.length - 1) : 0);
    if (previous) previous.disabled = current === 0;
    if (next) next.disabled = current === cards.length - 1;
    if (toggle) {
      const labels = toggle.dataset;
      const label = paused ? labels.play || labels.playLabel : labels.pause || labels.pauseLabel;
      if (label) {
        toggle.textContent = label;
        toggle.setAttribute('aria-label', label);
      }
    }
  }

  function setCurrent(index) {
    cards[current]?.removeAttribute('data-wall-active');
    current = index;
    cards[current]?.setAttribute('data-wall-active', '');
    updateButtons();
  }

  function updateFromScroll() {
    if (!cards.length || performance.now() < targetUntil) return;
    const bounds = viewport.getBoundingClientRect();
    const chrome = (header?.offsetHeight || 0) - (footer?.offsetHeight || 0);
    const center = desktop.matches ? bounds.left + bounds.width / 2 : (innerHeight + chrome) / 2;
    let nearest = current;
    let minimum = Infinity;
    cards.forEach((card, index) => {
      const rect = card.getBoundingClientRect();
      const middle = desktop.matches ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
      const distance = Math.abs(middle - center);
      if (distance < minimum) {
        nearest = index;
        minimum = distance;
      }
    });
    if (nearest !== current) setCurrent(nearest);
  }

  function scheduleUpdate() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      updateFromScroll();
    });
  }

  function updateChrome() {
    const leading = header?.offsetHeight || 0;
    const trailing = footer?.offsetHeight || 0;
    document.documentElement.style.setProperty('--wall-leading-bar', leading + 'px');
    document.documentElement.style.setProperty('--wall-trailing-bar', trailing + 'px');
    document.body.style.setProperty('--wall-chrome', (leading + trailing) + 'px');
    scheduleUpdate();
  }

  function planAutoplay() {
    clearTimeout(autoTimer);
    if (!toggle || paused || reduced.matches || document.hidden || overview?.open
        || previewPointerId !== null || cards.length < 2) return;
    autoTimer = setTimeout(() => {
      const card = cards[current]?.querySelector('.wall-card');
      if (!card?.matches(':hover, :focus-within') && !viewport.hasAttribute('data-career-backdrop-dragging')) {
        moveTo((current + 1) % cards.length, current === cards.length - 1);
      } else {
        planAutoplay();
      }
    }, 8000);
  }

  function moveTo(index, instant = false) {
    if (!cards[index]) return;
    const behavior = instant || reduced.matches ? 'instant' : 'smooth';
    targetUntil = performance.now() + (behavior === 'instant' ? 80 : 540);
    setCurrent(index);
    cards[index].scrollIntoView({ block: 'center', inline: 'center', behavior });
    planAutoplay();
  }

  function alignHash() {
    let id;
    try {
      id = decodeURIComponent(location.hash.slice(1));
    } catch {
      return;
    }
    const card = document.getElementById(id)?.closest('[data-wall-card]');
    const index = cards.indexOf(card);
    if (index !== -1) {
      if (index !== 0) paused = true;
      moveTo(index, true);
    }
  }

  function markImageRatio(card) {
    const image = card.querySelector('.wall-media img, [data-card-main-image]');
    if (!image) return;
    const width = image.naturalWidth || Number(image.getAttribute('width'));
    const height = image.naturalHeight || Number(image.getAttribute('height'));
    if (width > 0 && height > 0) card.style.setProperty('--wall-media-ratio', width / height);
  }

  function syncCards() {
    cards = [...track.querySelectorAll(':scope > [data-wall-card]')];
    for (const card of cards) markImageRatio(card);
    setCurrent(Math.min(current, Math.max(0, cards.length - 1)));
    scheduleUpdate();
  }

  function updateDirection() {
    if (mode) {
      const label = desktop.matches ? mode.dataset.desktop : mode.dataset.mobile;
      if (label) mode.textContent = label;
    }
    if (toggle) toggle.hidden = reduced.matches;
    updateChrome();
    planAutoplay();
  }

  function savePosition() {
    try {
      history.replaceState({
        ...history.state,
        hikoWallPosition: departingCard || cards[current]?.id,
      }, '');
    } catch {
      // History changes can be disabled in local or embedded browser contexts.
    }
  }

  function restorePosition(event) {
    departingCard = '';
    if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
    const saved = cards.findIndex(card => card.id === history.state?.hikoWallPosition);
    if (saved < 0) return;
    paused = true;
    planAutoplay();
    requestAnimationFrame(() => moveTo(saved, true));
  }

  document.addEventListener('wheel', event => {
    if (!desktop.matches || overview?.open || event.defaultPrevented || !event.cancelable
        || event.ctrlKey || event.metaKey || event.altKey) return;
    planAutoplay();
    const horizontal = Math.abs(event.deltaX) >= Math.abs(event.deltaY);
    if (previewControl(event.target)) {
      const scroller = event.target.closest('[data-card-scroll], [data-console-stream]');
      if (!scroller || horizontal) event.preventDefault();
      return;
    }
    if (horizontal && viewport.contains(event.target)) return;
    const delta = horizontal ? event.deltaX : event.deltaY;
    if (!delta) return;
    event.preventDefault();
    const now = performance.now();
    if (now - wheelTime > 160) {
      wheelDelta = 0;
      wheelMoved = false;
    }
    wheelTime = now;
    if (wheelMoved) return;
    wheelDelta += delta * (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : 16);
    if (Math.abs(wheelDelta) >= 25) {
      wheelMoved = true;
      moveTo(current + Math.sign(wheelDelta));
    }
  }, { passive: false });

  document.addEventListener('keydown', event => {
    if (!desktop.matches || overview?.open || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey
        || previewControl(event.target)
        || event.target.closest('input, textarea, select, [contenteditable], [role="slider"]')) return;
    let index;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowUp':
      case 'PageUp':
        index = current - 1;
        break;
      case 'ArrowRight':
      case 'ArrowDown':
      case 'PageDown':
        index = current + 1;
        break;
      case 'Home':
        index = 0;
        break;
      case 'End':
        index = cards.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    moveTo(index);
  });

  previous?.addEventListener('click', () => moveTo(current - 1));
  next?.addEventListener('click', () => moveTo(current + 1));
  track.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('.wall-open[href]:not([target])');
    if (link) departingCard = link.closest('[data-wall-card]').id;
  });
  toggle?.addEventListener('click', () => {
    paused = !paused;
    updateButtons();
    planAutoplay();
  });
  if (previous) previous.hidden = false;
  if (next) next.hidden = false;

  viewport.addEventListener('scroll', scheduleUpdate, { passive: true });
  viewport.addEventListener('wall-overview-select', event => {
    const index = cards.findIndex(card => card.id === event.detail);
    moveTo(index, true);
  });
  overview?.addEventListener('wall-overview-open', planAutoplay);
  overview?.addEventListener('close', planAutoplay);
  addEventListener('scroll', scheduleUpdate, { passive: true });
  addEventListener('pointerdown', event => {
    if (previewControl(event.target)) previewPointerId = event.pointerId;
    planAutoplay();
  }, { passive: true });
  function finishPreviewPointer(event) {
    if (event.pointerId !== previewPointerId) return;
    previewPointerId = null;
    planAutoplay();
  }
  addEventListener('pointerup', finishPreviewPointer, { passive: true });
  addEventListener('pointercancel', finishPreviewPointer, { passive: true });
  addEventListener('touchmove', planAutoplay, { passive: true });
  document.addEventListener('focusin', planAutoplay);
  document.addEventListener('visibilitychange', planAutoplay);
  addEventListener('resize', updateChrome, { passive: true });
  addEventListener('hashchange', alignHash);
  addEventListener('pagehide', savePosition);
  addEventListener('pageshow', restorePosition);
  track.addEventListener('load', event => {
    const card = event.target.closest?.('[data-wall-card]');
    if (card) markImageRatio(card);
  }, true);
  desktop.addEventListener('change', updateDirection);
  reduced.addEventListener('change', updateDirection);
  new MutationObserver(syncCards).observe(track, { childList: true });
  document.body.classList.add('wall-ready');
  syncCards();
  updateDirection();
  if (performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
    requestAnimationFrame(alignHash);
  }
})();
