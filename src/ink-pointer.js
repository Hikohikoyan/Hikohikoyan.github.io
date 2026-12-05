(() => {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context || !document.body) return;

  canvas.setAttribute('data-ink-pointer', '');
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const particles = [];
  const ripples = [];
  const particleLimit = 44;
  const rippleLimit = 5;
  const wavePoints = 42;
  const fullTurn = Math.PI * 2;
  let frame = 0;
  let width = 0;
  let height = 0;
  let lastTrail;
  let pendingTouch;

  function canAnimate() {
    return !motion.matches && !document.hidden && !document.documentElement.hasAttribute('data-ambient-paused');
  }

  function resizeSurface() {
    const bounds = canvas.getBoundingClientRect();
    if (width === bounds.width && height === bounds.height) return;
    width = bounds.width;
    height = bounds.height;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1500000 / (width * height)));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  }

  function clearSurface() {
    cancelAnimationFrame(frame);
    frame = 0;
    particles.length = 0;
    ripples.length = 0;
    lastTrail = undefined;
    pendingTouch = undefined;
    context.clearRect(0, 0, width, height);
    canvas.removeAttribute('data-active');
  }

  function requestPaint() {
    if (frame || !canAnimate()) return;
    canvas.setAttribute('data-active', '');
    frame = requestAnimationFrame(paint);
  }

  function emitParticle(x, y, now, speed, remainderX = 0, remainderY = 0) {
    const angle = Math.random() * fullTurn;
    const pace = speed * (.28 + Math.random() * .72);
    particles.push({
      x, y, born: now,
      vx: Math.cos(angle) * pace + remainderX,
      vy: Math.sin(angle) * pace + remainderY,
      duration: 400 + Math.random() * 320,
      size: .45 + Math.random() * 1.05,
      brightness: .38 + Math.random() * .31,
    });
    if (particles.length > particleLimit) particles.shift();
  }

  function createRipple(x, y) {
    const now = performance.now();
    ripples.push({x, y, born: now, phase: Math.random() * fullTurn});
    if (ripples.length > rippleLimit) ripples.shift();
    for (let i = 0; i < 10; i += 1) emitParticle(x, y, now, 44);
    requestPaint();
  }

  function strokeWave(ripple, progress, radius, strength) {
    const opacity = (1 - progress) ** 1.8 * strength;
    context.beginPath();
    for (let point = 0; point <= wavePoints; point += 1) {
      const angle = point / wavePoints * fullTurn;
      const unevenness = 1 + .045 * Math.sin(angle * 5 + ripple.phase + progress * 6)
        + .025 * Math.sin(angle * 8 - ripple.phase - progress * 4);
      const x = ripple.x + Math.cos(angle) * radius * unevenness;
      const y = ripple.y + Math.sin(angle) * radius * unevenness * .92;
      if (point === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.strokeStyle = `rgba(193,205,211,${opacity * .22})`;
    context.lineWidth = 4.5;
    context.stroke();
    context.strokeStyle = `rgba(228,232,232,${opacity})`;
    context.lineWidth = .9;
    context.stroke();
  }

  function paint(now) {
    frame = 0;
    if (!canAnimate()) {
      clearSurface();
      return;
    }
    if (!width || !height) resizeSurface();
    context.clearRect(0, 0, width, height);

    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      const ripple = ripples[i];
      const progress = Math.max(0, now - ripple.born) / 1080;
      if (progress >= 1) {
        ripples.splice(i, 1);
        continue;
      }
      const spread = 1 - (1 - progress) ** 2.15;
      strokeWave(ripple, progress, 5 + spread * 125, .42);
      strokeWave(ripple, progress, 4 + spread * 92, .25);
      if (progress > .075) strokeWave(ripple, progress, 3 + spread * 61, .16);
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const particle = particles[i];
      const age = Math.max(0, now - particle.born);
      const progress = age / particle.duration;
      if (progress >= 1) {
        particles.splice(i, 1);
        continue;
      }
      const drift = age / 1000 * (1 - progress * .36);
      const x = particle.x + particle.vx * drift;
      const y = particle.y + particle.vy * drift + 18 * drift * drift;
      const fade = (1 - progress) ** 1.6 * particle.brightness;
      context.fillStyle = `rgba(201,214,219,${fade * .18})`;
      context.beginPath();
      context.arc(x, y, particle.size * 2.3, 0, fullTurn);
      context.fill();
      context.fillStyle = `rgba(237,241,241,${fade})`;
      context.beginPath();
      context.arc(x, y, particle.size, 0, fullTurn);
      context.fill();
    }

    if (ripples.length || particles.length) requestPaint();
    else canvas.removeAttribute('data-active');
  }

  window.addEventListener('pointermove', event => {
    if (!canAnimate() || !event.isPrimary) return;
    const x = event.clientX;
    const y = event.clientY;
    if (event.pointerType === 'touch') {
      if (pendingTouch?.id === event.pointerId && Math.hypot(x - pendingTouch.x, y - pendingTouch.y) > 12) pendingTouch = undefined;
      return;
    }

    const now = performance.now();
    if (!lastTrail || now - lastTrail.time > 100) {
      lastTrail = {x, y, time: now};
      emitParticle(x, y, now, 10);
      requestPaint();
      return;
    }
    const dx = x - lastTrail.x;
    const dy = y - lastTrail.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 5 || now - lastTrail.time < 18) return;
    const count = Math.min(4, Math.ceil(distance / 14));
    for (let i = 1; i <= count; i += 1) {
      const ratio = 1 - (count - i) * Math.min(1 / count, 18 / distance);
      emitParticle(lastTrail.x + dx * ratio, lastTrail.y + dy * ratio, now, 14, -dx / distance * 17, -dy / distance * 17);
    }
    lastTrail = {x, y, time: now};
    requestPaint();
  }, {passive: true});

  window.addEventListener('pointerdown', event => {
    if (!canAnimate() || !event.isPrimary || event.button !== 0) return;
    if (event.pointerType === 'touch') {
      pendingTouch = {id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now()};
    } else {
      createRipple(event.clientX, event.clientY);
    }
  }, {passive: true});

  window.addEventListener('pointerup', event => {
    if (pendingTouch?.id !== event.pointerId) return;
    if (canAnimate() && performance.now() - pendingTouch.time < 550
        && Math.hypot(event.clientX - pendingTouch.x, event.clientY - pendingTouch.y) <= 12) {
      createRipple(event.clientX, event.clientY);
    }
    pendingTouch = undefined;
  }, {passive: true});

  window.addEventListener('pointercancel', event => {
    if (pendingTouch?.id === event.pointerId) pendingTouch = undefined;
  }, {passive: true});
  window.addEventListener('resize', () => {
    width = 0;
    height = 0;
  }, {passive: true});
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearSurface(); });
  motion.addEventListener('change', () => { if (motion.matches) clearSurface(); });
})();
