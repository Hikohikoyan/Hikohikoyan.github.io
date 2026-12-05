(() => {
  const demo = document.querySelector('[data-cad-demo]');
  if (!demo) return;

  const sample = JSON.parse(demo.dataset.sample);
  const origin = Number(demo.dataset.origin);
  const scale = Number(demo.dataset.scale);
  const slider = demo.querySelector('input[type="range"]');
  const presets = [...demo.querySelectorAll('[data-cad-preset]')];
  const part = demo.querySelector('[data-cad-part]');
  const edge = demo.querySelector('[data-cad-edge]');
  const gapLine = demo.querySelector('[data-cad-gap-line]');
  const gapTip = demo.querySelector('[data-cad-gap-tip]');
  const annotation = demo.querySelector('[data-cad-annotation]');
  const overlapReading = demo.querySelector('[data-cad-overlap]');
  const gapReading = demo.querySelector('[data-cad-gap]');
  const offsetReading = demo.querySelector('[data-cad-offset]');
  const result = demo.querySelector('[data-cad-result]');
  const viewBar = demo.querySelector('[data-cad-view-bar]');
  const viewChoices = [...demo.querySelectorAll('[data-cad-view-choice]')];
  const planChoice = viewChoices.find(button => button.dataset.cadViewChoice === 'plan');
  const threeChoice = viewChoices.find(button => button.dataset.cadViewChoice === 'three');
  const canvas = demo.querySelector('[data-cad-canvas]');
  const cameraGroup = demo.querySelector('[data-cad-cameras]');
  const cameraChoices = [...cameraGroup.querySelectorAll('[data-cad-camera]')];
  const viewStatus = demo.querySelector('[data-cad-view-status]');
  const bundleUrl = new URL('cad-clearance-view.bundle.js', document.currentScript.src);
  let viewer;
  let requestedView = 'plan';
  let modelState;

  const language = document.documentElement.lang;
  const decimal = new Intl.NumberFormat(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(language, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const gapStart = origin + scale * sample.stop_end;
  const blockAreaPerMm = sample.nominal_height * sample.depth;
  const fixedVolume = (sample.stop_end - sample.stop_start) * blockAreaPerMm;
  const referenceVolume = fixedVolume + sample.part_width * blockAreaPerMm;
  const tabAreaPerMm = sample.tab_height * sample.depth;
  const tabVolume = sample.tab_width * tabAreaPerMm;
  const referenceEnd = sample.reference_start + sample.part_width;
  const maximumShift = sample.start_a - sample.start_b;
  const tabBottom = 28 + (sample.tab_y + sample.tab_height) * scale;

  function sharedWidth(start, end) {
    return Math.max(0, Math.min(end, referenceEnd) - Math.max(start, sample.reference_start));
  }

  function update() {
    const shift = slider.valueAsNumber;
    const movingStart = sample.start_a - shift;
    const movingEnd = movingStart + sample.part_width;
    const tip = movingStart - sample.tab_width;
    const intersection = fixedVolume + sharedWidth(movingStart, movingEnd) * blockAreaPerMm + sharedWidth(tip, movingStart) * tabAreaPerMm;
    const union = 2 * referenceVolume + tabVolume - intersection;
    const gap = tip - sample.stop_end;
    const fails = gap < sample.minimum_gap;
    const gapText = `${decimal.format(gap)} ${sample.units}`;
    const offsetText = `${decimal.format(shift)} ${sample.units}`;
    const outcome = fails ? demo.dataset.fail : demo.dataset.pass;
    const movingEdge = origin + scale * tip;

    part.setAttribute('transform', `translate(${origin + scale * movingStart} 0)`);
    edge.setAttribute('d', `M${movingEdge} ${tabBottom}V183`);
    gapLine.setAttribute('x2', movingEdge);
    gapTip.setAttribute('cx', movingEdge);
    annotation.setAttribute('x', (gapStart + movingEdge) / 2);
    annotation.textContent = gapText;
    overlapReading.textContent = percent.format(intersection / union);
    gapReading.textContent = gapText;
    offsetReading.value = offsetText;
    slider.setAttribute('aria-valuetext', `${offsetText}. ${gapText} · ${outcome}`);
    result.textContent = outcome;
    demo.toggleAttribute('data-cad-fails', fails);
    modelState = { movingStart, tip, fails };
    viewer?.update(modelState);
    for (const button of presets) {
      const selected = button.dataset.cadPreset === 'start' ? shift === 0 : shift === maximumShift;
      button.setAttribute('aria-pressed', String(selected));
    }
  }

  slider.addEventListener('input', update);
  for (const button of presets) {
    button.addEventListener('click', () => {
      slider.value = button.dataset.cadPreset === 'start' ? 0 : maximumShift;
      update();
    });
    button.disabled = false;
  }
  slider.disabled = false;
  update();

  function selectCamera(camera) {
    for (const button of cameraChoices) {
      button.setAttribute('aria-pressed', String(button.dataset.cadCamera === camera));
    }
  }

  function showView(view) {
    const three = view === 'three';
    demo.dataset.cadView = view;
    canvas.hidden = !three;
    cameraGroup.hidden = !three;
    viewer?.setActive(three);
    for (const button of viewChoices) {
      button.setAttribute('aria-pressed', String(button.dataset.cadViewChoice === view));
    }
  }

  function showFallback() {
    if (cameraGroup.contains(document.activeElement) || document.activeElement === threeChoice) {
      planChoice.focus({ preventScroll: true });
    }
    viewer?.dispose();
    viewer = null;
    showView('plan');
    viewStatus.hidden = false;
    viewStatus.textContent = demo.dataset.viewUnavailable;
  }

  async function loadViewer() {
    if (!window.HikoCadClearanceView) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = bundleUrl.href;
        script.onload = resolve;
        script.onerror = () => {
          script.remove();
          reject();
        };
        document.head.append(script);
      });
    }
    return window.HikoCadClearanceView(canvas, sample, selectCamera, showFallback);
  }

  planChoice.addEventListener('click', () => {
    requestedView = 'plan';
    viewStatus.hidden = true;
    showView('plan');
  });
  threeChoice.addEventListener('click', async () => {
    requestedView = 'three';
    viewStatus.hidden = true;
    if (!viewer) {
      threeChoice.disabled = true;
      try {
        viewer = await loadViewer();
        viewer?.setCamera('iso');
      } catch {
        viewer = null;
      } finally {
        threeChoice.disabled = false;
      }
    }
    if (requestedView !== 'three') return;
    if (!viewer) {
      showFallback();
      return;
    }
    viewer.update(modelState);
    showView('three');
  });
  for (const button of cameraChoices) {
    button.addEventListener('click', () => viewer?.setCamera(button.dataset.cadCamera));
  }
  viewBar.hidden = false;
})();
