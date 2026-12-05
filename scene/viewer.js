import { ACESFilmicToneMapping, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import { clearanceStudy, geometryStudy, lightStage } from './models.js';
import { mountWaveViewer } from './wave-viewer.js';

function mountViewer(viewer) {
  if (viewer.dataset.scene === 'hero') {
    mountWaveViewer(viewer);
    return;
  }
  const stage = viewer.querySelector('[data-scene-stage]');
  const canvas = stage.querySelector('[data-scene-canvas]');
  const fallback = stage.querySelector('.scene-fallback');
  const actions = [...viewer.querySelectorAll('[data-scene-action]')];
  const status = viewer.querySelector('[data-scene-status]');
  const baseStatus = status.textContent.trim();
  const stageRole = stage.getAttribute('role');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });

  function showFallback(message = stage.dataset.sceneError) {
    viewer.removeAttribute('data-scene-ready');
    canvas.hidden = true;
    fallback.hidden = false;
    for (const button of actions) button.hidden = true;
    stage.removeAttribute('tabindex');
    stage.removeAttribute('role');
    status.textContent = message || baseStatus;
  }

  if (!context) {
    showFallback();
    return;
  }

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  } catch {
    showFallback();
    return;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const scene = new Scene();
  lightStage(scene);
  const model = viewer.dataset.scene === 'cad' ? clearanceStudy() : geometryStudy();
  scene.add(model.group);
  const camera = new OrthographicCamera(-4, 4, 3, -3, .1, 45);
  let azimuth = model.azimuth;
  let elevation = model.elevation;
  let revision = 'before';
  let exploded = false;
  let frame = 0;
  let lost = false;
  let drag;

  function render() {
    frame = 0;
    if (lost || context.isContextLost()) return;
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      const aspect = width / height;
      const halfHeight = Math.max(model.size, model.size * 1.28 / aspect);
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.updateProjectionMatrix();
    }
    const distance = 10;
    const groundRadius = Math.cos(elevation) * distance;
    camera.position.set(Math.sin(azimuth) * groundRadius, model.targetY + Math.sin(elevation) * distance, Math.cos(azimuth) * groundRadius);
    camera.lookAt(0, model.targetY, 0);

    try {
      renderer.render(scene, camera);
    } catch {
      showFallback();
      return;
    }
    if (context.isContextLost() || viewer.hasAttribute('data-scene-ready')) return;
    canvas.hidden = false;
    fallback.hidden = true;
    for (const button of actions) button.hidden = false;
    stage.setAttribute('tabindex', '0');
    if (stageRole) stage.setAttribute('role', stageRole);
    viewer.setAttribute('data-scene-ready', '');
    updateRevisionStatus();
  }

  function invalidate() {
    if (!frame && !lost) frame = requestAnimationFrame(render);
  }

  function updateRevisionStatus() {
    status.textContent = (exploded ? status.dataset.exploded : status.dataset[revision]) || baseStatus;
    for (const button of actions) {
      if (!button.hasAttribute('aria-pressed')) continue;
      const pressed = button.dataset.sceneAction === 'explode' ? exploded : button.dataset.sceneAction === revision;
      button.setAttribute('aria-pressed', String(pressed));
    }
  }

  function action(kind) {
    if (!viewer.hasAttribute('data-scene-ready')) return;
    if (kind === 'left' || kind === 'right') {
      azimuth += kind === 'left' ? -.35 : .35;
    } else if (kind === 'reset') {
      azimuth = model.azimuth;
      elevation = model.elevation;
    } else if (model.setExploded && kind === 'explode') {
      exploded = !exploded;
      model.setExploded(exploded);
      updateRevisionStatus();
    } else if (model.compare && (kind === 'before' || kind === 'after')) {
      revision = kind;
      model.compare(revision);
      updateRevisionStatus();
    }
    invalidate();
  }

  for (const button of actions) button.addEventListener('click', () => action(button.dataset.sceneAction));
  const keyActions = { ArrowLeft: 'left', ArrowRight: 'right', Home: 'reset' };
  stage.addEventListener('keydown', event => {
    if (!viewer.hasAttribute('data-scene-ready') || event.altKey || event.ctrlKey || event.metaKey || !keyActions[event.key]) return;
    event.preventDefault();
    action(keyActions[event.key]);
  });

  stage.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0 || !event.isPrimary || !viewer.hasAttribute('data-scene-ready')) return;
    const touch = event.pointerType === 'touch';
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, mode: touch ? 'pending' : 'rotate' };
    if (!touch) stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (drag.mode === 'pending') {
      // Wait for intent; native vertical scrolling remains available on the canvas.
      if (Math.hypot(dx, dy) < 7) return;
      drag.mode = Math.abs(dx) > Math.abs(dy) ? 'rotate' : 'scroll';
      if (drag.mode === 'rotate') stage.setPointerCapture(event.pointerId);
    }
    if (drag.mode !== 'rotate') return;
    azimuth -= dx * .011;
    elevation = Math.max(.10, Math.min(1.16, elevation + dy * .009));
    drag.x = event.clientX;
    drag.y = event.clientY;
    invalidate();
  });
  function endDrag(event) {
    if (drag?.id === event.pointerId) drag = undefined;
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('lostpointercapture', endDrag);

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    drag = undefined;
    showFallback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    invalidate();
  });
  if ('ResizeObserver' in window) new ResizeObserver(invalidate).observe(stage);
  window.addEventListener('resize', invalidate);
  invalidate();
}

const viewers = [...document.querySelectorAll('[data-scene]')];
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      mountViewer(target);
    }
  }, { rootMargin: '140px' });
  for (const viewer of viewers) observer.observe(viewer);
} else {
  for (const viewer of viewers) mountViewer(viewer);
}
