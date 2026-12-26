import type { Model } from './voxels';

/** Face pixels are half as big as the voxels of the robot, so 12 x 12 fill its screen. */
export const FACE_PIXEL = 0.5;

const COLORS: Record<string, string> = {
  E: '#f2fdff', // eyes and mouth
  P: '#ff86b4', // cheeks
  R: '#ff6b81', // open mouth
  A: '#ffd45c', // waiting
  Z: '#a3b0ea', // asleep
  G: '#ff7a45', // glasses
};

/** Turns a drawing, top row first, into one layer of voxels. */
const draw =
  (...rows: string[]): Model =>
  (brush) =>
    rows.forEach((row, i) =>
      [...row].forEach((pixel, x) => {
        if (COLORS[pixel]) brush(x - 6, 13 - i, 0, 1, 1, 1, COLORS[pixel]);
      }),
    );

const EMPTY = '............';
const EYES = '.EEE....EEE.';

export const FACES = {
  awake: draw(EMPTY, EMPTY, EYES, EYES, EYES, EYES, EMPTY, 'PP.E....E.PP', '....EEEE....'),
  talking: draw(
    EMPTY,
    EMPTY,
    EYES,
    EYES,
    EYES,
    EYES,
    EMPTY,
    'PP..EEEE..PP',
    '....RRRR....',
    '....RRRR....',
  ),
  blink: draw(EMPTY, EMPTY, EMPTY, EMPTY, EYES, EMPTY, EMPTY, 'PP.E....E.PP', '....EEEE....'),
  working: draw(
    EMPTY,
    '.EE......EE.',
    '...E....E...',
    EMPTY,
    EYES,
    EYES,
    EMPTY,
    EMPTY,
    '....EEEE....',
  ),
  waiting: draw(
    EMPTY,
    EMPTY,
    '.AAA....AAA.',
    '.AAA....AAA.',
    '.AAA....AAA.',
    EMPTY,
    EMPTY,
    EMPTY,
    '....AAAA....',
  ),
  startled: draw(
    EMPTY,
    EYES,
    EYES,
    EYES,
    EYES,
    EYES,
    EMPTY,
    '.....EE.....',
    '....E..E....',
    '.....EE.....',
  ),
  drowsy: draw(
    EMPTY,
    EMPTY,
    EMPTY,
    EMPTY,
    '.ZZZ....ZZZ.',
    '.EEE....EEE.',
    EMPTY,
    EMPTY,
    '.....ZZ.....',
  ),
  asleep: draw(
    EMPTY,
    EMPTY,
    EMPTY,
    EMPTY,
    'Z..Z....Z..Z',
    '.ZZ......ZZ.',
    EMPTY,
    EMPTY,
    '.....ZZ.....',
  ),
};
export type FaceName = keyof typeof FACES;

export const GLASSES = draw(
  EMPTY,
  '.GGG....GGG.',
  'G...G..G...G',
  'G...GGGG...G',
  'G...G..G...G',
  'G...G..G...G',
  '.GGG....GGG.',
);
