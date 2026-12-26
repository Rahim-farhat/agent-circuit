import * as THREE from 'three';
import type { BotNode, Hat } from '../types';
import { FACE_PIXEL, FACES, GLASSES, type FaceName } from './faces';
import { addMesh, shade } from './kit';
import { pair, shape, smoothBox, type Shape } from './shapes';
import { cachedGeometry, type Model } from './voxels';

/** Size of one robot unit in the scene. */
const SCALE = 0.71;
const HEAD_Y = 8.4;
const SHOULDER = [4.2, 7, 0] as const;
/** The front of the screen on the head. */
const FACE = { y: 4, z: 4.35 };
/** Size of a face pixel, a bit larger than half a unit. */
const FACE_SCALE = 1.08;

const WHITE = '#f4f6ff';
const SCREEN = '#10142c';

/** Hats, relative to the head. The top of the head is at y = 8.2. */
const HATS: Record<Hat, Shape[]> = {
  none: [],
  // Part of the face, see GLASSES.
  glasses: [],
  antenna: [
    shape([2.6, 1, 2.6], [0, 8.3, 0], WHITE, 0.5),
    shape([0.7, 3, 0.7], [0, 9.6, 0], WHITE, 0.35),
    shape([2.2, 2.2, 2.2], [0, 11.6, 0], '#ff4d55', 1.1),
  ],
  beret: [
    shape([10, 2.4, 8.6], [-0.7, 8.3, 0], '#6a5be0', 1.2),
    shape([0.8, 1.6, 0.8], [-0.7, 9.8, 0], '#6a5be0', 0.4),
  ],
  visor: [
    shape([10, 3.6, 8.2], [0, 8, -0.1], '#2f9d58', 1.8),
    shape([8, 0.7, 3.4], [0, 7.6, 4.2], '#46c878', 0.35),
    shape([1.2, 0.7, 1.2], [0, 9.9, 0], '#46c878', 0.35),
  ],
  chef: [
    shape([7.4, 2.8, 6.4], [0, 8.8, 0], WHITE, 0.8),
    shape([5, 3.8, 5], [-2.2, 11.2, 0.4], WHITE, 1.9),
    shape([5, 3.8, 5], [2.2, 11.2, 0.4], WHITE, 1.9),
    shape([5.4, 4.6, 5], [0, 11.6, -0.8], WHITE, 2.3),
  ],
  helmet: [
    shape([10.2, 3.8, 8.4], [0, 8.1, 0], '#ffc93c', 1.9),
    shape([11, 0.8, 9.6], [0, 7.4, 0], '#ffc93c', 0.4),
    shape([1.8, 1, 7], [0, 9.9, 0], WHITE, 0.5),
  ],
  wig: [
    shape([10.8, 3.2, 8.6], [0, 8, -0.3], WHITE, 1.6),
    ...[6.6, 4.6, 2.6].flatMap((y) => pair(shape([2.4, 2.2, 3.4], [5.5, y, 0], WHITE, 1.1))),
  ],
};

/** Extra height above the head, so that speech bubbles do not cover the hat. */
const HAT_HEIGHT: Partial<Record<Hat, number>> = { chef: 5, antenna: 4, none: 1, glasses: 1 };

export interface RobotParts {
  armLeft: THREE.Object3D;
  armRight: THREE.Object3D;
  head: THREE.Object3D;
  /** Height of the head when the robot is still. */
  headY: number;
  /** Where speech bubbles start. */
  height: number;
  showFace(name: FaceName): void;
}

/** Puts the flat drawings on the screen of a head. Only one shows at a time. */
function addFace(head: THREE.Object3D, hat: Hat) {
  const pixel = SCALE * FACE_PIXEL * FACE_SCALE;
  const add = (name: string, model: Model, glow: number) => {
    const material = new THREE.MeshBasicMaterial({ vertexColors: true });
    // Brighter than white, so that the bloom picks it up.
    material.color.setScalar(glow);
    // The middle of a drawing is 8.6 pixels above its origin.
    const y = FACE.y * SCALE - 8.6 * pixel;
    const geometry = cachedGeometry(`face ${name}`, model, pixel);
    const mesh = addMesh(head, geometry, material, 0, y, FACE.z * SCALE, false);
    mesh.scale.z = 0.3;
    return mesh;
  };
  if (hat === 'glasses') add('glasses', GLASSES, 1.1);
  const faces = Object.entries(FACES).map(([name, model]) => ({
    name,
    mesh: add(name, model, name === 'asleep' ? 0.8 : 1.5),
  }));
  const showFace = (name: FaceName) =>
    faces.forEach((face) => (face.mesh.visible = face.name === name));
  showFace('asleep');
  return showFace;
}

const cache = new Map<string, THREE.BufferGeometry[]>();
function geometriesOf(key: string, shapes: Shape[]): THREE.BufferGeometry[] {
  let geometries = cache.get(key);
  if (!geometries) {
    geometries = shapes.map((s) => smoothBox(s).scale(SCALE, SCALE, SCALE));
    cache.set(key, geometries);
  }
  return geometries;
}

/** Builds a floating robot from parts that can move on their own. */
export function buildRobot(
  { color, hat }: BotNode,
  group: THREE.Group,
  material: THREE.Material,
): RobotParts {
  const addPart = (name: string, [x, y, z]: readonly number[], shapes: Shape[]) => {
    const part = new THREE.Group();
    part.position.set(x * SCALE, y * SCALE, z * SCALE);
    group.add(part);
    for (const geometry of geometriesOf(`${color} ${name}`, shapes))
      addMesh(part, geometry, material);
    return part;
  };

  addPart(
    'body',
    [0, 0, 0],
    [
      shape([6.4, 5.6, 5.4], [0, 5.4, 0], WHITE, 2.7),
      shape([4, 2, 3.6], [0, 2.6, 0], shade(color, 0.78), 1),
      shape([2.4, 1.8, 1], [0, 5.8, 2.5], color, 0.5),
    ],
  );
  const [shoulderX, shoulderY, shoulderZ] = SHOULDER;
  const arm = (x: number) => [shape([1.8, 4.4, 2.2], [x, -1.8, 0], color, 0.9)];
  const armRight = addPart('arm right', SHOULDER, arm(0.5));
  const armLeft = addPart('arm left', [-shoulderX, shoulderY, shoulderZ], arm(-0.5));
  const head = addPart(
    `head ${hat}`,
    [0, HEAD_Y, 0],
    [
      shape([10.4, 8.2, 8], [0, 4.1, 0], color, 3.4),
      ...pair(shape([1.4, 3.2, 3.2], [5.2, 4, 0], WHITE, 0.7)),
      shape([8.4, 5.8, 1.6], [0, FACE.y, 3.5], SCREEN, 0.8),
      ...HATS[hat],
    ],
  );

  return {
    armLeft,
    armRight,
    head,
    headY: HEAD_Y * SCALE,
    height: (17 + (HAT_HEIGHT[hat] ?? 2)) * SCALE,
    showFace: addFace(head, hat),
  };
}
