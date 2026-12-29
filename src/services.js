(() => {
  const get = id => document.getElementById(id);
  const slider = get('split');
  const views = Array.from(document.querySelectorAll('[data-view]'));
  const pairs = Array.from(document.querySelectorAll('[data-first]'));
  const notes = Array.from(get('notes').children);
  const labels = document.documentElement.lang === 'en'
    ? { original: 'Original', surface: 'Materials', jacquard: 'Macro' }
    : { original: '原样鞋', surface: '材质精修', jacquard: '微距精修' };
  const root = new URL('./', get('end').src);
  let view = views[1], pair = pairs[0], version = 0;

  function move() {
    slider.parentElement.style.setProperty('--cut', slider.value + '%');
    slider.setAttribute('aria-valuetext', get('left').textContent + ' ' + slider.value + '%');
  }

  async function show() {
    const id = ++version;
    const rows = [
      [pair.dataset.first, 'start', 'left', 'a'],
      [pair.dataset.last, 'end', 'right', 'b']
    ];
    const images = rows.map(([finish]) => {
      const image = new Image();
      image.src = new URL(finish + view.dataset.view + '.webp', root);
      return image;
    });
    try {
      await Promise.all(images.map(img => img.decode()));
    } catch {
      if (id === version) {
        view = views.find(b => b.getAttribute('aria-pressed') === 'true');
        pair = pairs.find(b => b.getAttribute('aria-pressed') === 'true');
      }
      return;
    }
    if (id !== version) return;
    rows.forEach(([finish, image, caption, link], i) => {
      get(link).href = get(image).src = images[i].src;
      get(image).alt = get(caption).textContent = labels[finish];
    });
    for (const b of [...views, ...pairs]) b.setAttribute('aria-pressed', String(b === view || b === pair));
    notes.forEach((note, i) => { note.hidden = pairs[i] !== pair; });
    move();
  }

  views.forEach(button => button.onclick = () => { view = button; show(); });
  pairs.forEach(button => button.onclick = () => { pair = button; show(); });
  slider.oninput = move;
  move();

  const dialog = document.querySelector('dialog');
  const video = dialog.querySelector('video');
  get('play').onclick = event => {
    if (!dialog.showModal) return;
    event.preventDefault();
    dialog.showModal();
    video.currentTime = 0;
    video.play().catch(() => {});
  };
  dialog.onclose = () => video.pause();
  get('stop').onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
})();
