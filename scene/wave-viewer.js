import {
  ACESFilmicToneMapping, OrthographicCamera, Plane, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { createWaveField, fieldWidth } from './wave-field.js';

const angle = .54;
const tilt = .85;
const simulationStep = 1000 / 60;
const passes = { surface: 0, height: 1, normals: 2 };

export function mountWaveViewer(viewer) {
  const stage = viewer.querySelector('[data-scene-stage]');
  const canvas = stage.querySelector('[data-scene-canvas]');
  const fallback = stage.querySelector('.scene-fallback');
  const actions = [...viewer.querySelectorAll('[data-scene-action]')];
  const start = stage.querySelector('[data-scene-start]');
  const status = viewer.querySelector('[data-scene-status]');
  const originalStatus = status.textContent.trim();
  const originalRole = stage.getAttribute('role');
  const pauseButton = actions.find(button => button.dataset.sceneAction === 'pause');
  const pauseLabel = pauseButton?.textContent.trim();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const options = { alpha: true, antialias: true, powerPreference: 'low-power' };
  const context = canvas.getContext('webgl2', options);

  function showFallback() {
    viewer.removeAttribute('data-scene-ready');
    canvas.hidden = true;
    fallback.hidden = false;
    for (const button of actions) button.hidden = true;
    if (start) start.hidden = true;
    stage.removeAttribute('tabindex');
    stage.removeAttribute('role');
    status.textContent = stage.dataset.sceneError || originalStatus;
  }
  if (!context) {
    showFallback();
    return;
  }

  const scene = new Scene();
  const camera = new OrthographicCamera(-6, 6, 5, -5, .1, 60);
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, context, ...options });
  } catch {
    showFallback();
    return;
  }
  renderer.setClearColor(0, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.debug.onShaderError = () => { throw new Error('Wave field shader compilation failed.'); };
  const field = createWaveField(renderer, scene);
  const ray = new Raycaster();
  const pointer = new Vector2();
  const point = new Vector3();
  const basin = new Plane(new Vector3(0, 1, 0), 0);
  let mode = 'surface';
  let azimuth = angle;
  let elevation = tilt;
  let paused = motion.matches;
  let visible = true;
  let unavailable = false;
  let frame = 0;
  let time = 0;
  let remainder = 0;
  let manualStep = false;
  let drag;

  function invalidate() {
    if (!frame && !unavailable && visible && !document.hidden) frame = requestAnimationFrame(render);
  }

  function updateControls() {
    const description = (paused && status.dataset.paused) || status.dataset[mode] || originalStatus;
    if (description !== status.textContent) status.textContent = description;
    for (const button of actions) {
      if (!button.hasAttribute('aria-pressed')) continue;
      const pressed = button === pauseButton ? paused : button.dataset.sceneAction === mode;
      button.setAttribute('aria-pressed', String(pressed));
    }
    if (pauseButton?.dataset.labelResume) pauseButton.textContent = paused ? pauseButton.dataset.labelResume : pauseLabel;
  }

  function render(now) {
    frame = 0;
    if (unavailable || !visible || document.hidden || context.isContextLost()) return;
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, width < 520 ? 1.1 : 1.5);
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      const aspect = width / height;
      const halfHeight = Math.max(4.70, 6.46 / aspect);
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.updateProjectionMatrix();
    }
    const radius = 18 * Math.cos(elevation);
    camera.position.set(radius * Math.sin(azimuth), 18 * Math.sin(elevation), radius * Math.cos(azimuth));
    camera.lookAt(0, -.045, 0);
    camera.updateMatrixWorld();

    try {
      if (paused) {
        if (manualStep) field.step();
      } else {
        remainder += time ? Math.min(now - time, simulationStep * 3) : simulationStep;
        while (remainder >= simulationStep) {
          field.step();
          remainder -= simulationStep;
        }
      }
      time = now;
      manualStep = false;
      renderer.render(scene, camera);
    } catch {
      unavailable = true;
      showFallback();
      return;
    }
    if (!viewer.hasAttribute('data-scene-ready')) {
      const focusStage = document.activeElement === start;
      canvas.hidden = false;
      fallback.hidden = true;
      if (start) start.hidden = true;
      for (const button of actions) button.hidden = false;
      stage.setAttribute('tabindex', '0');
      if (originalRole) stage.setAttribute('role', originalRole);
      viewer.setAttribute('data-scene-ready', '');
      updateControls();
      if (focusStage) stage.focus({ preventScroll: true });
    }
    if (!paused) invalidate();
  }

  function pulse(u, v) {
    field.pulse(u, v);
    manualStep = true;
    invalidate();
  }

  function action(kind) {
    if (!viewer.hasAttribute('data-scene-ready')) return;
    if (Object.hasOwn(passes, kind)) {
      mode = kind;
      field.setMode(passes[mode]);
    } else if (kind === 'pause') {
      paused = !paused;
      time = 0;
    } else if (kind === 'reset') {
      field.reset();
      azimuth = angle;
      elevation = tilt;
      time = 0;
      remainder = 0;
    } else if (kind === 'pulse') {
      pulse(.5, .5);
    } else if (kind === 'left' || kind === 'right') {
      azimuth += kind === 'left' ? -.15 : .15;
    }
    updateControls();
    invalidate();
  }

  for (const button of actions) button.addEventListener('click', () => action(button.dataset.sceneAction));
  const keyActions = { ArrowLeft: 'left', ArrowRight: 'right', Home: 'reset', ' ': 'pulse', p: 'pause' };
  stage.addEventListener('keydown', event => {
    if (!viewer.hasAttribute('data-scene-ready') || event.altKey || event.ctrlKey || event.metaKey || !keyActions[event.key]) return;
    event.preventDefault();
    action(keyActions[event.key]);
  });

  stage.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0 || !event.isPrimary || !viewer.hasAttribute('data-scene-ready')) return;
    const touch = event.pointerType === 'touch';
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, touch, intent: 'tap' };
    if (!touch) stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (drag.intent === 'tap') {
      if (Math.hypot(dx, dy) < 7) return;
      drag.intent = drag.touch && Math.abs(dy) > Math.abs(dx) ? 'scroll' : 'orbit';
      if (drag.intent === 'orbit' && drag.touch) stage.setPointerCapture(event.pointerId);
    }
    if (drag.intent !== 'orbit') return;
    azimuth -= dx * .009;
    if (!drag.touch) elevation = Math.max(.54, Math.min(1.23, elevation + dy * .007));
    drag.x = event.clientX;
    drag.y = event.clientY;
    invalidate();
  });
  stage.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    const tap = drag.intent === 'tap';
    drag = undefined;
    if (!tap) return;
    const bounds = stage.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    ray.setFromCamera(pointer, camera);
    if (!ray.ray.intersectPlane(basin, point)) return;
    const u = point.x / fieldWidth + .5;
    const v = .5 - point.z / fieldWidth;
    if (u >= .02 && u <= .98 && v >= .02 && v <= .98) pulse(u, v);
  });
  function cancelDrag(event) {
    if (drag?.id === event.pointerId) drag = undefined;
  }
  stage.addEventListener('pointercancel', cancelDrag);
  stage.addEventListener('lostpointercapture', cancelDrag);

  function stopFrame() {
    cancelAnimationFrame(frame);
    frame = 0;
    time = 0;
    remainder = 0;
  }
  const observer = 'IntersectionObserver' in window && new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) invalidate();
    else stopFrame();
  });
  observer?.observe?.(stage);
  const geometryObserver = 'ResizeObserver' in window && new ResizeObserver(invalidate);
  geometryObserver?.observe?.(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFrame();
    else invalidate();
  });
  motion.addEventListener('change', () => {
    paused = motion.matches;
    updateControls();
    invalidate();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    stopFrame();
    unavailable = true;
    drag = undefined;
    showFallback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    unavailable = false;
    field.reset();
    invalidate();
  });
  window.addEventListener('pagehide', event => {
    stopFrame();
    if (!event.persisted) {
      observer?.disconnect?.();
      geometryObserver?.disconnect?.();
      field.dispose();
      renderer.dispose();
    }
  });
  window.addEventListener('pageshow', invalidate);
  window.addEventListener('resize', invalidate);
  invalidate();
}
