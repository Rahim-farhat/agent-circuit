import * as THREE from 'three';
import type { Link, Wire } from '../types';
import { addGlow, GLOW_LAYER, linear } from './kit';
import { BACK, FRONT, SHELF_Y, SOCKET_X } from './layout';
import { neonMaterial, type NeonMaterial } from './neon';

/** Height of the cables above the board. */
const Y = 0.5;
const SOCKET_Z = FRONT - 3.2;
const cableMaterial = new THREE.MeshStandardMaterial({
  color: linear('#39486b'),
  roughness: 0.35,
});

/** Where a cable can end: a robot or a tool. */
export interface Anchor {
  id: string;
  isTool: boolean;
  x: number;
  z: number;
}

export interface Cable {
  from: string;
  to: string;
  curve: THREE.CurvePath<THREE.Vector3>;
  halo: NeonMaterial;
  core: NeonMaterial;
  /** The light that travels with a message. */
  ball: THREE.Sprite;
  geometries: THREE.BufferGeometry[];
  /** Last message sent through this cable, and whether it runs from `to` to `from`. */
  link: Link | null;
  reversed: boolean;
  brightness: number;
}

/** A path through the points with rounded corners. */
function roundedPath(points: THREE.Vector3[]): THREE.CurvePath<THREE.Vector3> {
  const pts = points.filter((p, i) => !i || p.distanceTo(points[i - 1]) > 0.35);
  const path = new THREE.CurvePath<THREE.Vector3>();
  let last = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const corner = pts[i];
    const before = corner.clone().sub(pts[i - 1]);
    const after = pts[i + 1].clone().sub(corner);
    const radius = Math.min(1.5, before.length() / 2, after.length() / 2);
    const start = corner.clone().addScaledVector(before.normalize(), -radius);
    const end = corner.clone().addScaledVector(after.normalize(), radius);
    if (last.distanceTo(start) > 0.02) path.add(new THREE.LineCurve3(last, start));
    path.add(new THREE.QuadraticBezierCurve3(start, corner, end));
    last = end;
  }
  path.add(new THREE.LineCurve3(last, pts[pts.length - 1]));
  return path;
}

/** The side of an anchor a cable leaves from. */
type Side = 'top' | 'bottom' | 'socket' | 'wall';

/**
 * Finds a path for every cable. Agents side by side use the floor between them,
 * the others use parallel lanes at the back or the front of the board.
 */
