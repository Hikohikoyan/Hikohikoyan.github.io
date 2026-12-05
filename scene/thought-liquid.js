import {
  Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer,
} from 'three';

const vertexShader = /* glsl */ `
  void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const fragmentShader = /* glsl */ `
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uPosition;
  uniform float uRippleTime;
  uniform vec3 uPointer;
  uniform vec4 uRipples[4];

  float ellipsoid(vec2 p, vec2 center, vec2 radii) {
    return (length((p - center) / radii) - 1.0) * min(radii.x, radii.y);
  }

  float smoothUnion(float a, float b, float radius) {
    float blend = clamp(0.5 + (b - a) / (2.0 * radius), 0.0, 1.0);
    return mix(b, a, blend) - radius * blend * (1.0 - blend);
  }

  float liquidSdf(vec2 p, float aspect, float time) {
    float spread = min(aspect, 1.8);
    float shift = uPosition * 0.13;
    float upper = ellipsoid(p, vec2(-0.50 * spread + shift, 0.49 + 0.16 * sin(time)), vec2(0.71, 0.52));
    float middle = ellipsoid(p, vec2(-0.17 * spread + 0.23 * sin(time * 0.92), 0.12), vec2(0.62, 0.54));
    float lower = ellipsoid(p, vec2(0.43 * spread + shift, -0.36 + 0.13 * cos(time * 0.81)), vec2(0.82, 0.60));
    float right = ellipsoid(p, vec2(0.67 * spread + 0.19 * cos(time * 0.71), 0.30 + 0.16 * sin(time)), vec2(0.43, 0.59));
    return smoothUnion(smoothUnion(upper, middle, 0.30), smoothUnion(lower, right, 0.23), 0.36);
  }

  float grainHash(vec2 p) {
    vec3 q = fract(vec3(p.x, p.y, p.x) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float noise(vec2 p) {
    vec2 corner = floor(p);
    vec2 f = fract(p);
    vec2 blend = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(grainHash(corner), grainHash(corner + vec2(1.0, 0.0)), blend.x),
      mix(grainHash(corner + vec2(0.0, 1.0)), grainHash(corner + vec2(1.0)), blend.x),
      blend.y
    );
  }

  float inkWash(vec2 p, float time) {
    vec2 flow = vec2(noise(p * 1.7 + 0.1 * time), noise(p * 2.1 - 0.12 * time));
    vec2 q = p * 2.2 + flow * 1.5;
    float wash = 0.67 * noise(q) + 0.24 * noise(q * 2.3 + vec2(7.0, 5.0));
    return wash + 0.09 * noise(q * 5.1);
  }

  void main() {
    float axis = min(uResolution.x, uResolution.y);
    vec2 p = (2.0 * gl_FragCoord.xy - uResolution) / axis;
    float time = uTime * 0.48;
    float aspect = uResolution.x / uResolution.y;
    vec2 stretch = uResolution / axis;
    vec2 refraction = vec2(0.0);
    float caustic = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 ripple = uRipples[i];
      float age = uRippleTime - ripple.z;
      if (ripple.w == 0.0 || age > 2.0) continue;
      vec2 fromCenter = p - (ripple.xy * 2.0 - 1.0) * stretch;
      float r = length(fromCenter);
      float wavefront = r - age * 0.49;
      float packet = exp(-wavefront * wavefront * 63.0);
      float envelope = ripple.w * packet * smoothstep(0.0, 0.10, age) * (1.0 - smoothstep(0.16, 2.0, age));
      float wave = cos(wavefront * 30.0) * envelope;
      refraction += fromCenter * (wave * 0.039 / max(r, 0.035));
      caustic += abs(wave) * (0.40 + 0.60 * smoothstep(-0.08, 0.04, wavefront));
    }
    vec2 fromPointer = p - (uPointer.xy * 2.0 - 1.0) * stretch;
    refraction += fromPointer * (0.085 * uPointer.z * exp(-dot(fromPointer, fromPointer) * 5.0));
    vec2 warp = vec2(sin(p.y * 2.8 + time * 0.52), sin(p.x * 2.4 - time * 0.67));
    vec2 q = p + warp * 0.042 + refraction;
    float distance = liquidSdf(q, aspect, time);
    float antiAlias = max(fwidth(distance), 0.0015);
    float filled = 1.0 - smoothstep(-antiAlias, antiAlias, distance);
    vec2 gradient = normalize(vec2(dFdx(distance), dFdy(distance)) + vec2(0.00001));
    float light = 0.5 + 0.5 * dot(gradient, normalize(vec2(-0.75, 1.0)));

    // The ink texture refracts at the meniscus and folds under the ripple packets.
    vec2 bent = q + gradient * (0.072 * exp(-abs(distance) * 6.7));
    float wash = inkWash(bent + refraction * 1.25, time);
    float pigment = smoothstep(0.27, 0.68, wash);
    float diffuse = mix(0.015, 0.098, pigment) * filled;
    float paperWash = (0.011 + pigment * 0.018) * (1.0 - filled * 0.5);
    float brokenRim = mix(0.50, 1.0, smoothstep(0.3, 0.65, wash));
    float contour = exp(-abs(distance) * 54.0) * (0.070 + 0.31 * pow(light, 3.0)) * brokenRim;
    float innerRim = exp(-abs(distance + 0.057) * 33.0) * filled * (0.015 + 0.065 * light);
    float softGlow = exp(-abs(distance) * 6.7) * (0.022 + 0.067 * light);
    float rippleLight = min(caustic, 1.1) * (0.09 + filled * 0.10 + light * 0.025);
    float vignette = 1.0 - 0.64 * smoothstep(0.25, 1.54, length(p / vec2(max(aspect, 1.0), 1.0)));
    float exposure = (paperWash + diffuse + contour + innerRim + softGlow + rippleLight) * vignette;
    vec3 silver = vec3(0.84, 0.92, 0.98);
    gl_FragColor = vec4(vec3(0.022, 0.026, 0.032) + exposure * silver, 1.0);
  }
