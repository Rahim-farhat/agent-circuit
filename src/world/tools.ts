import type { ToolModel } from '../types';
import { shade } from './kit';
import type { Model } from './voxels';

/** The voxel model of each tool, in the color of the lesson. */
export const TOOL_MODELS: Record<ToolModel, (color: string) => Model> = {
  calc: (color) => (brush) => {
    brush(-4, 0, -2, 9, 11, 4, color);
    brush(-3, 7, 2, 7, 3, 1, '#e6ffe9');
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        brush(-3 + i * 3, 1 + j * 2, 2, 1, 1, 1, i === 2 ? '#ffc93c' : '#fff');
  },
  calendar: (color) => (brush) => {
    brush(-5, 0, -1, 11, 10, 3, '#fff');
    brush(-5, 7, -1, 11, 3, 3, color);
    brush(-3, 10, 0, 1, 1, 1, '#4a5278');
    brush(3, 10, 0, 1, 1, 1, '#4a5278');
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        brush(
          -4 + i * 3 - (i > 2 ? 1 : 0),
          1 + j * 2,
          2,
          1,
          1,
          1,
          i === 2 && j === 1 ? '#ff5a5f' : '#a9b6da',
        );
  },
  abc: (color) => (brush) => {
    brush(-6, 0, -3, 6, 6, 6, color);
    brush(1, 0, -3, 6, 6, 6, '#ffc93c');
    brush(-3, 6, -3, 6, 6, 6, '#ff7a66');
    for (const [x, y] of [
      [-5, 1],
      [2, 1],
      [-2, 7],
    ]) {
      brush(x, y, 3, 1, 3, 1, '#fff');
      brush(x + 3, y, 3, 1, 3, 1, '#fff');
      brush(x + 1, y + 3, 3, 2, 1, 1, '#fff');
      brush(x + 1, y + 1, 3, 2, 1, 1, '#fff');
    }
  },
  box: (color) => (brush) => {
    brush(-5, 0, -4, 10, 7, 8, color);
    brush(-6, 7, -5, 12, 2, 10, shade(color, 0.86));
    brush(-1, 0, 4, 2, 7, 1, '#fff');
    brush(-1, 7, 5, 2, 2, 1, '#fff');
    brush(-1, 9, -5, 2, 1, 10, '#fff');
    brush(-3, 10, -1, 2, 2, 2, '#fff');
    brush(1, 10, -1, 2, 2, 2, '#fff');
  },
  ctx: () => (brush) => {
    brush(-5, 0, -3, 11, 1, 7, '#4a5278');
    brush(-5, 0, -3, 1, 14, 1, '#4a5278');
    brush(5, 0, -3, 1, 14, 1, '#4a5278');
    brush(-5, 14, -3, 11, 1, 1, '#4a5278');
  },
  book: (color) => (brush) => {
    brush(-6, 0, -3, 12, 1, 8, '#e0a56b');
    brush(-5, 1, -3, 10, 9, 2, color);
    brush(-4, 2, -1, 8, 7, 1, '#fff');
    brush(-3, 7, 0, 6, 1, 1, '#a9b6da');
    brush(-3, 5, 0, 6, 1, 1, '#a9b6da');
    brush(-3, 3, 0, 4, 1, 1, '#a9b6da');
    for (let i = 2; i < 9; i += 2) brush(-6, i, -2, 1, 1, 1, '#4a5278');
  },
  shelf: () => (brush) => {
    brush(-7, 0, -2, 15, 13, 4, '#e0a56b');
    for (let j = 0; j < 3; j++) {
      brush(-6, 1 + j * 4, 0, 13, 3, 2, 0);
      ['#ff7a66', '#2fcfa8', '#ffc93c', '#a08cff', '#fff', '#3fb4ff'].forEach((q, i) =>
        brush(-6 + ((i * 2 + j) % 12), 1 + j * 4, 0, 1 + (i % 2), 3, 1, q),
      );
    }
  },
  mail: (color) => (brush) => {
    brush(-5, 0, -2, 11, 13, 3, '#4a5278');
    brush(-4, 1, 1, 9, 11, 1, '#fff');
    [color, '#ff7a66', '#2fcfa8', '#ffc93c', '#a08cff', '#ff86c3'].forEach((q, i) =>
      brush(-3 + (i % 2) * 4, 2 + Math.floor(i / 2) * 3, 2, 3, 2, 1, q),
    );
  },
  radar: (color) => (brush) => {
    brush(-3, 0, -3, 6, 2, 6, '#7f8bb0');
    brush(-1, 2, -1, 2, 3, 2, '#a9b6da');
    brush(-5, 5, -1, 10, 7, 2, color);
    brush(-3, 6, 1, 6, 5, 1, '#fff');
    brush(0, 8, 2, 1, 1, 2, '#ff5a5f');
  },
  radio: (color) => (brush) => {
    brush(-6, 0, -2, 12, 8, 5, color);
    brush(-5, 1, 3, 5, 5, 1, '#4a5278');
    brush(-4, 2, 4, 3, 3, 1, '#a9b6da');
    brush(1, 4, 3, 4, 2, 1, '#e6ffe9');
    brush(1, 1, 3, 1, 1, 1, '#ffc93c');
    brush(3, 1, 3, 1, 1, 1, '#ff7a66');
    brush(4, 8, 0, 1, 4, 1, '#7f8bb0');
  },
};
