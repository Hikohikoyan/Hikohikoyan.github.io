import { PerspectiveCamera, Scene } from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
import { setupThoughtLiquid } from './thought-liquid.js';

function setupThoughtCarousel(panel) {
  const list = panel.querySelector('.thought-grid');
  const stage = panel.querySelector('[data-thought-scene]');
  const viewport = panel.querySelector('[data-thought-viewport]');
  const liquidCanvas = viewport?.querySelector('[data-thought-liquid]');
  const mode = panel.querySelector('[data-thought-mode]');
  const play = panel.querySelector('[data-thought-rotate]');
  const previous = panel.querySelector('[data-thought-prev]');
  const next = panel.querySelector('[data-thought-next]');
  const counter = panel.querySelector('[data-thought-count]');
  const cards = list ? [...list.querySelectorAll(':scope > .thought-card')] : [];
  if (!stage || !viewport || !mode || !play || !previous || !next || !counter || cards.length < 2) return;
  if (!CSS.supports('transform-style', 'preserve-3d')) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 1, 6000);
  const renderer = new CSS3DRenderer();
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.inset = '0';
  renderer.domElement.style.zIndex = '1';
  viewport.append(renderer.domElement);
  const objects = cards.map(card => {
    const frame = document.createElement('ul');
    frame.className = 'thought-spatial-object';
    frame.setAttribute('role', 'list');
    const object = new CSS3DObject(frame);
    scene.add(object);
    return { card, frame, object };
  });

  const count = cards.length;
  const autoDelay = 5400;
  const cadence = 0.62;
  const wrap = value => ((value % count) + count) % count;
  const distance = (index, base) => wrap(index - base + count / 2) - count / 2;
  let spatial = false;
  let visible = false;
  let paused = false;
  let hovered = false;
  let frameHandle = 0;
  let lastFrame = 0;
  let time = 0;
  let bobTime = 0;
  let autoAt = 0;
  let wheelAt = -Infinity;
  let wheelTravel = 0;
  let wheelAdvanced = false;
  let position = 0;
  let target = 0;
  let selected = -1;
  let pitch = 260;
  let width = 0;
  let height = 0;
  let depth = 0;
  let liquid;

  viewport.tabIndex = 0;

  function nextAuto() {
    autoAt = performance.now() + autoDelay;
  }

  function stopFrame() {
    cancelAnimationFrame(frameHandle);
    frameHandle = 0;
    lastFrame = 0;
  }

  function schedule() {
    if (!frameHandle && spatial && visible && !document.hidden) frameHandle = requestAnimationFrame(tick);
  }

  function updateSelected() {
    const index = wrap(Math.round(position));
    if (index === selected) return;
    const former = objects[selected];
    if (former?.card.contains(document.activeElement)) viewport.focus({ preventScroll: true });
    selected = index;
    for (const [slot, { card, frame }] of objects.entries()) {
      const active = slot === selected;
      frame.toggleAttribute('data-active', active);
      frame.toggleAttribute('data-side', !active);
      frame.setAttribute('aria-hidden', String(!active));
      card.inert = !active;
    }
    counter.value = (selected + 1) + ' / ' + count;
  }

  function draw(drawCards = true) {
    if (!spatial || !width || !height) return;
    if (!motion.matches && visible && !document.hidden) {
      if (liquid === undefined) liquid = setupThoughtLiquid(liquidCanvas);
      liquid?.resize(width, height);
      liquid?.draw(time, Math.sin(position * 2 * Math.PI / count));
    }
    if (!drawCards) return;
    updateSelected();
    for (const [slot, { frame, object }] of objects.entries()) {
      const offset = distance(slot, position);
      const phase = offset * cadence;
      const edge = Math.abs(offset);
      frame.hidden = edge >= 2.2;
      if (frame.hidden) continue;

      const bob = motion.matches ? 0 : Math.sin(bobTime * 1.4 + slot * 1.6);
      const sideLift = Math.min(edge, 1.7) * 10;
      object.position.set(
        Math.sin(phase) * pitch / Math.sin(cadence),
        bob * (edge < .5 ? 6 : 9) + sideLift,
        (Math.cos(phase) - 1) * depth
      );
      object.rotation.set(bob * .021, phase * -.33, -phase * .043);
      frame.style.opacity = String(Math.min(1, Math.max(0, (2.2 - edge) * 1.6)));
      frame.style.filter = edge < 0.45 ? '' : `blur(${Math.min(4, (edge - 0.45) * 3.15).toFixed(2)}px)`;
    }
    renderer.render(scene, camera);
  }

  function measure() {
    const bounds = viewport.getBoundingClientRect();
    width = Math.round(bounds.width);
    height = Math.round(bounds.height);
    if (!(width && height)) return;
    const cardWidth = Math.round(Math.min(448, width * (width < 485 ? .82 : .64)));
    pitch = Math.max(cardWidth * 1.04, Math.min(width * .36, 452));
    depth = Math.min(width * .63, 295);
    camera.aspect = width / height;
    camera.position.z = height / (2 * Math.tan(camera.fov * Math.PI / 360));
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    for (const { frame } of objects) frame.style.width = cardWidth + 'px';
    draw();
  }

  function tick(now) {
    frameHandle = 0;
    if (!spatial || !visible || document.hidden) return;
    const dt = lastFrame ? Math.min(.05, (now - lastFrame) / 1000) : 0;
    lastFrame = now;
    const interacting = hovered || viewport.contains(document.activeElement);
    const float = !paused && !motion.matches;
    if (float) {
      time += dt * (interacting ? 0.55 : 1);
      if (!interacting) bobTime += dt;
      if (!interacting && now >= autoAt) {
        target = Math.round(target) + 1;
        nextAuto();
      }
    }

    const oldPosition = position;
    position = motion.matches ? target : position + (target - position) * (1 - Math.exp(-9 * dt));
    if (Math.abs(position - target) < .001) {
      position = target;
      if (Math.abs(position) > count * 2) {
        target = position = wrap(position);
      }
    }
    const moving = Math.abs(position - target) > .001;
    if (float || moving || oldPosition !== position) draw(!interacting || moving || oldPosition !== position);
    if (float || moving) schedule();
    else lastFrame = 0;
  }

  function updatePlay() {
    play.hidden = motion.matches;
    play.textContent = paused ? play.dataset.resumeLabel : play.dataset.pauseLabel;
  }

  function showSpatial(nextMode) {
    if (spatial === nextMode) return;
    spatial = nextMode;
    panel.toggleAttribute('data-thought-spatial', spatial);
    mode.setAttribute('aria-expanded', String(spatial));
    mode.textContent = spatial ? mode.dataset.listLabel : mode.dataset.spatialLabel;
    if (!spatial) {
      stopFrame();
      hovered = false;
      wheelAt = -Infinity;
      if (stage.contains(document.activeElement)) mode.focus({ preventScroll: true });
      for (const { card } of objects) card.inert = false;
      list.append(...cards);
      stage.hidden = true;
      list.hidden = false;
      return;
    }

    for (const { card, frame } of objects) frame.append(card);
    selected = -1;
    list.hidden = true;
    stage.hidden = false;
    if (liquidCanvas && motion.matches) liquidCanvas.hidden = true;
    position = target = Math.round(target);
    nextAuto();
    measure();
    schedule();
  }

  function step(delta) {
    target = Math.round(target) + delta;
    nextAuto();
    if (motion.matches) {
      position = target;
      draw();
    }
    schedule();
  }

  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  mode.addEventListener('click', () => showSpatial(!spatial));
  play.addEventListener('click', () => {
    paused = !paused;
    updatePlay();
    nextAuto();
    schedule();
  });

  viewport.addEventListener('keydown', event => {
    if (event.target !== viewport || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });

  viewport.addEventListener('click', event => {
    const item = event.target.closest('.thought-spatial-object');
    const slot = objects.findIndex(({ frame }) => frame === item);
    if (slot < 0) return;
    if (slot === selected) {
      if (!event.target.closest('a, button') && !window.getSelection()?.toString() &&
          !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        objects[slot].card.querySelector('a[href]')?.click();
      }
      return;
    }
    event.preventDefault();
    viewport.focus({ preventScroll: true });
    step(distance(slot, Math.round(target)));
  });

  viewport.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') hovered = true;
  });
  viewport.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    hovered = false;
    nextAuto();
    schedule();
  });

  viewport.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    const delta = horizontal ? event.deltaX : event.deltaY;
    if (!delta || !event.cancelable) return;
    event.preventDefault();
    const now = performance.now();
    if (now - wheelAt > 185) {
      wheelTravel = 0;
      wheelAdvanced = false;
    }
    wheelAt = now;
    if (wheelAdvanced) return;
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
    wheelTravel += delta * units;
    if (Math.abs(wheelTravel) >= 35) {
      wheelAdvanced = true;
      step(Math.sign(wheelTravel));
    }
  }, { passive: false });

  stage.addEventListener('focusout', () => {
    nextAuto();
    schedule();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) showSpatial(false);
    updatePlay();
    nextAuto();
    schedule();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFrame();
    else {
      nextAuto();
      schedule();
    }
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .2;
      if (visible) {
        nextAuto();
        measure();
        schedule();
      } else {
        stopFrame();
      }
    }, { threshold: [0, .2] }).observe(stage);
  } else {
    visible = true;
  }
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(viewport);
  else window.addEventListener('resize', measure);

  mode.hidden = false;
  updatePlay();
  if (!motion.matches) showSpatial(true);
}

for (const panel of document.querySelectorAll('[data-thoughts]')) setupThoughtCarousel(panel);
