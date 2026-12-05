(() => {
  const site = new URL('./', document.currentScript.src);
  const documentLanguage = document.documentElement.lang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  const feed = window.HIKO_THOUGHTS;
  const storageKey = 'hiko.thoughts.deck.v1';

  function shuffled(items) {
    const result = [...items];
    for (let end = result.length - 1; end > 0; end -= 1) {
      const index = Math.floor(Math.random() * (end + 1));
      [result[index], result[end]] = [result[end], result[index]];
    }
    return result;
  }

  function storage() {
    for (const name of ['localStorage', 'sessionStorage']) {
      try {
        const store = window[name];
        store.getItem(storageKey);
        return store;
      } catch {
        // Direct-file or private browsing policies can disable storage.
      }
    }
    return null;
  }

  function chooseBatch(ids, size) {
    const store = storage();
    const key = [...ids].sort().join('|');
    let saved;
    try {
      saved = JSON.parse(store?.getItem(storageKey));
    } catch {
      // An invalid stored deck can safely be rebuilt.
    }
    const prior = new Set(saved?.key === key && Array.isArray(saved.prior) ? saved.prior : []);
    let remaining = saved?.key === key && Array.isArray(saved.remaining)
      ? [...new Set(saved.remaining.filter(id => ids.includes(id)))] : shuffled(ids);
    const selected = [];

    while (selected.length < size) {
      const index = remaining.findIndex(id => !prior.has(id) && !selected.includes(id));
      if (index >= 0) {
        selected.push(remaining.splice(index, 1)[0]);
        continue;
      }

      // Start a fresh shuffle only after exhausting the usable cards from the current one.
      // Hold back the preceding batch so consecutive reloads cannot repeat its cards.
      const fresh = shuffled(ids).filter(id => !selected.includes(id));
      const distinct = fresh.filter(id => !prior.has(id));
      if (!distinct.length) {
        selected.push(...fresh.slice(0, size - selected.length));
        remaining = fresh.slice(size - selected.length);
        break;
      }
      remaining = fresh;
    }

    try {
      store?.setItem(storageKey, JSON.stringify({key, remaining, prior: selected}));
    } catch {
      // The current selection still works without storage.
    }
    return selected;
  }

  function usable(card) {
    return typeof card?.id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(card.id)
      && card.url === (documentLanguage === 'zh' ? 'zh/' : '') + 'notes/' + card.id + '/index.html'
      && typeof card.title === 'string' && typeof card.excerpt === 'string'
      && typeof card.source === 'string' && typeof card.date === 'string'
      && typeof card.image?.path === 'string'
      && /^assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|jpg|jpeg|png)$/i.test(card.image.path)
      && Number.isInteger(card.image.width) && card.image.width > 0
      && Number.isInteger(card.image.height) && card.image.height > 0
      && typeof card.image.alt === 'string' && typeof card.image.credit === 'string';
  }

  const slots = [...document.querySelectorAll('[data-wall-thought]')];
  if (!slots.length || feed?.language !== documentLanguage
      || !Array.isArray(feed.cards) || !feed.cards.every(usable)) return;

  const nodes = new Map(slots.map(slot => [slot.dataset.wallThought, slot]));
  const records = new Map(feed.cards.filter(record => nodes.has(record.id)).map(record => [record.id, record]));
  if (records.size !== nodes.size) return;

  const ids = [...nodes.keys()];
  const back = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  const savedOrder = history.state?.hikoThoughtOrder;
  const canRestore = back && Array.isArray(savedOrder) && savedOrder.length === ids.length
    && new Set(savedOrder).size === ids.length && savedOrder.every(id => nodes.has(id));
  const first = canRestore ? savedOrder : back ? ids : chooseBatch(ids, Math.min(ids.length, 4));
  const selected = new Set(first);
  const order = [...first, ...ids.filter(id => !selected.has(id))];
  const after = slots.at(-1).nextSibling;
  const parent = slots[0].parentNode;

  function rememberOrder() {
    try {
      history.replaceState({ ...history.state, hikoThoughtOrder: order }, '');
    } catch {
      // Same-page history may be disabled in some static previews.
    }
  }

  for (const id of order) {
    const slot = nodes.get(id);
    const record = records.get(id);
    const image = slot.querySelector('.wall-media img');
    const credit = slot.querySelector('.wall-credit');
    slot.querySelector('.wall-open').href = new URL(record.url, site).href;
    slot.querySelector('h2').textContent = record.title;
    if (credit) credit.textContent = record.image.credit;
    image.width = record.image.width;
    image.height = record.image.height;
    slot.style.setProperty('--wall-media-ratio', record.image.width / record.image.height);
    image.alt = record.image.alt;
    image.src = new URL(record.image.path, site).href;
    slot.dataset.wallThumbnail = image.src;
    parent.insertBefore(slot, after);
  }
  rememberOrder();
  addEventListener('pagehide', rememberOrder);
})();
