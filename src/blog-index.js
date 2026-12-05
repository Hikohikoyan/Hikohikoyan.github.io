(() => {
  const archive = document.querySelector('[data-blog-archive]');
  if (!archive) return;

  const form = archive.querySelector('[data-blog-search]');
  const input = form.querySelector('input');
  const count = form.querySelector('[data-blog-count]');
  const empty = archive.querySelector('[data-blog-empty]');
  const reset = archive.querySelector('[data-blog-reset]');
  const keywords = new Map([...archive.querySelectorAll('[data-blog-keyword]')]
    .map(keyword => [keyword.dataset.blogKeyword, keyword]));
  const yearLinks = new Map([...archive.querySelectorAll('[data-blog-year-link]')].map(link => [link.hash.slice(1), link]));
  const years = [...archive.querySelectorAll('[data-blog-year]')].map(group => {
    const heading = group.querySelector('h2');
    return {
      group,
      link: yearLinks.get(heading.id),
      notes: [...group.querySelectorAll('[data-blog-note]')].map(note => ({
        element: note,
        text: normalize(heading.textContent + ' ' + note.textContent),
        topics: (note.dataset.topics ?? '').split(/\s+/)
      }))
    };
  });
  const isChinese = document.documentElement.lang.startsWith('zh');
  let activeTopic = readTopic();

  function normalize(text) {
    return text.normalize('NFKC').toLocaleLowerCase();
  }

  function readTopic() {
    const source = location.hash.startsWith('#tag=') ? location.hash.slice(1) : location.search;
    const topic = new URLSearchParams(source).get('tag');
    return keywords.has(topic) ? topic : '';
  }

  function setTopic(topic) {
    if (topic === activeTopic) return;
    activeTopic = topic;
    filterNotes();

    const url = new URL(location.href);
    if (topic) url.searchParams.set('tag', topic);
    else url.searchParams.delete('tag');
    url.hash = '';
    try {
      history.pushState(null, '', url);
    } catch {
      // Some browsers restrict history URL changes for pages opened directly from a file.
      if (location.protocol === 'file:') {
        location.hash = topic || new URLSearchParams(location.search).has('tag')
          ? 'tag=' + encodeURIComponent(topic) : '';
      }
    }
  }

  function filterNotes() {
    const terms = normalize(input.value).trim().split(/\s+/).filter(Boolean);
    let total = 0;
    for (const {group, link, notes} of years) {
      let shown = 0;
      for (const {element, text, topics} of notes) {
        const matches = (!activeTopic || topics.includes(activeTopic)) && terms.every(term => text.includes(term));
        element.hidden = !matches;
        shown += Number(matches);
      }
      group.hidden = !shown;
      if (link) link.hidden = !shown;
      total += shown;
    }

    empty.hidden = total > 0;
    const text = isChinese ? total + ' 篇' : total + (total === 1 ? ' post' : ' posts');
    if (count.textContent !== text) count.textContent = text;
    for (const [topic, keyword] of keywords) keyword.setAttribute('aria-pressed', String(topic === activeTopic));
    if (reset) reset.hidden = !activeTopic;
  }

  function restoreTopic() {
    activeTopic = readTopic();
    filterNotes();
  }

  for (const [topic, keyword] of keywords) {
    keyword.setAttribute('role', 'button');
    function toggleTopic() {
      setTopic(topic === activeTopic ? '' : topic);
    }
    keyword.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      toggleTopic();
    });
    keyword.addEventListener('keydown', event => {
      if (event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) toggleTopic();
      }
    });
  }

  reset?.addEventListener('click', () => {
    keywords.get(activeTopic)?.focus({ preventScroll: true });
    setTopic('');
  });
  window.addEventListener('popstate', restoreTopic);
  window.addEventListener('hashchange', restoreTopic);
  form.addEventListener('submit', event => event.preventDefault());
  input.addEventListener('input', filterNotes);
  filterNotes();
  form.hidden = false;
})();
