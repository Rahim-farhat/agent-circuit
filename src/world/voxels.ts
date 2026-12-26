import * as THREE from 'three';

/** Fills a box of voxels with a color. Color 0 removes them again. */
export type Brush = (
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  color: string | 0,
) => void;
export type Model = (brush: Brush) => void;

type Vec = [number, number, number];

/** For each side of a voxel: its normal and the two directions along it. */
const SIDES: [normal: Vec, u: Vec, v: Vec][] = [
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  [
    [-1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ],
  [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
  ],
  [
    [0, 0, 1],
    [1, 0, 0],
    [0, 1, 0],
  ],
  [
    [0, 0, -1],
    [0, 1, 0],
    [1, 0, 0],
  ],
];
const CORNERS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

/** Turns a voxel model into one mesh: hidden sides are skipped, inner corners are darker. */
export function voxelGeometry(model: Model, scale = 1): THREE.BufferGeometry {
  const voxels = new Map<string, [Vec, string]>();
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  model((x, y, z, width, height, depth, color) => {
    for (let i = x; i < x + width; i++)
      for (let j = y; j < y + height; j++)
        for (let k = z; k < z + depth; k++)
          if (color) voxels.set(key(i, j, k), [[i, j, k], color]);
          else voxels.delete(key(i, j, k));
  });

  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const isFilled = (p: Vec, offset: number[]) =>
    voxels.has(key(p[0] + offset[0], p[1] + offset[1], p[2] + offset[2]));
  const color = new THREE.Color();

  for (const [p, voxelColor] of voxels.values()) {
    for (const [n, u, v] of SIDES) {
      if (isFilled(p, n)) continue;
      const first = positions.length / 3;
      const occlusion: number[] = [];
      for (const [a, b] of CORNERS) {
        const su = a * 2 - 1;
        const sv = b * 2 - 1;
        const side1 = isFilled(
          p,
          n.map((q, i) => q + u[i] * su),
        );
        const side2 = isFilled(
          p,
          n.map((q, i) => q + v[i] * sv),
        );
        const corner = isFilled(
          p,
          n.map((q, i) => q + u[i] * su + v[i] * sv),
        );
        const level = side1 && side2 ? 3 : Number(side1) + Number(side2) + Number(corner);
        occlusion.push(level);
        for (let i = 0; i < 3; i++) {
          positions.push((p[i] + Math.max(n[i], 0) + a * u[i] + b * v[i]) * scale);
          normals.push(n[i]);
        }
        color
          .set(voxelColor)
          .convertSRGBToLinear()
          .multiplyScalar(1 - level * 0.1);
        colors.push(color.r, color.g, color.b);
      }
      // Split the square along the diagonal that keeps the shading even.
      const quad =
        occlusion[0] + occlusion[2] <= occlusion[1] + occlusion[3]
          ? [0, 1, 2, 0, 2, 3]
          : [1, 2, 3, 1, 3, 0];
      indices.push(...quad.map((i) => first + i));
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

const cache = new Map<string, THREE.BufferGeometry>();

/** Same as voxelGeometry, but builds each key only once. The result must not be disposed. */
export function cachedGeometry(key: string, model: Model, scale: number): THREE.BufferGeometry {
  let geometry = cache.get(key);
  if (!geometry) cache.set(key, (geometry = voxelGeometry(model, scale)));
  return geometry;
}
