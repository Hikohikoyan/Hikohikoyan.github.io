import {
  BoxGeometry, BufferGeometry, CylinderGeometry, DataTexture, EdgesGeometry, GridHelper, Group,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, NearestFilter, OrthographicCamera,
  PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, UnsignedByteType, Vector3, WebGLRenderTarget,
} from 'three';

const resolution = 192;
export const fieldWidth = 8;
const texel = 1 / resolution;
const fieldHeight = 1.02;
const barriers = [
  { u: .35, v: .60, radius: .065 },
  { u: .62, v: .43, radius: .046 },
];

const packedState = `
  float unpackHeight(vec2 encoded) {
    vec2 bytes = floor(encoded * 255.0 + 0.5);
    return (bytes.x * 256.0 + bytes.y - 32768.0) / 32767.0;
  }
  vec2 packHeight(float height) {
    float code = floor(clamp(height * 32767.0 + 32768.0, 0.0, 65535.0) + 0.5);
    return vec2(floor(code / 256.0), mod(code, 256.0)) / 255.0;
  }
`;

const waveStep = `
  varying vec2 uvField;
  uniform sampler2D state;
  uniform float texel;
  uniform vec3 impulse;
  uniform vec3 sourceA;
  uniform vec3 sourceB;
  ${packedState}

  bool solid(vec2 p) {
    return distance(p, vec2(${barriers[0].u}, ${barriers[0].v})) < ${barriers[0].radius}
        || distance(p, vec2(${barriers[1].u}, ${barriers[1].v})) < ${barriers[1].radius};
  }
  float sampleCell(vec2 p, float current) {
    return solid(p) ? current : unpackHeight(texture2D(state, p).rg);
  }
  float pressure(vec3 emitter) {
    vec2 offset = uvField - emitter.xy;
    return emitter.z * exp(-dot(offset, offset) * 1700.0);
  }

  void main() {
    vec2 x = vec2(texel, 0.0);
    vec2 y = vec2(0.0, texel);
    vec4 history = texture2D(state, uvField);
    float current = unpackHeight(history.rg);
    float previous = unpackHeight(history.ba);
    float laplacian = sampleCell(uvField - x, current) + sampleCell(uvField + x, current)
                    + sampleCell(uvField - y, current) + sampleCell(uvField + y, current) - 4.0 * current;
    vec2 edge = min(uvField, 1.0 - uvField);
    float sponge = 1.0 - smoothstep(0.0, .10, min(edge.x, edge.y));
    float damping = .012 + .19 * sponge * sponge;
    // Second-order time integration, four-neighbor Laplacian. Courant squared = 0.35.
    float next = (2.0 - damping) * current - (1.0 - damping) * previous
               + .35 * laplacian + pressure(impulse) + pressure(sourceA) + pressure(sourceB);
    if (solid(uvField)) next = 0.0;
    gl_FragColor = vec4(packHeight(next), history.rg);
  }
`;

