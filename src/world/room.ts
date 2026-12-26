import * as THREE from 'three';
import { buildFan } from './fan';
import {
  addGlow,
  addMesh,
  flatMaterial,
  linear,
  mergeStatic,
  sharedVoxelMaterial,
  unitCube,
} from './kit';
import { BACK, DESK_Y, FRONT, LEFT, RIGHT, SHELF_Y, SOCKET_X } from './layout';
import { voxelGeometry } from './voxels';

interface Led {
  material: THREE.MeshBasicMaterial;
  color: THREE.Color;
  glow: THREE.Sprite;
}
interface Bulb {
  material: THREE.MeshBasicMaterial;
  glow: THREE.Sprite;
}
export interface RoomMotion {
  /** Real time in seconds. */
  now: number;
  /** From 0 to 1: how much an agent has the attention. */
  focus: number;
  /** From 1 down to 0 after somebody starts. */
  flash: number;
  /** The user is typing, so the keys move. */
  typing: boolean;
  /** Reduced motion. */
  calm: boolean;
}

/** 3 x 5 pixel letters for the signs. */
const LETTERS: Record<string, string> = {
  S: '111100111001111',
  L: '100100100100111',
  A: '010101111101101',
  G: '111100101101111',
  E: '111100110100111',
  N: '110101101101101',
  T: '111010010010010',
  F: '111100110100100',
  C: '111100100100111',
  O: '111101101101111',
  R: '110101110101101',
  Y: '101101010010010',
};
const word = (t: string, c: string) =>
  voxelGeometry(
    (B) =>
      [...t].forEach(
        (q, i) =>
          LETTERS[q] &&
          [...LETTERS[q]].forEach(
            (v, j) => v === '1' && B(i * 4 + (j % 3), 4 - Math.floor(j / 3), 0, 1, 1, 1, c),
          ),
      ),
    1,
  );

