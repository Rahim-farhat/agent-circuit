import type { World } from '../types';

/** A stage without 3D, for browsers without WebGL and for the tests. */
export function createHeadlessWorld(): World {
  const world: World = {
    state: {},
    links: [],
    contextBlocks: 0,
    onPick: () => {},
    load(nodes) {
      world.state = Object.fromEntries(nodes.map((n) => [n.id, { status: 'off', say: '' }]));
    },
    link: (from, to) => ({ from, to, progress: 0, done: false, startedAt: 0, duration: 0 }),
    clearLinks: () => {},
    type: () => {},
    receive: () => {},
    resetScreen: () => {},
    frame: () => {},
  };
  return world;
}