`;

export function setupThoughtLiquid(canvas) {
  if (!canvas) return null;

  const attributes = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' };
  let renderer;
  try {
    const context = canvas.getContext('webgl2', attributes);
    if (context) renderer = new WebGLRenderer({ canvas, context, ...attributes });
  } catch {
    // The card renderer can keep working if GPU drawing is blocked.
  }
  if (!renderer) {
    canvas.hidden = true;
    return null;
  }

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const stage = canvas.parentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const channels = Array.from({ length: 4 }, () => new Vector4());
  const uniforms = {
    uResolution: { value: new Vector2(1, 1) },
    uTime: { value: 0 },
    uPosition: { value: 0 },
    uRippleTime: { value: 0 },
    uPointer: { value: new Vector3(0.5, 0.5, 0) },
    uRipples: { value: channels },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false });
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  const clockStart = performance.now();
  const pointer = new Vector3(0.5, 0.5, 0);
  const lastTrail = new Vector2(-1, -1);
  let channel = 0;
  let lastFrame = -Infinity;
  let lastSceneFrame = -Infinity;
  let trailAt = -Infinity;
  let lingerUntil = 0;
  let inputFrame = 0;
  let onscreen = true;
  let frameWidth = 0;
  let frameHeight = 0;

  function canPaint() {
    return onscreen && !document.hidden && !motion.matches && frameWidth && frameHeight &&
      stage.getClientRects().length > 0 && !renderer.getContext().isContextLost();
  }

  function paint(now) {
    if (now - lastFrame < 31) return;
    const delta = Math.min(60, now - lastFrame);
    lastFrame = now;
    uniforms.uPointer.value.lerp(pointer, 1 - Math.exp(-delta / 75));
    uniforms.uRippleTime.value = (now - clockStart) / 1000;
    renderer.render(scene, camera);
    if (!canvas.hasAttribute('data-liquid-ready')) {
      canvas.hidden = false;
      canvas.setAttribute('data-liquid-ready', '');
    }
  }

  function sustainInput(now) {
    inputFrame = 0;
    if (now - lastSceneFrame < 76 || !canPaint()) return;
    if (now >= lingerUntil) {
      uniforms.uPointer.value.copy(pointer);
      lastFrame = -Infinity;
      paint(now);
      return;
    }
    paint(now);
    inputFrame = requestAnimationFrame(sustainInput);
  }

  function wakeInput() {
    if (!inputFrame && performance.now() - lastSceneFrame >= 76) {
      inputFrame = requestAnimationFrame(sustainInput);
    }
  }

  function ripple(x, y, strength, now) {
    channels[channel].set(x, y, (now - clockStart) / 1000, strength);
    channel = (channel + 1) % channels.length;
    lingerUntil = now + 2050;
  }

  function samplePointer(event, pressed = false) {
    if (!event.isPrimary || !canPaint()) return;
    const bounds = stage.getBoundingClientRect();
    const x = (event.clientX - bounds.x) / bounds.width;
    const y = 1 - (event.clientY - bounds.y) / bounds.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    if (pointer.z < 0.02) uniforms.uPointer.value.set(x, y, 0);
    pointer.set(x, y, pressed ? 1 : 0.58);
    const now = performance.now();
    const travel = Math.hypot((x - lastTrail.x) * bounds.width, (y - lastTrail.y) * bounds.height);
    if (pressed || (travel >= 54 && now - trailAt >= 140)) {
      ripple(x, y, pressed ? 0.98 : 0.48, now);
      lastTrail.set(x, y);
      trailAt = now;
    } else {
      lingerUntil = Math.max(lingerUntil, now + 210);
    }
    wakeInput();
  }

  function releasePointer() {
    pointer.z = 0;
    lingerUntil = Math.max(lingerUntil, performance.now() + 260);
    wakeInput();
  }

  stage.addEventListener('pointermove', samplePointer, { passive: true });
  stage.addEventListener('pointerdown', event => samplePointer(event, true), { passive: true });
  stage.addEventListener('pointerleave', releasePointer, { passive: true });
  stage.addEventListener('pointercancel', releasePointer, { passive: true });
  stage.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') releasePointer();
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { onscreen = entry.isIntersecting; }).observe(stage);
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    canvas.hidden = true;
    canvas.removeAttribute('data-liquid-ready');
  });
  canvas.addEventListener('webglcontextrestored', () => { lastFrame = -Infinity; });

  return {
    resize(width, height) {
      if (width === frameWidth && height === frameHeight) return;
      frameWidth = width;
      frameHeight = height;
      const ratio = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(680000 / (width * height)));
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      renderer.getDrawingBufferSize(uniforms.uResolution.value);
      lastFrame = -Infinity;
    },
    draw(time, position) {
      const now = performance.now();
      lastSceneFrame = now;
      if (!onscreen || renderer.getContext().isContextLost()) return;
      uniforms.uTime.value = time;
      uniforms.uPosition.value = position;
      paint(now);
    },
  };
}
