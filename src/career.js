(() => {
  const career = document.querySelector('[data-career]');
  if (!career) return;

  const index = career.querySelector('.career-index');
  const list = index?.querySelector('.career-entries');
  const filters = index?.querySelector('.career-filters');
  if (!list || !filters) return;
  const buttons = [...filters.querySelectorAll('[data-career-filter]')];
  const panels = new Map([...career.querySelectorAll('[data-career-panel][id]')]
    .map(panel => ['#' + panel.id, panel]));
  const entries = [...index.querySelectorAll('[data-career-entry]')]
    .map(link => ({
      link,
      hash: link.getAttribute('href'),
      kind: link.dataset.careerKind,
      row: link.closest('[data-career-row]') || link
    }))
    .filter(entry => panels.has(entry.hash));
  if (!entries.length) return;

  const byHash = new Map(entries.map(entry => [entry.hash, entry]));
  const initial = entries.find(entry =>
    entry.link.hasAttribute('data-career-default') || panels.get(entry.hash).hasAttribute('data-career-default')
  ) || entries.find(entry => entry.kind === 'research') || entries[0];
  const narrow = matchMedia('(max-width: 47rem)');
  let active;
  let filter = 'all';

  function applyFilter(kind) {
    filter = kind;
    for (const entry of entries) entry.row.hidden = kind !== 'all' && entry.kind !== kind;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.careerFilter === kind));
  }

  function show(entry) {
    if (active === entry) return;
    for (const [hash, panel] of panels) panel.hidden = hash !== entry.hash;
    for (const item of entries) {
      if (item === entry) item.link.setAttribute('aria-current', 'true');
      else item.link.removeAttribute('aria-current');
    }
    active = entry;

    const bounds = list.getBoundingClientRect();
    const row = entry.row.getBoundingClientRect();
    if (row.top < bounds.top) list.scrollTop -= bounds.top - row.top;
    if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom;
  }

  function syncFragment() {
    const entry = byHash.get(location.hash);
    if (entry) {
      if (entry.row.hidden) applyFilter('all');
      show(entry);
    } else if (!location.hash || location.hash === '#' + career.id) {
      if (initial.row.hidden) applyFilter('all');
      show(initial);
    }
  }

  function keepFragment(hash) {
    const oldURL = location.href;
    if (location.hash === hash) return;
    try {
      history.pushState(history.state, '', hash);
    } catch {
      location.hash = hash;
      return;
    }
    window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: location.href }));
  }

  function focusPanel(entry, scroll) {
    const panel = panels.get(entry.hash);
    const heading = panel.querySelector('h3') || panel;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    if (scroll) panel.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  career.addEventListener('click', event => {
    const button = event.target.closest('[data-career-filter]');
    if (button) {
      const kind = button.dataset.careerFilter;
      const first = entries.find(entry => kind === 'all' || entry.kind === kind);
      if (!first || kind === filter) return;
      applyFilter(kind);
      if (active.row.hidden) {
        list.scrollTop = 0;
        show(first);
        keepFragment(first.hash);
      }
    }
  });

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest('a[href]');
    const hash = link?.getAttribute('href');
    if (link?.target || !hash?.startsWith('#')) return;

    if (link.hasAttribute('data-career-back') && career.contains(link)) {
      event.preventDefault();
      index.scrollIntoView({ block: 'start', behavior: 'instant' });
      active.link.focus({ preventScroll: true });
      return;
    }
    const entry = byHash.get(hash);
    if (!entry) return;
    event.preventDefault();
    if (entry.row.hidden) applyFilter('all');
    show(entry);
    keepFragment(hash);
    focusPanel(entry, narrow.matches || !index.contains(link));
  });

  applyFilter('all');
  show(byHash.get(location.hash) || initial);
  career.setAttribute('data-career-ready', '');
  filters.hidden = false;
  window.addEventListener('hashchange', syncFragment);
  window.addEventListener('popstate', syncFragment);
})();
