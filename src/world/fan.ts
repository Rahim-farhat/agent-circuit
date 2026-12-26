import * as THREE from 'three';
import { addMesh, linear } from './kit';

/** Half the width of the frame, and the radius of its opening. */
const HALF = 6;
const OPENING = 5.45;
const HUB = 1.75;
const DEPTH = 2.2;
const BLADES = 7;

/** The square plastic frame with a round opening and a screw hole in each corner. */
function frameGeometry(): THREE.BufferGeometry {
  const corner = 0.9;
  const outline = new THREE.Shape();
  outline.moveTo(-HALF + corner, -HALF);
  for (const [x, y] of [
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ]) {
    // Two points per corner make it slightly cut, like on a real fan.
    const first = x === y ? [x * (HALF - corner), y * HALF] : [x * HALF, y * (HALF - corner)];
    const second = x === y ? [x * HALF, y * (HALF - corner)] : [x * (HALF - corner), y * HALF];
    const inOrder = x === y ? [second, first] : [second, first];
    inOrder.forEach(([a, b]) => outline.lineTo(a, b));
  }
  outline.closePath();
  outline.holes.push(new THREE.Path().absarc(0, 0, OPENING, 0, Math.PI * 2, true));
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      outline.holes.push(new THREE.Path().absarc(x * 5.05, y * 5.05, 0.36, 0, Math.PI * 2, true));
  return new THREE.ExtrudeGeometry(outline, {
    depth: DEPTH,
    curveSegments: 48,
    bevelSize: 0.12,
    bevelThickness: 0.12,
    bevelSegments: 2,
  });
}

/** One blade: swept forward, twisted, and wider at the tip. */
function bladeGeometry(): THREE.BufferGeometry {
  const alongSteps = 14;
  const acrossSteps = 8;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= alongSteps; i++) {
    const t = i / alongSteps;
    const radius = THREE.MathUtils.lerp(HUB - 0.1, OPENING - 0.28, t);
    const sweep = -0.55 * t * t;
    const width = THREE.MathUtils.lerp(0.72, 0.74, t);
    // Steep at the hub, flatter at the tip.
    const rise = THREE.MathUtils.lerp(1.25, 0.95, t);
    for (let j = 0; j <= acrossSteps; j++) {
      const s = j / acrossSteps - 0.5;
      const angle = sweep + s * width;
      const curve = 0.22 * (1 - 4 * s * s);
      positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, s * rise + curve);
    }
  }
  const row = acrossSteps + 1;
  for (let i = 0; i < alongSteps; i++)
    for (let j = 0; j < acrossSteps; j++) {
      const a = i * row + j;
      indices.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** A PC case fan with a light ring, mounted flat on the back wall. Returns the part that turns. */
export function buildFan(scene: THREE.Scene, x: number, y: number, z: number): THREE.Group {
  const fan = new THREE.Group();
  fan.position.set(x, y, z);
  scene.add(fan);
  const plastic = new THREE.MeshStandardMaterial({ color: linear('#2a3044'), roughness: 0.5 });
  const metal = new THREE.MeshStandardMaterial({
    color: linear('#c4ccdc'),
    roughness: 0.3,
    metalness: 0.8,
  });

  // The dark opening behind the blades.
  const back = new THREE.MeshStandardMaterial({ color: linear('#0a0d16'), roughness: 0.9 });
  addMesh(fan, new THREE.CircleGeometry(OPENING, 48), back, 0, 0, 0.08, false);
  addMesh(fan, frameGeometry(), plastic);

  // Four struts hold the motor.
  const strut = new THREE.BoxGeometry(OPENING * 2, 0.34, 0.25);
  for (const angle of [0.5, 0.5 + Math.PI / 2])
    addMesh(fan, strut, plastic, 0, 0, 0.3).rotation.z = angle;

  for (const cornerX of [-1, 1])
    for (const cornerY of [-1, 1]) {
      const screw = new THREE.CylinderGeometry(0.52, 0.52, 0.2, 6);
      addMesh(fan, screw, metal, cornerX * 5.05, cornerY * 5.05, DEPTH + 0.15).rotation.x =
        Math.PI / 2;
    }

  const light = new THREE.MeshBasicMaterial({ color: linear('#35d6ff').multiplyScalar(2.2) });
  addMesh(
    fan,
    new THREE.TorusGeometry(OPENING - 0.02, 0.13, 8, 72),
    light,
    0,
    0,
    DEPTH + 0.1,
    false,
  );

  const rotor = new THREE.Group();
  rotor.position.z = 1.35;
  fan.add(rotor);
  const bladeMaterial = new THREE.MeshStandardMaterial({
    color: linear('#aebbd4'),
    roughness: 0.35,
    side: THREE.DoubleSide,
  });
  const blade = bladeGeometry();
  for (let i = 0; i < BLADES; i++)
    addMesh(rotor, blade, bladeMaterial).rotation.z = (i / BLADES) * Math.PI * 2;
  const hub = new THREE.CylinderGeometry(HUB - 0.12, HUB, 1.5, 40);
  addMesh(rotor, hub, plastic, 0, 0, 0.1).rotation.x = Math.PI / 2;
  // The label on the hub has a mark, which makes slow turning visible.
  const label = new THREE.CylinderGeometry(1.2, 1.2, 0.1, 40);
  addMesh(rotor, label, metal, 0, 0, 0.88).rotation.x = Math.PI / 2;
  const mark = new THREE.BoxGeometry(0.9, 0.28, 0.1);
  addMesh(rotor, mark, plastic, 0.45, 0, 0.93, false);
  return rotor;
}
