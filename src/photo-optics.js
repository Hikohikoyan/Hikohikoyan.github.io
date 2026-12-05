(() => {
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const frameWidth = 360;
  const frameHeight = 225;
  const sensorWidth = 36;
  const referenceFocalLength = 35;
  const referenceDistance = 4.6;
  const printWidth = 1.6;
  const printHeight = printWidth * 668 / 486;
  const wallDepth = 8;
  const rearWindowWidth = 3;
  const halfRoom = 3.05;
  const floor = -1.45;
  const ceiling = 2.15;

  function svgElement(tag, parent, attributes = {}) {
    const element = document.createElementNS(svgNamespace, tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    parent.append(element);
    return element;
  }

  function buildScene(screen, photograph) {
    const svg = svgElement('svg', screen, {
      viewBox: '0 0 360 225',
      'aria-hidden': 'true',
      focusable: 'false',
    });
    const shapes = [];

    function plane(tone, points) {
      shapes.push({ element: svgElement('polygon', svg, { class: tone }), points });
    }

    function line(tone, points) {
      shapes.push({ element: svgElement('polyline', svg, { class: tone }), points });
    }

    function rectangle(tone, left, bottom, right, top, depth) {
      plane(tone, [[left, bottom, depth], [right, bottom, depth], [right, top, depth], [left, top, depth]]);
    }

    plane('optics-ceiling', [
      [-halfRoom, ceiling, 0], [halfRoom, ceiling, 0],
      [halfRoom, ceiling, wallDepth], [-halfRoom, ceiling, wallDepth],
    ]);
    plane('optics-floor', [
      [-halfRoom, floor, 0], [halfRoom, floor, 0],
      [halfRoom, floor, wallDepth], [-halfRoom, floor, wallDepth],
    ]);
    plane('optics-wall optics-wall-near', [
      [-halfRoom, floor, 0], [-halfRoom, floor, wallDepth],
      [-halfRoom, ceiling, wallDepth], [-halfRoom, ceiling, 0],
    ]);
    plane('optics-wall', [
      [halfRoom, floor, 0], [halfRoom, floor, wallDepth],
      [halfRoom, ceiling, wallDepth], [halfRoom, ceiling, 0],
    ]);
    rectangle('optics-back-wall', -halfRoom, floor, halfRoom, ceiling, wallDepth);

    const windowLeft = -1.08;
    const windowBottom = -.85;
    const windowTop = 1.62;
    rectangle('optics-window-frame', windowLeft - .11, windowBottom - .11,
      windowLeft + rearWindowWidth + .11, windowTop + .11, wallDepth);
    rectangle('optics-window-glass', windowLeft, windowBottom, windowLeft + rearWindowWidth, windowTop, wallDepth);
    for (const offset of [.75, 1.5, 2.25]) {
      const x = windowLeft + offset;
      rectangle('optics-window-frame', x - .027, windowBottom, x + .027, windowTop, wallDepth);
    }
    rectangle('optics-window-frame', windowLeft, .49, windowLeft + rearWindowWidth, .54, wallDepth);

    for (const x of [-2.35, -1.55, -.77, 0, .77, 1.55, 2.35]) {
      line('optics-grid-line', [[x, floor, 0], [x, floor, wallDepth]]);
    }
    for (const depth of [1, 2, 3.4, 5.1, 6.8]) {
      line('optics-grid-line', [[-halfRoom, floor, depth], [halfRoom, floor, depth]]);
    }

    const beamWidth = .15;
    for (const depth of [6.45, 4.1, 2.05, .44]) {
      rectangle('optics-beam', -halfRoom, floor, -halfRoom + beamWidth, ceiling, depth);
      rectangle('optics-beam', halfRoom - beamWidth, floor, halfRoom, ceiling, depth);
      rectangle('optics-beam', -halfRoom, ceiling - beamWidth, halfRoom, ceiling, depth);
      line('optics-beam-edge', [
        [-halfRoom + beamWidth, floor, depth], [-halfRoom + beamWidth, ceiling - beamWidth, depth],
        [halfRoom - beamWidth, ceiling - beamWidth, depth], [halfRoom - beamWidth, floor, depth],
      ]);
    }

    const printCenter = -.68;
    const printBottom = -.99;
    const printLeft = printCenter - printWidth / 2;
    const printTop = printBottom + printHeight;
    rectangle('optics-stand', printCenter - .05, floor, printCenter + .05, printBottom, 0);
    rectangle('optics-print-border', printLeft - .045, printBottom - .045,
      printLeft + printWidth + .045, printTop + .045, 0);
    const print = svgElement('image', svg, { href: photograph });

    svgElement('path', svg, {
      class: 'optics-reticle',
      d: 'M 22 11 H 11 V 22 M 338 11 H 349 V 22 M 11 203 V 214 H 22 M 349 203 V 214 H 338 M 175 112.5 H 185 M 180 107.5 V 117.5',
    });

    function draw(focalLength, cameraDistance) {
      const focalPixels = frameWidth * focalLength / sensorWidth;

      function project([x, y, depth]) {
        const scale = focalPixels / (depth + cameraDistance);
        return [frameWidth / 2 + x * scale, frameHeight / 2 - y * scale];
      }

      for (const { element, points } of shapes) {
        const projected = points.map(point => project(point).map(value => value.toFixed(2)).join(','));
        element.setAttribute('points', projected.join(' '));
      }
      const [x, y] = project([printLeft, printTop, 0]);
      const frontScale = focalPixels / cameraDistance;
      print.setAttribute('x', x);
      print.setAttribute('y', y);
      print.setAttribute('width', printWidth * frontScale);
      print.setAttribute('height', printHeight * frontScale);
      return {
        subjectWidth: printWidth * frontScale,
        rearWidth: rearWindowWidth * focalPixels / (wallDepth + cameraDistance),
      };
    }

    return draw;
  }

  for (const optics of document.querySelectorAll('[data-photo-optics]')) {
    const still = optics.querySelector('[data-optics-still]');
    const demo = optics.querySelector('[data-optics-demo]');
    const input = optics.querySelector('[data-optics-input]');
    const focalLabel = optics.querySelector('[data-optics-focal]');
    const fovLabel = optics.querySelector('[data-optics-fov]');
    const photo = still.querySelector('img').src;
    const language = document.documentElement.lang || 'en';
    const tenths = new Intl.NumberFormat(language, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
    const hundredths = new Intl.NumberFormat(language, { maximumFractionDigits: 2, minimumFractionDigits: 2 });
    const percent = new Intl.NumberFormat(language, { style: 'percent' });

    const scenes = [...optics.querySelectorAll('[data-optics-view]')].map(view => ({
      matched: view.dataset.opticsView === 'matched',
      draw: buildScene(view.querySelector('[data-optics-screen]'), photo),
      distanceLabel: view.querySelector('[data-optics-distance]'),
      subjectLabel: view.querySelector('[data-optics-subject]'),
      ratioLabel: view.querySelector('[data-optics-ratio]'),
    }));

    function update() {
      const focalLength = input.valueAsNumber;
      const horizontalFov = 2 * Math.atan(sensorWidth / (2 * focalLength)) * 180 / Math.PI;
      focalLabel.textContent = focalLength + ' mm';
      fovLabel.textContent = tenths.format(horizontalFov) + '°';
      input.setAttribute('aria-valuetext', focalLabel.textContent + ', ' + optics.dataset.fovLabel + ' ' + fovLabel.textContent);

      for (const scene of scenes) {
        // Subject framing stays fixed when the camera distance is proportional to focal length.
        const distance = scene.matched ? referenceDistance * focalLength / referenceFocalLength : referenceDistance;
        const { subjectWidth, rearWidth } = scene.draw(focalLength, distance);
        scene.distanceLabel.textContent = hundredths.format(distance) + ' m';
        scene.subjectLabel.textContent = percent.format(subjectWidth / frameWidth);
        scene.ratioLabel.textContent = hundredths.format(rearWidth / subjectWidth) + '×';
      }
    }

    input.addEventListener('input', update);
    update();
    still.hidden = true;
    demo.hidden = false;
    optics.querySelector('[data-optics-reconstruction]').hidden = false;
  }
})();