function routeCables(wires: Wire[], anchors: Anchor[]) {
  const find = (id: string) => anchors.find((a) => a.id === id);
  const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  const routes = wires.map((wire) => {
    const [from, to] = wire.split('-');
    const start = find(from);
    const end = find(to);
    const startX = start?.x ?? SOCKET_X[from];
    const endX = end?.x ?? SOCKET_X[to];
    const isNear =
      !!start &&
      !!end &&
      !start.isTool &&
      !end.isTool &&
      !anchors.some(
        (a) => !a.isTool && a.x > Math.min(startX, endX) + 1 && a.x < Math.max(startX, endX) - 1,
      );
    const useBack = !isNear && !!end && (end.isTool || !!start);
    const startSide: Side = start ? (useBack ? 'top' : 'bottom') : 'socket';
    const endSide: Side = end ? (end.isTool ? 'wall' : useBack ? 'top' : 'bottom') : 'socket';
    return { from, to, start, end, startX, endX, isNear, useBack, startSide, endSide };
  });
  type Route = (typeof routes)[number];

  // Cables that share a side are spread out, in an order that avoids crossings.
  const pins = new Map<string, { route: Route; order: number }[]>();
  const addPin = (id: string, side: Side, route: Route, dx: number) => {
    const list = pins.get(id + side) ?? [];
    list.push({ route, order: dx < 0 ? -1000 - dx : 1000 - dx });
    pins.set(id + side, list);
  };
  for (const route of routes) {
    if (route.isNear) continue;
    const dx = route.endX - route.startX;
    addPin(route.from, route.startSide, route, dx);
    addPin(route.to, route.endSide, route, -dx);
  }
  const pinOffset = (id: string, side: Side, route: Route) => {
    const list = pins.get(id + side)!.sort((a, b) => a.order - b.order);
    const index = list.findIndex((pin) => pin.route === route);
    return (index - (list.length - 1) / 2) * (side === 'wall' ? 1.6 : 2);
  };
  /** A point on the edge of a robot's round base. */
  const baseEdge = (a: Anchor, offset: number, direction: number) =>
    point(a.x + offset, Y, a.z + direction * Math.sqrt(26 - offset * offset));

  let backLanes = 0;
  let frontLanes = 0;
  const width = (r: Route) => Math.abs(r.endX - r.startX);
  return [...routes]
    .sort((a, b) => width(a) - width(b))
    .map((route) => {
      const { from, to, start, end, startX, endX, startSide, endSide } = route;
      let points: THREE.Vector3[];
      if (route.isNear && start && end) {
        const direction = Math.sign(endX - startX);
        const middle = (startX + endX) / 2;
        points = [
          point(startX + direction * 5.1, Y, start.z),
          point(middle, Y, start.z),
          point(middle, Y, end.z),
          point(endX - direction * 5.1, Y, end.z),
        ];
        if (Math.abs(start.z - end.z) < 0.4) points = [points[0], points[3]];
      } else {
        const direction = route.useBack ? -1 : 1;
        const startOffset = pinOffset(from, startSide, route);
        const endOffset = pinOffset(to, endSide, route);
        const first = start
          ? baseEdge(start, startOffset, direction)
          : point(SOCKET_X[from] + startOffset, Y, SOCKET_Z);
        const lane = start && route.useBack ? -7 - 1.3 * backLanes++ : 12 + 1.15 * frontLanes++;
        if (end?.isTool) {
          const x = end.x + endOffset;
          points = [
            first,
            point(first.x, Y, lane),
            point(x, Y, lane),
            point(x, Y, BACK + 1),
            point(x, SHELF_Y - 0.9, BACK + 1),
          ];
        } else {
          const last = end
            ? baseEdge(end, endOffset, direction)
            : point(SOCKET_X[to] + endOffset, Y, SOCKET_Z);
          points = [first, point(first.x, Y, lane), point(last.x, Y, lane), last];
        }
      }
      return { from, to, curve: roundedPath(points) };
    });
}

export function buildCables(parent: THREE.Object3D, wires: Wire[], anchors: Anchor[]): Cable[] {
  return routeCables(wires, anchors).map(({ from, to, curve }) => {
    const length = curve.getLength();
    const segments = (perUnit: number, max: number) => Math.min(max, Math.round(length * perUnit));

    const cable = new THREE.TubeGeometry(curve, segments(1.6, 200), 0.33, 7);
    const cableMesh = new THREE.Mesh(cable, cableMaterial);
    cableMesh.receiveShadow = true;

    // Almost no radius of its own: the shader widens it.
    const light = new THREE.TubeGeometry(curve, segments(2.2, 260), 0.01, 10);
    const halo = neonMaterial('halo', 1.75, length);
    const core = neonMaterial('core', 0.36, length);
    const haloMesh = new THREE.Mesh(light, halo);
    const coreMesh = new THREE.Mesh(light, core);
    haloMesh.frustumCulled = coreMesh.frustumCulled = false;
    haloMesh.layers.set(GLOW_LAYER);
    coreMesh.layers.set(GLOW_LAYER);
    coreMesh.renderOrder = 3;
    haloMesh.renderOrder = 4;
    parent.add(cableMesh, haloMesh, coreMesh);

    return {
      from,
      to,
      curve,
      halo,
      core,
      ball: addGlow(parent, '#ffffff', 5, 0, 0, 0),
      geometries: [light, cable],
      link: null,
      reversed: false,
      brightness: 0,
    };
  });
}
