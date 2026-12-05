(() => {
  const canvas = document.querySelector('[data-wall-atmosphere]');
  if (!canvas) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');
  const wall = document.querySelector('[data-wall]');
  const pixelBudget = 540000;
  const waveCount = 3;
  const waveLife = 1.8;
  const waves = [];
  const samples = new Float32Array(waveCount * 4);
  const start = performance.now();
  let gl;
  let scene;
  let unavailable = false;
  let frame = 0;
  let lastFrame = -Infinity;
  let resizeNeeded = true;
  let lastWake = -Infinity;
  let lastPointer;
  let touchStart;

  const vertex = `#version 300 es
    void main() {
      vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
    }
  `;

  const fragment = `#version 300 es
    precision highp float;
    uniform vec2 resolution;
    uniform float time;
    uniform float travel;
    uniform vec4 waves[3];
    out vec4 color;

    float hash(vec2 p) {
      vec3 q = fract(vec3(p.x, p.y, p.x) * 0.1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }

    float noise(vec2 p) {
      vec2 corner = floor(p);
      vec2 f = fract(p);
      vec2 t = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(corner), hash(corner + vec2(1.0, 0.0)), t.x),
        mix(hash(corner + vec2(0.0, 1.0)), hash(corner + vec2(1.0, 1.0)), t.x), t.y
      );
    }

    float ellipse(vec2 p, vec2 center, vec2 radii) {
      return (length((p - center) / radii) - 1.0) * min(radii.x, radii.y);
    }

    float smoothUnion(float a, float b, float radius) {
      float h = clamp(0.5 + (b - a) / (2.0 * radius), 0.0, 1.0);
      return mix(b, a, h) - radius * h * (1.0 - h);
    }

    float liquid(vec2 p, vec2 aspect, float phase) {
      float shift = sin(travel + phase * 0.42) * 0.17;
      float first = ellipse(p, aspect * vec2(-0.72, 0.59 + shift), vec2(0.96, 0.53));
      float bridge = ellipse(p, aspect * vec2(-0.27 + shift, 0.19), vec2(0.67, 0.49));
      float lower = ellipse(p, aspect * vec2(0.21, -0.48 + shift), vec2(0.89, 0.59));
      float end = ellipse(p, aspect * vec2(0.68 + shift, -0.35), vec2(0.67, 0.75));
      return smoothUnion(smoothUnion(first, bridge, 0.31), smoothUnion(lower, end, 0.32), 0.33);
    }

    void main() {
      float axis = min(resolution.x, resolution.y);
      vec2 aspect = resolution / axis;
      vec2 uv = gl_FragCoord.xy / resolution;
      vec2 p = (uv * 2.0 - 1.0) * aspect;
      float phase = time * 0.24;
      float caustic = 0.0;

      for (int i = 0; i < 3; i++) {
        vec4 wave = waves[i];
        if (wave.w <= 0.0) continue;
        vec2 displacement = p - (wave.xy * 2.0 - 1.0) * aspect;
        float radius = length(displacement);
        float front = radius - wave.z * 0.60;
        float packet = exp(-front * front * 78.0);
        float lifetime = smoothstep(0.0, 0.09, wave.z) * (1.0 - smoothstep(0.12, 1.8, wave.z));
        float oscillation = cos(front * 24.0) * packet * lifetime * wave.w;
        p += displacement * (oscillation * 0.056 / max(radius, 0.035));
        caustic += abs(oscillation);
      }

      vec2 drift = vec2(noise(p * 1.7 + phase), noise(p.yx * 1.4 - phase));
      vec2 distorted = p + (drift - 0.5) * 0.24;
      float distance = liquid(distorted, aspect, phase);
      float filled = 1.0 - smoothstep(-0.03, 0.045, distance);
      vec2 surface = vec2(dFdx(distance), dFdy(distance));
      vec2 normal = normalize(surface + vec2(0.00001));
      float angle = dot(normal, vec2(-0.57, 0.82)) * 0.5 + 0.5;
      vec2 wash = distorted * 2.65 + drift * 1.38 + normal * (0.14 * exp(-abs(distance) * 8.0));
      float pigment = noise(wash) * 0.72 + 0.28 * noise(wash * 2.6 + 11.2);
      float shade = smoothstep(0.18, 0.80, pigment);
      float edge = exp(-abs(distance) * 46.0) * (0.015 + 0.117 * angle * angle) * (0.34 + 0.66 * shade);
      float diffusion = exp(-abs(distance) * 6.0) * (0.015 + 0.05 * angle);
      float fiber = (hash(floor(gl_FragCoord.xy)) - 0.5) * 0.013;
      float falloff = 1.0 - 0.49 * smoothstep(0.16, 0.73, length(uv - vec2(0.51, 0.44)));
      float light = 0.034 + falloff * (filled * (0.017 + shade * 0.060)
        + edge + diffusion + min(caustic, 1.3) * 0.064) + fiber;
      color = vec4(vec3(light * 0.96, light, light * 1.04), 1.0);
    }
  `;

  function shader(type, source) {
    const compiled = gl.createShader(type);
    gl.shaderSource(compiled, source);
    gl.compileShader(compiled);
    if (gl.getShaderParameter(compiled, gl.COMPILE_STATUS)) return compiled;
    gl.deleteShader(compiled);
    return null;
  }

  function prepare() {
    try {
      gl = canvas.getContext('webgl2', {
        alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'
      });
    } catch {
      return false;
    }
    if (!gl) return false;

    const vertexShader = shader(gl.VERTEX_SHADER, vertex);
    const fragmentShader = shader(gl.FRAGMENT_SHADER, fragment);
    const program = gl.createProgram();
    if (vertexShader && fragmentShader) {
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
    }
    if (vertexShader) gl.deleteShader(vertexShader);
    if (fragmentShader) gl.deleteShader(fragmentShader);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return false;
    }

    gl.useProgram(program);
    scene = {
      resolution: gl.getUniformLocation(program, 'resolution'),
      time: gl.getUniformLocation(program, 'time'),
      travel: gl.getUniformLocation(program, 'travel'),
      waves: gl.getUniformLocation(program, 'waves[0]')
    };
    resizeNeeded = true;
    return true;
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return false;
    const scale = Math.min(devicePixelRatio || 1, 1.15, Math.sqrt(pixelBudget / (width * height)));
    canvas.width = Math.max(1, Math.floor(width * scale));
    canvas.height = Math.max(1, Math.floor(height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(scene.resolution, canvas.width, canvas.height);
    resizeNeeded = false;
    return true;
  }

  function suspended() {
    return motion.matches || document.hidden ||
      document.documentElement.hasAttribute('data-ambient-paused') || gl?.isContextLost();
  }

  function paint(now) {
    frame = 0;
    if (suspended()) return;
    frame = requestAnimationFrame(paint);
    if (now - lastFrame < (coarse.matches ? 78 : 43) && !resizeNeeded) return;
    if (resizeNeeded && !resize()) return;

    lastFrame = now;
    samples.fill(0);
    while (waves.length && now - waves[0].started > waveLife * 1000) waves.shift();
    waves.forEach((wave, index) => {
      const slot = index * 4;
      samples[slot] = wave.x;
      samples[slot + 1] = wave.y;
      samples[slot + 2] = Math.max(0, now - wave.started) / 1000;
      samples[slot + 3] = wave.strength;
    });
    const offset = (wall?.scrollLeft || 0) + (wall?.scrollTop || 0) + window.scrollY;
    gl.uniform1f(scene.time, (now - start) / 1000);
    gl.uniform1f(scene.travel, offset * 0.00145 % (Math.PI * 2));
    gl.uniform4fv(scene.waves, samples);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!canvas.hasAttribute('data-atmosphere-ready')) canvas.setAttribute('data-atmosphere-ready', '');
  }

  function refresh() {
    if (suspended()) {
      cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    if (unavailable || frame) return;
    if (!scene && !prepare()) {
      unavailable = true;
      return;
    }
    frame = requestAnimationFrame(paint);
  }

  function wake(event, strength) {
    if (!scene || suspended() || !event.isPrimary) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const now = performance.now();
    if (strength < 0.8 && (now - lastWake < 160 ||
        lastPointer && Math.hypot(event.clientX - lastPointer.x, event.clientY - lastPointer.y) < 64)) return;
    lastPointer = { x: event.clientX, y: event.clientY };
    lastWake = now;
    waves.push({ x: event.clientX / width, y: 1 - event.clientY / height, started: now, strength });
    if (waves.length > waveCount) waves.shift();
  }

  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') wake(event, 0.46);
  }, { passive: true });
  window.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') {
      wake(event, 0.95);
    } else if (event.isPrimary) {
      touchStart = { x: event.clientX, y: event.clientY, time: performance.now() };
    }
  }, { passive: true });
  window.addEventListener('pointerup', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary || !touchStart) return;
    const travel = Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y);
    if (travel < 15 && performance.now() - touchStart.time < 700) wake(event, 0.95);
    touchStart = undefined;
  }, { passive: true });
  window.addEventListener('pointercancel', () => { touchStart = undefined; }, { passive: true });
  window.addEventListener('resize', () => { resizeNeeded = true; }, { passive: true });
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener('change', refresh);
  new MutationObserver(refresh).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-ambient-paused']
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    scene = null;
    canvas.removeAttribute('data-atmosphere-ready');
    refresh();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    unavailable = false;
    refresh();
  });
  refresh();
})();
