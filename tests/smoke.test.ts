import { expect, test } from 'vitest';
import { smokeSize, type Direction } from '../src/app/smoke';

const spots = [0, 0.25, 0.5, 0.75, 1].flatMap((x) => [0, 0.5, 1].map((puff) => [x, puff] as const));
const directions: Direction[] = [1, -1];

test('the stage is clear at both ends and hidden when the lesson changes', () => {
  for (const direction of directions)
    for (const [x, puff] of spots) {
      expect(smokeSize(x, puff, 0, direction, false)).toBeCloseTo(0);
      expect(smokeSize(x, puff, 1, direction, false)).toBeCloseTo(1);
      expect(smokeSize(x, puff, 0, direction, true)).toBeCloseTo(1);
      expect(smokeSize(x, puff, 1, direction, true)).toBeCloseTo(0);
    }
});

test('smoke that turns around continues without a jump', () => {
  for (const [x, puff] of spots)
    expect(smokeSize(x, puff, 0.7, -1, false)).toBeCloseTo(smokeSize(x, puff, 0.3, 1, true));
});
