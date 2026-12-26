/** Seconds until the smoke hides the stage, and until it is gone again. */
const COVER_TIME = 0.6;
const CLEAR_TIME = 0.7;
/** How ragged the edge is, and how long a cube takes to grow. 1 is the width of the stage. */
const PUFF = 0.17;
const SOFTNESS = 0.13;
const MARGIN = PUFF + SOFTNESS;

const SHADES = 12;
const DARK = [38, 44, 88];
const LIGHT = [172, 190, 228];
/** Thin smoke catches the neon light. */
const NEON = [82, 230, 214];

/** 1 moves to the right, -1 to the left. */
export type Direction = 1 | -1;

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

function random(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Soft random hills, from 0 to 1. */
export function noise(x: number, y: number): number {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const u = smooth(x - left);
  const v = smooth(y - top);
  const row = (r: number) => random(left, r) * (1 - u) + random(left + 1, r) * u;
  return row(top) * (1 - v) + row(top + 1) * v;
}

/**
 * Size of the smoke cube at `x` (from 0 to 1 across the stage), from 0 to 1.
 * `progress` goes from 0 to 1 while the smoke comes, and again while it leaves.
 */
export function smokeSize(
  x: number,
  puff: number,
  progress: number,
  direction: Direction,
  isLeaving: boolean,
): number {
  const ragged = x + (puff * 2 - 1) * PUFF;
  const distance = direction > 0 ? ragged : 1 - ragged;
  const front = -MARGIN + progress * (1 + 2 * MARGIN);
  const passed = smooth(clamp01((front - distance + SOFTNESS) / (2 * SOFTNESS)));
  return isLeaving ? 1 - passed : passed;
}

const mix = (a: number[], b: number[], t: number) =>
  a.map((value, i) => value + (b[i] - value) * t);

/** Draws a cube seen from a corner. Its outline is a hexagon, so cubes side by side leave no gaps. */
function drawCube(color: number[], radius: number): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  const half = (Math.sqrt(3) / 2) * radius;
  sprite.width = Math.ceil(half * 2);
  sprite.height = Math.ceil(radius * 2);
  const context = sprite.getContext('2d')!;
  context.translate(sprite.width / 2, sprite.height / 2);
  const face = (light: number, points: number[][]) => {
    context.fillStyle = `rgb(${color.map((c) => Math.min(255, Math.round(c * light))).join()})`;
    context.beginPath();
    points.forEach(([x, y]) => context.lineTo(x * half, y * radius));
    context.fill();
  };
  const hexagon = [
    [0, -1],
    [1, -0.5],
    [1, 0.5],
    [0, 1],
    [-1, 0.5],
    [-1, -0.5],
  ];
  const [top, topRight, right, bottom, left, topLeft] = hexagon;
  // Below the faces, so that no light shows through the seams.
  face(0.8, hexagon);
  face(1.1, [top, topRight, [0, 0], topLeft]);
  face(0.86, [topLeft, [0, 0], bottom, left]);
  face(0.66, [topRight, right, bottom, [0, 0]]);
  return sprite;
}

/** A cloud of voxel smoke that rolls over the stage while something changes behind it. */
export function createSmoke(stage: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.id = 'smoke';
  canvas.hidden = true;
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const context = canvas.getContext('2d')!;

  let sprites: HTMLCanvasElement[][] = [];
  let radius = 0;
  let isRunning = false;
  let isLeaving = false;
  let progress = 0;
  let direction: Direction = 1;
  let time = 0;
  let onCovered = () => {};

  function resize() {
    const ratio = Math.min(devicePixelRatio, 1.5);
    const width = Math.round(stage.clientWidth * ratio);
    const height = Math.round(stage.clientHeight * ratio);
    if (canvas.width === width && canvas.height === height && sprites.length) return;
    canvas.width = width;
    canvas.height = height;
    radius = Math.max(11, Math.min(20, stage.clientWidth / 48)) * ratio;
    sprites = [0, 0.75].map((neon) =>
      Array.from({ length: SHADES }, (_, i) =>
        drawCube(mix(mix(DARK, LIGHT, i / (SHADES - 1)), NEON, neon), radius * 1.5),
      ),
    );
  }

  function draw() {
    const { width, height } = canvas;
    context.clearRect(0, 0, width, height);
    const stepX = Math.sqrt(3) * radius;
    const stepY = 1.5 * radius;
    const rows = Math.ceil(height / stepY) + 1;
    const columns = Math.ceil(width / stepX) + 1;
    for (let row = 0; row <= rows; row++)
      for (let column = 0; column <= columns; column++) {
        const x = (column + (row % 2) / 2) * stepX;
        const y = row * stepY;
        // Measured in cubes, so that the clouds look the same on every screen.
        const u = x / radius / 9;
        const v = y / radius / 9;
        const grain = random(column, row);
        const puff = noise(u, v + 40) * 0.8 + grain * 0.2;
        // The front leans forward a little.
        const across = (x / width + (1 - y / height) * 0.2) / 1.2;
        const size = smokeSize(clamp01(across), puff, progress, direction, isLeaving);
        if (size < 0.04) continue;

        const cloud = noise(u * 1.4 - time * 0.9 * direction, v * 1.4 + time * 0.7);
        const detail = noise(u * 4, v * 4 + time);
        const light = clamp01((cloud * 0.7 + detail * 0.2 + grain * 0.1 - 0.15) * 1.4);
        const sprite = sprites[size < 0.6 ? 1 : 0][Math.round(light * (SHADES - 1))];
        // Brighter parts bulge out. At full size, neighbors always touch.
        const scale = (size * (1.06 + light * 0.4)) / 1.5;
        const w = sprite.width * scale;
        const h = sprite.height * scale;
        // Loose cubes float up.
        const rise = (1 - size) * radius * 2.5;
        context.drawImage(sprite, x - w / 2, y - h / 2 - rise, w, h);
      }
  }

  function start() {
    isRunning = true;
    let last = performance.now();
    const loop = (now: number) => {
      // Slow frames, such as building the next lesson, must not skip a part of the smoke.
      const dt = Math.max(0, Math.min(0.034, (now - last) / 1000));
      last = now;
      time += dt;
      progress = Math.min(1, progress + dt / (isLeaving ? CLEAR_TIME : COVER_TIME));
      draw();
      if (progress === 1) {
        if (isLeaving) {
          isRunning = false;
          canvas.hidden = true;
          return;
        }
        onCovered();
        isLeaving = true;
        progress = 0;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  return {
    /** Calls `change` once the stage is hidden. Only the last call counts when several come at once. */
    play(towards: Direction, change: () => void) {
      onCovered = change;
      if (!isRunning) {
        direction = towards;
        isLeaving = false;
        progress = 0;
        resize();
        canvas.hidden = false;
        start();
      } else if (isLeaving) {
        // The smoke turns around and comes back from where it is.
        isLeaving = false;
        direction = direction > 0 ? -1 : 1;
        progress = 1 - progress;
      }
    },
  };
}

export type Smoke = ReturnType<typeof createSmoke>;