const surfaceVertex = `
  varying vec2 uvField;
  varying vec3 positionWorld;
  varying float heightField;
  varying vec3 normalWorld;
  uniform sampler2D state;
  uniform float texel;
  uniform float cellSize;
  uniform float displacement;
  ${packedState}

  // Decode the signed values before interpolating across the byte carry.
  float heightAt(vec2 uv) {
    vec2 p = uv / texel - .5;
    vec2 cell = (floor(p) + .5) * texel;
    vec2 blend = fract(p);
    float sw = unpackHeight(texture2D(state, cell).rg);
    float se = unpackHeight(texture2D(state, cell + vec2(texel, 0.0)).rg);
    float nw = unpackHeight(texture2D(state, cell + vec2(0.0, texel)).rg);
    float ne = unpackHeight(texture2D(state, cell + vec2(texel)).rg);
    return mix(mix(sw, se, blend.x), mix(nw, ne, blend.x), blend.y);
  }

  void main() {
    uvField = uv;
    heightField = heightAt(uv);
    vec2 dx = vec2(texel, 0.0);
    vec2 dz = vec2(0.0, texel);
    float dX = (heightAt(uv - dx) - heightAt(uv + dx)) * displacement;
    float dZ = (heightAt(uv + dz) - heightAt(uv - dz)) * displacement;
    normalWorld = normalize(vec3(dX, 2.0 * cellSize, dZ));
    vec3 point = position + vec3(0.0, heightField * displacement, 0.0);
    vec4 world = modelMatrix * vec4(point, 1.0);
    positionWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const surfaceFragment = `
  varying vec2 uvField;
  varying vec3 positionWorld;
  varying float heightField;
  varying vec3 normalWorld;
  uniform int mode;

  float line(float coordinate) {
    float width = max(fwidth(coordinate), .001);
    return 1.0 - smoothstep(width * .20, width * 1.25, abs(fract(coordinate + .5) - .5));
  }

  void main() {
    float height = heightField;
    vec3 normal = normalize(normalWorld);
    vec3 sight = normalize(cameraPosition - positionWorld);
    vec3 reflection = reflect(-sight, normal);
    float fresnel = pow(1.0 - max(dot(normal, sight), 0.0), 4.0);

    // Analytic studio panels reflect through the same reconstructed normal used by the diagnostics.
    vec2 panelOffset = (reflection.xz - vec2(.36, -.02)) * vec2(4.5, 1.7);
    float stripOffset = (reflection.z + .63 + reflection.x * .14) * 9.0;
    float softbox = exp(-dot(panelOffset, panelOffset));
    float strip = exp(-stripOffset * stripOffset);
    float keyLight = pow(max(dot(normal, normalize(vec3(.37, .9, .21))), 0.0), 6.0);
    float crest = smoothstep(.045, .31, height);
    vec3 shaded = vec3(.011, .041, .060) + keyLight * vec3(.016, .033, .039)
                + softbox * vec3(.31, .52, .67) + strip * vec3(.56, .54, .40)
                + fresnel * vec3(.15, .28, .37) + crest * vec3(.052, .035, .013);
    float contour = line(height * 22.0) * smoothstep(.008, .055, abs(height));
    vec3 positive = mix(vec3(.102, .032, .086), vec3(.96, .42, .079), smoothstep(0.0, .35, height));
    vec3 negative = mix(vec3(.039, .037, .112), vec3(.16, .28, .88), smoothstep(0.0, .35, -height));
    vec3 diagnostic = (height > 0.0 ? positive : negative) + contour * vec3(.21, .19, .15);
    vec3 encodedNormal = normal.xzy * .5 + .5;
    vec3 normalPass = pow(encodedNormal, vec3(2.2)) * vec3(.64, .72, .9);

    vec2 grid = uvField * 16.0;
    float guides = max(line(grid.x), line(grid.y));
    vec2 edge = min(uvField, 1.0 - uvField);
    float rim = 1.0 - smoothstep(0.0, .012, min(edge.x, edge.y));
    vec3 color = shaded;
    if (mode == 1) color = diagnostic + guides * vec3(.024, .025, .042);
    if (mode == 2) color = normalPass + guides * vec3(.017, .023, .034);
    color += rim * vec3(.12, .19, .23);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function seededTexture() {
  const bytes = new Uint8Array(resolution * resolution * 4);
  for (let y = 0; y < resolution; y++) {
    for (let x = 0; x < resolution; x++) {
      const u = (x + .5) * texel;
      const v = (y + .5) * texel;
      const left = Math.hypot(u - .24, v - .32);
      const right = Math.hypot(u - .73, v - .70);
      const initialize = .30 * Math.cos(left * 72) * Math.exp(-left * left * 13)
                       - .23 * Math.cos(right * 58) * Math.exp(-right * right * 19);
      const isSolid = barriers.some(barrier => Math.hypot(u - barrier.u, v - barrier.v) < barrier.radius);
      const packed = Math.round(32768 + 32767 * (isSolid ? 0 : initialize));
      const offset = (y * resolution + x) * 4;
      bytes[offset] = bytes[offset + 2] = packed >>> 8;
      bytes[offset + 1] = bytes[offset + 3] = packed & 255;
    }
  }
  const texture = new DataTexture(bytes, resolution, resolution);
  texture.needsUpdate = true;
  return texture;
}

function addTank(scene) {
  const tank = new Group();
  const casing = new MeshBasicMaterial({ color: 0x101820 });
  const foundation = new MeshBasicMaterial({ color: 0x080b0e });
  const rails = new LineBasicMaterial({ color: 0x507581, transparent: true, opacity: .60 });
  const bracket = new MeshBasicMaterial({ color: 0x8197a0 });
  function frame(width, depth, height, x, y, z, material) {
    const geometry = new BoxGeometry(width, height, depth);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.add(new LineSegments(new EdgesGeometry(geometry), rails));
    tank.add(mesh);
  }
  frame(8.34, 8.34, .18, 0, -.69, 0, foundation);
  for (const edge of [-4.08, 4.08]) {
    frame(8.28, .16, .61, 0, -.33, edge, casing);
    frame(.16, 8.0, .61, edge, -.33, 0, casing);
  }
  const plateCorner = new BoxGeometry(.45, .08, .13);
  for (const x of [-3.86, 3.86]) {
    for (const z of [-3.99, 3.99]) {
      const mount = new Mesh(plateCorner, bracket);
      mount.position.set(x, -.13, z);
      tank.add(mount);
    }
  }
  for (const { u, v, radius } of barriers) {
    const geometry = new CylinderGeometry(radius * fieldWidth, radius * fieldWidth, .87, 64);
    const column = new Mesh(geometry, [casing, bracket, foundation]);
    column.position.set((u - .5) * fieldWidth, .21, (.5 - v) * fieldWidth);
    column.add(new LineSegments(new EdgesGeometry(geometry), rails));
    tank.add(column);
  }
  const grid = new GridHelper(24, 48, 0x324349, 0x17232a);
  grid.position.y = -.68;
  const sightline = new LineSegments(new BufferGeometry().setFromPoints([
    new Vector3(-4.16, -.05, -4.16), new Vector3(-5.10, -.05, -4.16),
    new Vector3(-5.10, -.05, -4.16), new Vector3(-5.10, -.05, -3.52),
    new Vector3(4.16, -.05, 4.16), new Vector3(5.10, -.05, 4.16),
    new Vector3(5.10, -.05, 4.16), new Vector3(5.10, -.05, 3.52),
  ]), rails);
  tank.add(grid, sightline);
  scene.add(tank);
}

export function createWaveField(renderer, scene) {
  const integratorScene = new Scene();
  const integratorCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const options = {
    format: RGBAFormat, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter,
    depthBuffer: false, stencilBuffer: false, generateMipmaps: false,
  };
  const initial = seededTexture();
  const targets = [new WebGLRenderTarget(resolution, resolution, options), new WebGLRenderTarget(resolution, resolution, options)];
  const integrator = new ShaderMaterial({
    vertexShader: 'varying vec2 uvField; void main(){ uvField = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: waveStep,
    uniforms: {
      state: { value: initial }, texel: { value: texel }, impulse: { value: new Vector3() },
      sourceA: { value: new Vector3() }, sourceB: { value: new Vector3() },
    },
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });
  const pass = new Mesh(new PlaneGeometry(2, 2), integrator);
  pass.frustumCulled = false;
  integratorScene.add(pass);

  addTank(scene);
  const geometry = new PlaneGeometry(fieldWidth, fieldWidth, 128, 128);
  geometry.rotateX(-Math.PI / 2);
  const material = new ShaderMaterial({
    vertexShader: surfaceVertex,
    fragmentShader: surfaceFragment,
    uniforms: {
      state: { value: initial },
      texel: { value: texel },
      cellSize: { value: fieldWidth * texel },
      displacement: { value: fieldHeight },
      mode: { value: 0 },
    },
  });
  const surface = new Mesh(geometry, material);
  surface.frustumCulled = false;
  scene.add(surface);
  let slot = 0;
  let ticks = 0;

  function step() {
    // Two differently phased drivers maintain the field after the initial waves disperse.
    integrator.uniforms.sourceA.value.set(.19, .38, Math.sin(ticks * .195) * .015);
    integrator.uniforms.sourceB.value.set(.74, .70, Math.sin(ticks * .147 + .8) * .013);
    const target = targets[slot];
    renderer.setRenderTarget(target);
    renderer.render(integratorScene, integratorCamera);
    renderer.setRenderTarget(null);
    integrator.uniforms.state.value = target.texture;
    material.uniforms.state.value = target.texture;
    integrator.uniforms.impulse.value.z = 0;
    slot = 1 - slot;
    ticks++;
  }

  function pulse(u, v) {
    integrator.uniforms.impulse.value.set(u, v, .27);
  }

  function reset() {
    integrator.uniforms.state.value = initial;
    integrator.uniforms.impulse.value.z = 0;
    material.uniforms.state.value = initial;
    slot = 0;
    ticks = 0;
  }

  function dispose() {
    for (const target of targets) target.dispose();
    initial.dispose();
    integrator.dispose();
    pass.geometry.dispose();
    const geometries = new Set();
    const materials = new Set();
    scene.traverse(item => {
      if (item.geometry) geometries.add(item.geometry);
      if (item.material) for (const material of [item.material].flat()) materials.add(material);
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
  }

  return { step, pulse, reset, dispose, setMode: mode => { material.uniforms.mode.value = mode; } };
}
