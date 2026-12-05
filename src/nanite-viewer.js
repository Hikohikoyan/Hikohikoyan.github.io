for (const viewer of document.querySelectorAll('[data-nanite-viewer]')) {
  const controls = viewer.querySelector('.pipeline-controls');
  const buttons = [...controls.querySelectorAll('[data-nanite-view]')];
  const panels = [...viewer.querySelectorAll('[data-nanite-panel]')];
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const panel of panels) panel.hidden = panel.dataset.nanitePanel !== button.dataset.naniteView;
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    });
  }
  controls.hidden = false;
}
