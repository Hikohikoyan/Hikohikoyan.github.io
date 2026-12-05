(() => {
  const lab = document.querySelector('[data-recent-lut]');
  if (!lab) return;
  const canvas = lab.querySelector('[data-lut-canvas]');
  const context = canvas.getContext('2d');
  if (!context) return;
  const controls = lab.querySelector('[data-lut-controls]');
  const buttons = [...controls.querySelectorAll('[data-lut-mode]')];
  const counter = lab.querySelector('[data-lut-count]');
  const markers = lab.querySelector('[data-lut-markers]');
  const markerNote = lab.querySelector('[data-lut-marker-note]');
  const size = 32;
  const image = context.createImageData(size * size, size);
  const format = new Intl.NumberFormat(document.documentElement.lang);
  const tone = index => Math.round(44 + index * 211 / (size - 1));
  for (let index = 0; index < size; index++) {
    const marker = document.createElement('span');
    marker.style.left = (100 * (size * index + index + 0.5) / image.width) + '%';
    marker.style.top = (100 * (index + 0.5) / size) + '%';
    markers.append(marker);
  }

  function draw(mode) {
    const full = mode === 'rgb';
    for (let red = 0; red < size; red++) {
      for (let green = 0; green < size; green++) {
        for (let blue = 0; blue < size; blue++) {
          const column = size * red + blue;
          const offset = 4 * (green * image.width + column);
          const observed = full || (red === green && green === blue);
          image.data[offset] = observed ? tone(red) : 12;
          image.data[offset + 1] = observed ? tone(green) : 17;
          image.data[offset + 2] = observed ? tone(blue) : 21;
          image.data[offset + 3] = 255;
        }
      }
    }
    context.putImageData(image, 0, 0);
    counter.textContent = format.format(full ? size ** 3 : size) + ' / ' + format.format(size ** 3);
    markers.hidden = markerNote.hidden = full;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.lutMode === mode));
  }

  for (const button of buttons) button.addEventListener('click', () => draw(button.dataset.lutMode));
  draw('gray');
  controls.hidden = false;
  canvas.hidden = false;
  lab.querySelector('[data-lut-still]').hidden = true;
})();
