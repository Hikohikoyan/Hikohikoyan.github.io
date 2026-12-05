(() => {
  const dialog = document.querySelector('[data-wall-overview]');
  const viewport = document.querySelector('[data-wall]');
  const openButton = document.querySelector('[data-wall-overview-open]');
  if (!dialog || !viewport || !openButton || typeof dialog.showModal !== 'function') return;

  const track = viewport.querySelector('.wall-track');
  const stage = dialog.querySelector('[data-wall-overview-stage]');
  const caption = dialog.querySelector('[data-wall-overview-title]');
  const count = dialog.querySelector('[data-wall-overview-count]');
  const closeButton = dialog.querySelector('[data-wall-overview-close]');
  const previous = dialog.querySelector('[data-wall-overview-prev]');
  const next = dialog.querySelector('[data-wall-overview-next]');
  const desktop = matchMedia('(hover: hover) and (pointer: fine)');
  const interactive = 'a, button, input, select, textarea, label, summary, [tabindex], [contenteditable], '
    + '[data-card-preview], [data-career-console], [data-card-interaction]';
  let records = [];
  let selected = 0;
  let gesture;
  let restoreFocus;
  let wheelSince = -Infinity;
  let wheelDistance = 0;
  let suppressReleaseClick = false;

  function sourceFor(card) {
    const image = card.querySelector('.wall-media img, [data-card-main-image], .wall-preview img');
    return card.dataset.wallThumbnail || image?.currentSrc || image?.getAttribute('src') || '';
  }

  function readCards() {
    return [...track.querySelectorAll(':scope > [data-wall-card]')].map(card => ({
      card,
      title: card.querySelector('h2')?.textContent.trim() || card.id,
      category: card.querySelector('.wall-meta')?.textContent.trim() || '',
      source: sourceFor(card),
    }));
  }

  function makeThumbnail(record, index) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wall-overview-tile';
    button.dataset.wallOverviewItem = String(index);
    button.dataset.cardId = record.card.id;
    button.setAttribute('aria-label', (dialog.dataset.select || '{title}').replace('{title}', record.title));
    button.title = record.title;
    if (record.source) {
      const image = document.createElement('img');
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      image.draggable = false;
      image.addEventListener('load', () => button.setAttribute('data-image-ready', ''), { once: true });
      image.src = record.source;
      if (image.complete && image.naturalWidth > 0) button.setAttribute('data-image-ready', '');
      button.append(image);
    } else if (record.category) {
      const category = document.createElement('span');
      category.className = 'wall-overview-tile-category';
      category.textContent = record.category;
      button.append(category);
    }
    const name = document.createElement('span');
    name.className = 'wall-overview-tile-name';
    name.textContent = record.title;
    button.append(name);
    return button;
  }

  function wrap(index) {
    return ((index % records.length) + records.length) % records.length;
  }

  function render() {
    const compact = stage.clientWidth < 580;
    const short = stage.clientHeight < 400;
    const behind = compact ? 5 : 8;
    const ahead = compact ? 1 : 2;
    const slots = Math.min(records.length, behind + ahead + 1);
    const start = Math.max(-behind, ahead + 1 - slots);
    const positions = new Map();
    for (let offset = start; offset < start + slots; offset++) {
      positions.set(wrap(selected - offset), offset);
    }

    records.forEach(({ tile }, index) => {
      const offset = positions.get(index);
      tile.hidden = offset === undefined;
      tile.tabIndex = index === selected ? 0 : -1;
      tile.toggleAttribute('data-current', index === selected);
      if (index === selected) tile.setAttribute('aria-current', 'true');
      else tile.removeAttribute('aria-current');
      if (offset === undefined) return;
      const image = tile.querySelector('img');
      if (image) image.loading = 'eager';
      const angle = 1.46 + offset * (compact ? 0.68 : 0.51);
      const depth = (Math.sin(angle) + 1) / 2;
      const farScale = compact || short ? 0.51 : 0.40;
      const scale = offset === 0 ? 1 : farScale + (0.86 - farScale) * depth;
      tile.style.setProperty('--tile-x', (50 + Math.cos(angle) * (compact ? 33 : 35.8)) + '%');
      tile.style.setProperty('--tile-y', (49 + Math.sin(angle) * (compact ? 36 : 38)) + '%');
      tile.style.setProperty('--tile-scale', scale);
      tile.style.setProperty('--tile-angle', (-Math.cos(angle) * (10 - 5 * depth)) + 'deg');
      tile.style.setProperty('--tile-opacity', 0.48 + 0.52 * depth);
      tile.style.zIndex = String(offset === 0 ? 20 : 2 + Math.round(8 * depth));
    });

    caption.textContent = records[selected].title;
    count.textContent = (dialog.dataset.position || '{current} / {total}')
      .replace('{current}', String(selected + 1).padStart(2, '0'))
      .replace('{total}', String(records.length).padStart(2, '0'));
  }

  function select(index, focus = false) {
    if (!records.length) return;
    const destination = wrap(index);
    if (destination !== selected) {
      selected = destination;
      render();
    }
    if (focus) records[selected].tile.focus({ preventScroll: true });
  }

  function open(active = viewport.querySelector('[data-wall-active]')) {
    if (dialog.open) return true;
    records = readCards();
    if (records.length < 2) return false;
    selected = Math.max(0, records.findIndex(record => record.card === active));
    restoreFocus = document.activeElement;
    records.forEach((record, index) => { record.tile = makeThumbnail(record, index); });
    stage.replaceChildren(...records.map(record => record.tile));
    dialog.showModal();
    render();
    dialog.dispatchEvent(new Event('wall-overview-open'));
    closeButton.focus({ preventScroll: true });
    return true;
  }

  function commit(index) {
    const record = records[wrap(index)];
    if (!record) return;
    restoreFocus = record.card.querySelector('.wall-open') || openButton;
    viewport.dispatchEvent(new CustomEvent('wall-overview-select', { detail: record.card.id }));
    dialog.close();
  }

  function startGesture(event, card = null) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressReleaseClick = false;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY,
      axis: card ? 'x' : null, card, start: selected, dragging: false };
  }

  function moveGesture(event) {
    if (event.pointerId !== gesture?.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.dragging) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
      if (gesture.card && Math.abs(dx) < Math.abs(dy) * (desktop.matches ? 0.55 : 1.3)) {
        gesture = null;
        return;
      }
      if (gesture.card && !open(gesture.card)) {
        gesture = null;
        return;
      }
      gesture.dragging = true;
      gesture.start = selected;
      gesture.axis ??= Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      dialog.setPointerCapture(event.pointerId);
      dialog.setAttribute('data-dragging', '');
      window.getSelection()?.removeAllRanges();
    }
    event.preventDefault();
    const distance = gesture.axis === 'x' ? dx : dy;
    const step = Math.min(110, Math.max(54, stage.clientWidth / 13));
    select(gesture.start - Math.round(distance / step));
  }

  function endGesture(event) {
    if (event.pointerId !== gesture?.id) return;
    const { dragging, card, start } = gesture;
    gesture = null;
    dialog.removeAttribute('data-dragging');
    if (dragging && event.type === 'pointerup') {
      suppressReleaseClick = true;
      if (card && selected !== start) commit(selected);
    }
  }

  function draggableSurface(target) {
    const card = target.closest('[data-wall-active] .wall-card');
    return card && !card.contains(target.closest(interactive)) ? card : null;
  }

  viewport.addEventListener('pointerdown', event => {
    const surface = draggableSurface(event.target);
    if (surface) startGesture(event, surface.closest('[data-wall-card]'));
  });
  viewport.addEventListener('dragstart', event => {
    if (draggableSurface(event.target)) event.preventDefault();
  });
  stage.addEventListener('pointerdown', event => startGesture(event));
  addEventListener('pointermove', moveGesture, { passive: false });
  addEventListener('pointerup', endGesture);
  addEventListener('pointercancel', endGesture);
  stage.addEventListener('click', event => {
    if (suppressReleaseClick && event.detail > 0) {
      suppressReleaseClick = false;
      return;
    }
    const thumbnail = event.target.closest('[data-wall-overview-item]');
    if (thumbnail) commit(Number(thumbnail.dataset.wallOverviewItem));
  });
  dialog.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const now = performance.now();
    if (now - wheelSince > 180) wheelDistance = 0;
    wheelSince = now;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    wheelDistance += delta * (event.deltaMode ? 16 : 1);
    if (Math.abs(wheelDistance) > 55) {
      select(selected + Math.sign(wheelDistance));
      wheelDistance = 0;
    }
  }, { passive: false });
  dialog.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Tab') {
      const first = closeButton;
      const last = next;
      const edge = event.shiftKey ? first : last;
      if (document.activeElement === edge || !dialog.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus({ preventScroll: true });
      }
      return;
    }
    const steps = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, PageUp: -4, PageDown: 4 };
    if (Object.hasOwn(steps, event.key)) {
      event.preventDefault();
      select(selected + steps[event.key], true);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      select(event.key === 'Home' ? 0 : records.length - 1, true);
    }
  });
  closeButton.addEventListener('click', () => dialog.close());
  previous.addEventListener('click', () => select(selected - 1));
  next.addEventListener('click', () => select(selected + 1));
  dialog.addEventListener('close', () => {
    gesture = null;
    dialog.removeAttribute('data-dragging');
    (restoreFocus?.isConnected && restoreFocus !== document.body ? restoreFocus : openButton)
      .focus({ preventScroll: true });
  });
  addEventListener('resize', () => { if (dialog.open) render(); }, { passive: true });
  openButton.hidden = false;
  openButton.addEventListener('click', () => open());
  viewport.setAttribute('data-wall-overview-ready', '');
})();
