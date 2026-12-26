import * as THREE from 'three';
import { linear } from './kit';

type Triple = [x: number, y: number, z: number];

export interface Shape {
  size: Triple;
  /** The center. */
  at: Triple;
  color: string;
  radius: number;
}

export const shape = (size: Triple, at: Triple, color: string, radius: number): Shape => ({
  size,
  at,
  color,
  radius,
});

/** The same shape on the right and on the left. */
export const pair = ({ size, at: [x, y, z], color, radius }: Shape): Shape[] => [
  shape(size, [x, y, z], color, radius),
  shape(size, [-x, y, z], color, radius),
];

/** A box with round edges. The radius is limited to half of the smallest side. */
export function smoothBox({ size, at, color, radius }: Shape): THREE.BufferGeometry {
  const r = Math.min(radius, ...size.map((s) => s / 2));
  const inner = size.map((s) => s / 2 - r);
  const segments = 12;
  const geometry = new THREE.BoxGeometry(2, 2, 2, segments, segments, segments);
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const tone = linear(color);
  const colors: number[] = [];
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position as THREE.BufferAttribute, i);
    n.copy(v).normalize();
    // The outer half of the grid makes the round edges, the rest the flat sides.
    const place = (value: number, half: number) => {
      const flat = THREE.MathUtils.clamp(value * 1.5, -1, 1);
      const bend = Math.sign(value) * Math.max(0, Math.abs(value) - 2 / 3) * 3;
      return { flat: flat * half, bend: Math.tan((bend * Math.PI) / 4) };
    };
    const p = [place(v.x, inner[0]), place(v.y, inner[1]), place(v.z, inner[2])];
    n.set(p[0].bend, p[1].bend, p[2].bend).normalize();
    position.setXYZ(
      i,
      at[0] + p[0].flat + n.x * r,
      at[1] + p[1].flat + n.y * r,
      at[2] + p[2].flat + n.z * r,
    );
    normal.setXYZ(i, n.x, n.y, n.z);
    colors.push(tone.r, tone.g, tone.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}
