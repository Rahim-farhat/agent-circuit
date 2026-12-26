import { expect, test } from 'vitest';
import { STARTLE_TIME, startlePose } from '../src/world/startle';

test('a clicked robot wakes up, looks around and falls asleep again', () => {
  const faces = [0.1, 0.8, 1.5, 2.2].map((time) => startlePose(time).face);
  expect(faces).toEqual(['startled', 'awake', 'drowsy', 'asleep']);
});

test('the reaction ends in the sleeping pose', () => {
  const { face, jump, look, nod, arms, awake } = startlePose(STARTLE_TIME);
  expect(face).toBe('asleep');
  for (const value of [jump, look, nod, arms, awake]) expect(value).toBeCloseTo(0);
});
