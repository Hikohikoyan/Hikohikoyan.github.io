document.addEventListener('change', (event) => {
  const control = event.target.closest?.('input[data-card-preview-status]');
  if (!control?.checked) return;

  const status = control.closest('[data-card-preview]')?.querySelector('[data-card-preview-live]');
  if (status) status.textContent = control.dataset.cardPreviewStatus;
});
