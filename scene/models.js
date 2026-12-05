import {
  AmbientLight, BoxGeometry, BufferGeometry, CylinderGeometry, DirectionalLight,
  EdgesGeometry, ExtrudeGeometry, GridHelper, Group, HemisphereLight, LineBasicMaterial,
  LineSegments, Mesh, MeshStandardMaterial, Path, Shape, Vector3,
} from 'three';

const steel = new MeshStandardMaterial({ color: 0x7e8a93, metalness: .38, roughness: .36 });
const blue = new MeshStandardMaterial({ color: 0x457ed8, metalness: .29, roughness: .31 });
const brass = new MeshStandardMaterial({ color: 0xe6a25a, metalness: .32, roughness: .32 });
const dark = new MeshStandardMaterial({ color: 0x273947, metalness: .27, roughness: .55 });
const cutEdge = new LineBasicMaterial({ color: 0xb8d7f5, transparent: true, opacity: .38 });

function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const item = new Mesh(geometry, material);
  item.position.set(x, y, z);
  return item;
}

function plate(width, height, depth, radius, holes, material) {
  const x = -width / 2;
  const y = -height / 2;
  const endX = x + width;
  const endY = y + height;
  const shape = new Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(endX - radius, y);
  shape.quadraticCurveTo(endX, y, endX, y + radius);
  shape.lineTo(endX, endY - radius);
  shape.quadraticCurveTo(endX, endY, endX - radius, endY);
  shape.lineTo(x + radius, endY);
  shape.quadraticCurveTo(x, endY, x, endY - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  for (const [cx, cy, r] of holes) {
    const hole = new Path();
    hole.absarc(cx, cy, r, 0, 2 * Math.PI, true);
    shape.holes.push(hole);
  }
  const geometry = new ExtrudeGeometry(shape, {
    depth, steps: 1, bevelEnabled: true, bevelSize: .065, bevelThickness: .055,
    bevelSegments: 2, curveSegments: 24,
  });
  geometry.translate(0, 0, -depth / 2);
  return mesh(geometry, material);
}

function edgedBox(w, h, d, material, x, y, z) {
  const box = mesh(new BoxGeometry(w, h, d), material, x, y, z);
  box.add(new LineSegments(new EdgesGeometry(box.geometry), cutEdge));
  return box;
}

function pin(radius, depth, material, x, y, z) {
  const item = mesh(new CylinderGeometry(radius, radius, depth, 36), material, x, y, z);
  item.rotation.x = Math.PI / 2;
  return item;
}

export function lightStage(scene) {
  scene.add(new AmbientLight(0xffffff, .28));
  scene.add(new HemisphereLight(0xe8efff, 0x3c3840, 1.35));
  const key = new DirectionalLight(0xffffff, 3.05);
  key.position.set(2.7, 6, 4.1);
  const rim = new DirectionalLight(0xd8e7ff, 1.95);
  rim.position.set(-4.2, 3.2, -3.3);
  const fill = new DirectionalLight(0xffe4c0, .68);
  fill.position.set(-3, .5, 2);
  const grid = new GridHelper(15, 30, 0x636363, 0x414141);
  grid.position.y = -.03;
  grid.material.transparent = true;
  grid.material.opacity = .48;
  scene.add(key, rim, fill, grid);
}

export function geometryStudy() {
  const assembly = new Group();
  const base = plate(4.48, 2.52, .26, .22, [[-1.81, -.84, .2], [1.81, -.84, .2], [-1.81, .84, .2], [1.81, .84, .2]], dark);
  base.rotation.x = -Math.PI / 2;
  base.position.y = .19;
  assembly.add(base);

  const front = plate(3.58, 2.08, .37, .34, [[-.81, .13, .6], [.83, .14, .43], [.83, -.59, .12]], blue);
  front.position.set(0, 1.48, -.25);
  const rear = plate(3.58, 2.08, .21, .34, [[-.81, .13, .6], [.83, .14, .43], [.83, -.59, .12]], steel);
  rear.position.set(0, 1.48, -.91);
  const spindle = pin(.28, 1.16, brass, -.81, 1.61, -.52);
  const head = pin(.37, .19, steel, -.81, 1.61, .13);
  const shoulder = pin(.37, .18, brass, .83, 1.62, -.52);
  assembly.add(front, rear, spindle, shoulder, head);
  const alignment = new LineSegments(new BufferGeometry().setFromPoints([
    new Vector3(-.81, 1.61, -1.8), new Vector3(-.81, 1.61, 1.65),
    new Vector3(.83, 1.62, -1.8), new Vector3(.83, 1.62, 1.55),
  ]), cutEdge);
  alignment.visible = false;
  assembly.add(alignment);

  const fastener = new CylinderGeometry(.14, .14, .11, 6);
  for (const x of [-1.48, 1.48]) {
    assembly.add(mesh(fastener, steel, x, .43, .72));
    assembly.add(mesh(fastener, brass, x, .43, -.76));
  }
  function setExploded(exploded) {
    front.position.z = exploded ? .24 : -.25;
    rear.position.z = exploded ? -1.39 : -.91;
    spindle.position.z = exploded ? -.57 : -.52;
    head.position.z = exploded ? 1.40 : .13;
    shoulder.position.z = exploded ? 1.36 : -.52;
    alignment.visible = exploded;
  }
  return { group: assembly, setExploded, size: 2.55, elevation: .42, azimuth: .66, targetY: .96 };
}

export function clearanceStudy() {
  const assembly = new Group();
  const movable = new Group();
  const leftFace = -1.2;
  const gapMaterial = new MeshStandardMaterial({ color: 0xa3dbbf, roughness: .48 });
  const reference = new LineBasicMaterial({ color: 0xf1f1f1, transparent: true, opacity: .73 });
  const bar = mesh(new BoxGeometry(1, .085, .05), gapMaterial, 0, 1.07, .83);
  const ruler = new LineSegments(new BufferGeometry(), reference);

  assembly.add(edgedBox(5, .27, 2, dark, 0, .16, 0));
  assembly.add(edgedBox(1, 1.28, 1.14, blue, -1.7, .93, 0));
  movable.add(edgedBox(1, 1.28, 1.14, brass, 0, .93, 0));
  movable.add(pin(.21, .16, steel, 0, 1.13, .64));
  assembly.add(pin(.21, .16, steel, -1.7, 1.13, .64));
  assembly.add(movable, bar, ruler);

  function compare(revision) {
    const clearance = revision === 'after' ? 1.2 : 2.4;
    const rightFace = leftFace + clearance;
    movable.position.x = rightFace + .5;
    bar.position.x = (leftFace + rightFace) / 2;
    bar.scale.x = clearance;
    gapMaterial.color.setHex(clearance >= 1.8 ? 0xa3dbbf : 0xe78e72);
    ruler.geometry.dispose();
    ruler.geometry = new BufferGeometry().setFromPoints([
      new Vector3(leftFace, .67, .835), new Vector3(leftFace, 1.42, .835),
      new Vector3(rightFace, .67, .835), new Vector3(rightFace, 1.42, .835),
      new Vector3(leftFace, 1.07, .58), new Vector3(leftFace, 1.07, .835),
      new Vector3(rightFace, 1.07, .58), new Vector3(rightFace, 1.07, .835),
    ]);
  }

  compare('before');
  return { group: assembly, compare, size: 2.4, elevation: .34, azimuth: .28, targetY: .71 };
}
