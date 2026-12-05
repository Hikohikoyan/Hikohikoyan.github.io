import {
  AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight,
  EdgesGeometry, ExtrudeGeometry, Group, LineBasicMaterial, LineDashedMaterial, LineSegments,
  Mesh, MeshStandardMaterial, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  Shape, SphereGeometry, Vector3, WebGLRenderer,
} from 'three';

function createClearanceView(canvas, sample, onCamera, onLost) {
  const options = { alpha: false, antialias: true, powerPreference: 'low-power' };
  const context = canvas.getContext('webgl2', options);
  if (!context || context.isContextLost()) return null;

  const renderer = new WebGLRenderer({ canvas, context, ...options });
  const scene = new Scene();
  scene.background = new Color(0x171717);
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 400);
  const { depth, nominal_height: height, part_width: width, stop_start: left, stop_end: stop,
    tab_width: tab, tab_height: tabHeight, tab_y: tabY, minimum_gap: minimum,
    reference_start: ref, start_a: first } = sample;
  const right = first + width;
  const center = new Vector3((left + right) / 2, depth / 2, height / 2 + 1);
  const projected = new Vector3();
  const viewport = canvas.parentElement;
  const inputs = new AbortController();
  const listener = { signal: inputs.signal };
  let active = false;
  let frame = 0;
  let azimuth = .45;
  let elevation = .64;
  let drag = null;

  scene.add(new AmbientLight(0xffffff, 1.18));
  const key = new DirectionalLight(0xffffff, 2.75);
  key.position.set(-26, 54, 32);
  const fill = new DirectionalLight(0xc7d6e9, .75);
  fill.position.set(40, 12, -35);
  scene.add(key, fill);

  const outlines = new LineBasicMaterial({ color: 0xaab3be });
  const baseMaterial = new MeshStandardMaterial({ color: 0x464a4e, roughness: .78 });
  const partMaterial = new MeshStandardMaterial({ color: 0x6d849a, roughness: .53 });
  function solid(geometry, material) {
    const mesh = new Mesh(geometry, material);
    mesh.add(new LineSegments(new EdgesGeometry(geometry), outlines));
    return mesh;
  }

  const fixed = solid(new BoxGeometry(stop - left, depth, height), baseMaterial);
  fixed.position.set((left + stop) / 2, depth / 2, height / 2);
  scene.add(fixed);

  // Extrude the same continuous plan outline as the SVG readout.
  const profile = new Shape();
  profile.moveTo(0, 0);
  profile.lineTo(width, 0);
  profile.lineTo(width, height);
  profile.lineTo(0, height);
  profile.lineTo(0, tabY + tabHeight);
  profile.lineTo(-tab, tabY + tabHeight);
  profile.lineTo(-tab, tabY);
  profile.lineTo(0, tabY);
  profile.closePath();
  const part = solid(new ExtrudeGeometry(profile, { depth, bevelEnabled: false }), partMaterial);
  part.rotation.x = Math.PI / 2;
  part.position.y = depth;
  scene.add(part);

  const referenceBox = new BoxGeometry(width, depth, height);
  const reference = new LineSegments(new EdgesGeometry(referenceBox), new LineDashedMaterial({
    color: 0xffffff, dashSize: .8, gapSize: .55, opacity: .62, transparent: true, depthTest: false,
  }));
  referenceBox.dispose();
  reference.position.set(ref + width / 2, depth / 2, height / 2);
  reference.computeLineDistances();
  reference.renderOrder = 2;
  scene.add(reference);

  const ground = new Mesh(new PlaneGeometry(right - left + 4, height + 8),
    new MeshStandardMaterial({ color: 0x242424, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(center.x, -.06, center.z);
  scene.add(ground);

  const zoneMaterial = new ShaderMaterial({
    uniforms: {
      size: { value: [minimum, height] },
      tint: { value: new Color(0x8e9fb0) },
    },
    vertexShader: `
      varying vec2 positionOnZone;
      void main() {
        positionOnZone = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec2 size;
      uniform vec3 tint;
      varying vec2 positionOnZone;
      void main() {
        vec2 millimetres = positionOnZone * size;
        float stripe = (millimetres.x + millimetres.y) * 0.54;
        float edge = abs(fract(stripe) - 0.5);
        float smoothing = fwidth(stripe);
        float hatch = 1.0 - smoothstep(0.12 - smoothing, 0.12 + smoothing, edge);
        gl_FragColor = vec4(tint, mix(0.12, 0.82, hatch));
        #include <colorspace_fragment>
      }`,
    transparent: true,
  });
  const zone = new Mesh(new PlaneGeometry(minimum, height), zoneMaterial);
  zone.rotation.x = -Math.PI / 2;
  zone.position.set(stop + minimum / 2, 0, height / 2);
  scene.add(zone);

  const measure = new Group();
  const linePositions = new BufferAttribute(new Float32Array(18), 3);
  const lineGeometry = new BufferGeometry().setAttribute('position', linePositions);
  const measurementMaterial = new LineBasicMaterial({ color: 0xffffff });
  const ruler = new LineSegments(lineGeometry, measurementMaterial);
  ruler.frustumCulled = false;
  const dotGeometry = new SphereGeometry(.33, 8, 6);
  const dotMaterial = new MeshStandardMaterial({ color: 0xffffff, emissive: 0x777777 });
  const stopDot = new Mesh(dotGeometry, dotMaterial);
  const tipDot = new Mesh(dotGeometry, dotMaterial);
  const rulerZ = height + 3.35;
  stopDot.position.set(stop, .19, rulerZ);
  measure.add(ruler, stopDot, tipDot);
  scene.add(measure);

  function render() {
    frame = 0;
    const w = viewport.clientWidth;
    const h = viewport.clientHeight;
    if (!active || !w || !h) return;
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.6);
    if (canvas.width !== Math.floor(w * pixelRatio) || canvas.height !== Math.floor(h * pixelRatio)) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(w, h, false);
    }
    const horizontal = 90 * Math.cos(elevation);
    camera.position.set(center.x + horizontal * Math.sin(azimuth), center.y + 90 * Math.sin(elevation),
      center.z + horizontal * Math.cos(azimuth));
    camera.up.set(0, elevation >= Math.PI / 2 ? 0 : 1, elevation >= Math.PI / 2 ? -1 : 0);
    camera.lookAt(center);
    camera.updateMatrixWorld();

    let maxX = 0;
    let maxY = 0;
    for (const x of [left - 2, right + 2]) {
      for (const y of [0, depth]) {
        for (const z of [-2, height + 5]) {
          projected.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
          maxX = Math.max(maxX, Math.abs(projected.x));
          maxY = Math.max(maxY, Math.abs(projected.y));
        }
      }
    }
    const aspect = w / h;
    const halfHeight = Math.max(maxY, maxX / aspect) * 1.09;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function schedule() {
    if (active && !frame) frame = requestAnimationFrame(render);
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    drag = { id: event.pointerId, x: event.clientX, azimuth };
    canvas.setPointerCapture(event.pointerId);
  }, listener);
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const delta = event.clientX - drag.x;
    if (Math.abs(delta) < 3) return;
    azimuth = drag.azimuth - delta * .012;
    if (elevation >= Math.PI / 2) elevation = .64;
    onCamera(null);
    schedule();
  }, listener);
  for (const type of ['pointercancel', 'lostpointercapture', 'pointerup']) {
    canvas.addEventListener(type, event => {
      if (event.pointerId === drag?.id) drag = null;
    }, listener);
  }
  canvas.addEventListener('webglcontextlost', onLost, listener);
  const resize = new ResizeObserver(schedule);
  resize.observe(viewport);

  return {
    update({ movingStart, tip, fails }) {
      part.position.x = movingStart;
      tipDot.position.set(tip, .19, rulerZ);
      linePositions.array.set([
        stop, .19, rulerZ, tip, .19, rulerZ,
        stop, .14, height + .46, stop, .14, rulerZ,
        tip, .14, tabY + tabHeight, tip, .14, rulerZ,
      ]);
      linePositions.needsUpdate = true;
      measurementMaterial.color.set(fails ? 0xffbbab : 0xffffff);
      dotMaterial.color.copy(measurementMaterial.color);
      zoneMaterial.uniforms.tint.value.set(fails ? 0xe88773 : 0x8e9fb0);
      schedule();
    },
    setCamera(mode) {
      azimuth = mode === 'top' ? 0 : .45;
      elevation = mode === 'top' ? Math.PI / 2 : .64;
      onCamera(mode);
      schedule();
    },
    setActive(value) {
      active = value;
      schedule();
    },
    dispose() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      inputs.abort();
      const geometries = new Set();
      const materials = new Set();
      scene.traverse(item => {
        if (item.geometry) geometries.add(item.geometry);
        if (item.material) materials.add(item.material);
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      renderer.dispose();
    },
  };
}

window.HikoCadClearanceView = createClearanceView;
