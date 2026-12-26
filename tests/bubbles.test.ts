import { expect, test } from 'vitest';
import { BubblePlacer } from '../src/world/bubbles';

/** Only the parts of an element that the placer uses. */
const fakeBubble = () =>
  ({ textContent: 'Hi', offsetWidth: 100, offsetHeight: 30, style: {} }) as unknown as HTMLElement;

test('a message label does not cover the lit cable', () => {
  const placer = new BubblePlacer();
  const points = Array.from({ length: 41 }, (_, i): [number, number] => [300, 100 + i * 10]);
  placer.getAvoided = () => [{ points, cost: 60 }];
  const label = fakeBubble();
  placer.place(label, 300, 300, 600, 600);
  const [left] = label.style.transform.match(/[\d.]+/g)!.map(Number);
  expect(left > 300 || left + 100 < 300).toBe(true);
});