/** The desk, the computer and the motherboard room. Nothing here depends on the lesson. */
export function buildRoom(scene: THREE.Scene) {
  const blocks: THREE.Mesh[] = [];
  /** One smooth block. x, y and z are its lowest corner. */
  const block = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string | THREE.Material,
    castShadow = true,
    tile = 1,
  ) => {
    const isLarge = [w, h, d].filter((side) => side >= 4).length >= 2;
    const mesh = addMesh(
      scene,
      unitCube,
      typeof c === 'string' ? flatMaterial(c, isLarge ? tile : 0) : c,
      x + w / 2,
      y + h / 2,
      z + d / 2,
      castShadow,
    );
    mesh.scale.set(w, h, d);
    blocks.push(mesh);
    return mesh;
  };

  /* ---- the desk around the computer ---- */
  // Large enough to fill the picture from every angle.
  for (let i = 0, z = -280; z < 240; z += 15, i++)
    block(-350, DESK_Y - 2, z, 700, 2, 14.6, ['#3a4272', '#3f4879', '#353d6b'][i % 3], false, 5);
  block(-350, DESK_Y - 2.2, -280, 700, 1.9, 525, '#2f3766', false);
  /* keyboard: its keys move while you type */
  block(-62, DESK_Y, 29, 62, 2, 21, '#8a92ad');
  const keys: THREE.Mesh[] = [];
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 14; i++) {
      const wide = j === 3 && i > 3 && i < 9;
      if (wide && i > 4) continue;
      keys.push(
        block(
          -60.4 + i * 4.3,
          DESK_Y + 2,
          30.6 + j * 4.7,
          wide ? 20.6 : 3.6,
          1.5,
          3.9,
          (i + j) % 7 === 0
            ? '#d85c9c'
            : (i * j) % 11 === 5
              ? '#d9a426'
              : (i + 2 * j) % 9 === 4
                ? '#4fb59a'
                : '#aab2cc',
        ),
      );
    }
  /* mouse, mat, mug, pencils, notes, plant, books */
  block(36, DESK_Y, 24, 26, 0.5, 26, '#ff7a66', false);
  addMesh(
    scene,
    voxelGeometry((B) => {
      B(-3, 0, -4, 6, 2, 9, '#ffffff');
      B(-2, 2, -3, 4, 1, 7, '#ffffff');
      B(0, 2, -3, 1, 2, 3, '#3fb4ff');
    }, 1.25),
    sharedVoxelMaterial,
    47,
    DESK_Y + 0.5,
    34,
  );
  block(46.6, DESK_Y + 0.5, 22, 1, 0.8, 7, '#d6dcec');
  block(33, DESK_Y + 0.4, 21.4, 14.6, 0.8, 1, '#d6dcec');
  addMesh(
    scene,
    voxelGeometry((B) => {
      B(-3, 0, -3, 7, 7, 7, '#ffc93c');
      B(-2, 2, -2, 5, 5, 5, 0);
      B(-2, 2, -2, 5, 4, 5, '#6b3f2a');
      B(4, 2, -1, 2, 1, 3, '#ffc93c');
      B(5, 3, -1, 1, 2, 1, '#ffc93c');
      B(5, 3, 1, 1, 2, 1, '#ffc93c');
      B(4, 5, -1, 2, 1, 3, '#ffc93c');
    }, 1.7),
    sharedVoxelMaterial,
    54,
    DESK_Y,
    -6,
  );
  const steam = [0, 1, 2].map(() =>
    addMesh(
      scene,
      unitCube,
      new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true }),
      0,
      0,
      0,
      false,
    ),
  );
  addMesh(
    scene,
    voxelGeometry((B) => {
      B(-2, 0, -2, 5, 5, 5, '#7fe0c4');
      B(-1, 5, -1, 1, 5, 1, '#ff7a66');
      B(-1, 10, -1, 1, 1, 1, '#ffe0b8');
      B(1, 5, 0, 1, 4, 1, '#ffc93c');
      B(1, 9, 0, 1, 1, 1, '#ffe0b8');
      B(0, 5, 1, 1, 6, 1, '#a08cff');
      B(0, 11, 1, 1, 1, 1, '#ffe0b8');
    }, 1.7),
    sharedVoxelMaterial,
    -49,
    DESK_Y,
    -12,
  );
  block(-62, DESK_Y, 6, 12, 0.5, 12, '#fff27a');
  block(-50, DESK_Y, 9, 11, 0.6, 11, '#ff9fc0');
  for (let i = 0; i < 3; i++) {
    block(-60, DESK_Y + 0.5, 8.5 + i * 2.6, 8 - i * 2, 0.1, 0.8, '#c9ae2e', false);
    block(-48.5, DESK_Y + 0.6, 11.5 + i * 2.6, 7 - i, 0.1, 0.8, '#d0668b', false);
  }
  addMesh(
    scene,
    voxelGeometry((B) => {
      B(-2, 0, -2, 5, 3, 5, '#ffffff');
      B(-3, 3, -1, 7, 3, 3, '#46c878');
      B(-1, 3, -3, 3, 3, 7, '#46c878');
      B(-1, 6, -1, 3, 3, 3, '#74da74');
      B(0, 9, 0, 1, 1, 1, '#ff86c3');
    }, 1.9),
    sharedVoxelMaterial,
    -52,
    DESK_Y,
    -44,
  );
  const books: [color: string, width: number, height: number][] = [
    ['#ff7a66', 26, 3.4],
    ['#ffffff', 23, 2.6],
    ['#3fb4ff', 25, 3.4],
  ];
  books.reduce((y, [c, wd, h]) => {
    block(38, y, -52, wd, h, 16, c);
    return y + h;
  }, DESK_Y);
  block(-6, DESK_Y, -60, 2.2, 1.4, 45, '#23294d');

  /* ---- the computer: front face is the user's screen ---- */
  block(LEFT, DESK_Y, BACK - 1, RIGHT - LEFT, -1 - DESK_Y, FRONT - BACK + 1, '#c9d1df');
  block(LEFT - 1, DESK_Y, BACK - 2, RIGHT - LEFT + 2, 1.6, FRONT - BACK + 4, '#8d99ad');
  block(LEFT + 1, DESK_Y + 2, FRONT, RIGHT - LEFT - 2, -3.4 - DESK_Y, 1, '#232b45');
  for (let i = 0; i < 5; i++) block(RIGHT, -6 - i * 2, BACK + 5, 0.4, 0.9, 15, '#8d99ad');
  block(RIGHT, -17, BACK + 5, 0.4, 2.4, 5, '#232b45');
  block(RIGHT, -17, BACK + 13, 0.4, 2.4, 5, '#232b45');
  block(
    RIGHT,
    -17,
    FRONT - 8,
    0.7,
    3.6,
    3.6,
    new THREE.MeshBasicMaterial({ color: linear('#46ffa8').multiplyScalar(1.4) }),
    false,
  );

  /* ---- the motherboard room ---- */
  block(LEFT, -1, BACK, RIGHT - LEFT, 1, FRONT - BACK, '#1a6446', false);
  const TR = '#2a8560',
    GOLD = '#d9a93a'; // printed traces, solder dots, edge connector
  for (const [x, z, w1, d] of [
    [-31, -12, 60, 0.35],
    [-31, -10.6, 22, 0.35],
    [-9.2, -10.6, 0.35, 4],
    [-31, 9.4, 8, 0.35],
    [-30.4, -9, 0.35, 18],
    [-29.4, -9, 0.35, 18],
    [30, -8, 0.35, 22],
    [29, -8, 0.35, 20],
    [13, -9.6, 16, 0.35],
    [-2, 9.5, 0.35, 6],
    [15, 8, 0.35, 8],
    [-14, -6, 0.35, 20],
    [-13.2, -6, 0.35, 18],
    [0, -3, 0.35, 10],
  ])
    block(x, 0, z, w1, 0.06, d, TR, false);
  for (let i = 0; i < 46; i++) {
    const x = -30 + ((i * 37) % 61),
      z = -12.5 + ((i * 23) % 28);
    block(x, 0, z, 0.9, 0.08, 0.9, i % 3 ? TR : GOLD, false);
  }
  block(LEFT, -1, FRONT - 3, RIGHT - LEFT, 1.12, 3, '#0f3d2c', false);
  for (let i = 0; i < 26; i++)
    block(LEFT + 1 + i * 2.42, 0.1, FRONT - 2.6, 1.5, 0.12, 2.6, GOLD, false);
  block(LEFT, -1, BACK - 1.5, RIGHT - LEFT, 23, 1.5, '#1f7d50');
  block(LEFT - 1.5, -1, BACK - 1.5, 1.5, 23, FRONT - BACK + 1.5, '#7e8a9c');
  block(LEFT - 1.5, 22, BACK - 1.5, RIGHT - LEFT + 1.5, 1, 1.5, '#b4bfce');
  block(LEFT - 1.5, 22, BACK, 1.5, 1, FRONT - BACK, '#b4bfce');
  block(LEFT, 0, BACK, RIGHT - LEFT, 1, 0.5, '#8d99ad');
  block(LEFT, 0, BACK, 0.5, 1, FRONT - BACK, '#5f6b7d');
  for (const [x, y, w1, h] of [
    [-31, 20, 62, 0.35],
    [-31, 19, 30, 0.35],
    [-31, 2.6, 50, 0.35],
    [-31, 3.6, 16, 0.35],
    [-15.2, 3.6, 0.35, 14],
    [-14.2, 3.6, 0.35, 15.4],
    [30, 3, 0.35, 17],
  ])
    block(x, y, BACK, w1, h, 0.12, '#2f9a66', false);
  /* grey side wall: memory sticks and vents */
  for (let i = 0; i < 4; i++) {
    block(LEFT, 4, -9 + i * 3.4, 2.4, 13, 1.5, i % 2 ? '#3fb4ff' : '#ff86c3');
    for (let j = 0; j < 4; j++)
      block(LEFT + 2.4, 5 + j * 3, -8.8 + i * 3.4, 0.3, 2, 1.1, '#1c2338');
  }
  for (let i = 0; i < 5; i++) block(LEFT, 6 + i * 2.6, 7, 0.3, 1.1, 10, '#59657a');
  /* cooling fan on the green wall */
  const fan = buildFan(scene, -22.6, 12.3, BACK);
  /* the tool shelf */
  block(-12, SHELF_Y - 0.8, BACK, 43, 0.9, 7, '#b4bfce');
  block(-12, SHELF_Y - 3.4, BACK + 6, 43, 2.7, 1, '#8d99ad');
  block(-12, SHELF_Y - 3.4, BACK, 1, 2.7, 6, '#7e8a9c');
  block(30, SHELF_Y - 3.4, BACK, 1, 2.7, 6, '#7e8a9c');
  {
    const m = new THREE.Mesh(
      word('TOOLS', '#ffffff'),
      new THREE.MeshBasicMaterial({ vertexColors: true }),
    );
    m.material.color.setScalar(1.3);
    m.scale.set(0.42, 0.42, 0.3);
    m.position.set(-11, SHELF_Y - 3.1, BACK + 7);
    scene.add(m);
  }
  const sign = new THREE.Mesh(
    word('AGENTS', '#ffffff'),
    new THREE.MeshBasicMaterial({
      color: linear('#3dffb4').multiplyScalar(1.8),
      vertexColors: true,
    }),
  );
  sign.scale.set(0.95, 0.95, 0.5);
  sign.position.set(-11, 23.6, BACK - 1);
  scene.add(sign);
  const signGlow = addGlow(scene, '#1fd08c', 1, 0, 26, BACK);
  signGlow.scale.set(46, 17, 1);
  /* neon tubes along the edges */
  const tube = (
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    power = 2.2,
  ) =>
    block(
      x,
      y,
      z,
      w,
      h,
      d,
      new THREE.MeshBasicMaterial({ color: linear(color).multiplyScalar(power) }),
      false,
    );
  tube('#ff5a1f', LEFT, 23, BACK - 0.6, RIGHT - LEFT, 0.35, 0.35);
  tube('#ff5a1f', LEFT - 0.9, 23, BACK, 0.35, 0.35, FRONT - BACK);
  tube('#ff5a1f', LEFT - 1, DESK_Y + 1.7, FRONT + 1.6, RIGHT - LEFT + 2, 0.35, 0.35);
  tube('#ff5a1f', RIGHT + 0.6, DESK_Y + 1.7, BACK, 0.35, 0.35, FRONT - BACK + 2);
  tube('#23d3ff', -12, SHELF_Y - 3.8, BACK + 6.8, 43, 0.3, 0.3);
  tube('#ff3f9a', RIGHT + 0.1, -2.2, BACK + 1, 0.3, 0.3, FRONT - BACK - 2);
  /* capacitors, chips */
  const capG = (c: string, h: number) =>
    voxelGeometry((B) => {
      B(-1, 0, -1, 3, h, 3, c);
      B(-1, h, -1, 3, 1, 3, '#dfe6f2');
      B(0, h, 0, 1, 1, 1, '#7e8a9c');
    }, 0.8);
  const capacitors: [color: string, height: number, x: number, z: number][] = [
    ['#3fb4ff', 4, -28, -11],
    ['#ff7a66', 3, -24.6, -11.4],
    ['#a08cff', 4, -21, -11],
    ['#ffc93c', 3, 29.5, -10.6],
  ];
  capacitors.forEach(([c, h, x, z]) => addMesh(scene, capG(c, h), sharedVoxelMaterial, x, 0, z));
  const chip = (x: number, z: number, a: number, b: number) => {
    block(x, 0, z, a, 1, b, '#1c2338');
    for (let i = 0; i < a - 1; i += 1.4) {
      block(x + 0.4 + i, 0, z - 0.6, 0.6, 0.4, 0.6, '#dfe6f2', false);
      block(x + 0.4 + i, 0, z + b, 0.6, 0.4, 0.6, '#dfe6f2', false);
    }
  };
  chip(25, 12.6, 5, 2.6);
  chip(-30.5, 12.6, 5, 2.6);
  /* diodes and bulbs */
  const leds: Led[] = [];
  const led = (x: number, y: number, z: number, c: string, s = 0.8) => {
    const m = new THREE.MeshBasicMaterial({ color: c }),
      o = new THREE.Mesh(unitCube, m);
    o.scale.setScalar(s);
    o.position.set(x, y, z);
    scene.add(o);
    leds.push({ material: m, color: linear(c), glow: addGlow(scene, c, s * 4.5, x, y, z + 0.3) });
  };
  const LC = ['#ff4d6d', '#46ffa8', '#ffd23f', '#3fc8ff', '#ff86f0'];
  for (let i = 0; i < 15; i++) led(-30 + i * 4.3, 21, BACK + 0.4, LC[i % 5], 0.7);
  for (let i = 0; i < 6; i++) led(-30.6 + i * 2.2, 5.4, BACK + 0.4, LC[(i * 2) % 5], 0.75);
  for (let i = 0; i < 4; i++) led(LEFT + 0.5, 19.6, -8 + i * 3.4, LC[i], 0.8);
  for (let i = 0; i < 7; i++) led(-30.8 + i * 10.2, 0.4, FRONT - 3.8, LC[(i + 1) % 5], 0.6);
  const bulbs: Bulb[] = [];
  for (const [x, y, z] of [
    [LEFT + 1.6, 18.5, 8],
    [LEFT + 1.6, 18.5, 12],
    [LEFT + 1.6, 18.5, 16],
  ]) {
    block(x - 1.6, y + 1, z - 0.5, 1.6, 1, 1, '#3a4458');
    const m = new THREE.MeshBasicMaterial({ color: '#ffe08a' }),
      o = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), m);
    o.position.set(x, y, z);
    scene.add(o);
    bulbs.push({ material: m, glow: addGlow(scene, '#ffb63f', 9, x, y, z) });
  }
  /* sockets on the front edge */
  for (const [k, c] of [
    ['in', '#2f6bff'],
    ['out', '#2fcfa8'],
  ]) {
    block(SOCKET_X[k] - 4, 0, FRONT - 3.2, 8, 1.5, 2.6, c);
    block(SOCKET_X[k] - 3, 1.5, FRONT - 2.6, 6, 0.12, 1.4, '#101728', false);
  }
  /* spotlights on the wall */
  const lamps = [-26, -13, 0, 13, 26].map((x) => {
    block(x - 0.5, 21.6, BACK, 1, 1, 5.4, '#5f6b7d');
    addMesh(
      scene,
      voxelGeometry((B) => {
        B(-1, 0, -1, 3, 2, 3, '#2c3450');
        B(-1, -1, -1, 3, 1, 3, '#ffe9a8');
      }, 0.75),
      sharedVoxelMaterial,
      x,
      20.6,
      BACK + 5,
    );
    return new THREE.Vector3(x, 20.4, BACK + 5);
  });

  mergeStatic(
    scene,
    blocks.filter((mesh) => !keys.includes(mesh)),
  );

  /** Blinking lights, the fan, the steam of the mug and the keyboard. */
  function animate({ now, focus, flash, typing, calm }: RoomMotion) {
    const w = calm ? 1 : now;
    leds.forEach(({ material, color, glow }, i) => {
      const isOn = Math.sin(w * (1.1 + (i % 4) * 0.45) + i * 1.9) > 0.1;
      const b = Math.max(isOn ? 1 : 0.16, flash);
      material.color.copy(color).multiplyScalar(b * 2.2);
      glow.material.opacity = b * 0.3;
    });
    bulbs.forEach(({ material, glow }, i) => {
      const f = 0.82 + (calm ? 0 : 0.1 * Math.sin(w * 1.6 + i * 2)) + flash * 0.18;
      material.color.setRGB(2.6 * f, 1.5 * f, 0.6 * f);
      glow.material.opacity = f * 0.35;
    });
    signGlow.material.opacity = 0.14 + flash * 0.2;
    if (!calm) {
      fan.rotation.z = -now * (2 + focus * 5);
      keys.forEach((key, i) => {
        const isDown = typing && Math.sin(Math.floor(now * 9) * 12.9 + i * 78.2) > 0.86;
        key.position.y = DESK_Y + 2.75 - (isDown ? 1 : 0);
      });
    }
    steam.forEach((puff, i) => {
      const f = (w * 0.16 + i / 3) % 1;
      puff.position.set(54 + f * 3, DESK_Y + 13 + f * 11, -5);
      puff.scale.setScalar(1.6 + f * 2.4);
      (puff.material as THREE.MeshStandardMaterial).opacity = (1 - f) * 0.35;
    });
  }

  return { lamps, animate };
}
