import { expect, it } from 'vitest';
import { calc, dayOf, fixText, letters, search } from '../src/lessons/helpers';

it.each([
  ['What is 48 * 17 + 9?', 825],
  ['(2 + 3) * 4', 20],
  ['2 ^ 3 ^ 2', 512],
  ['10 divided by 4', 2.5],
  ['1,000 minus 1', 999],
])('calculates "%s"', (text, value) => expect(calc(text)?.v).toBe(value));

it('has no result without a calculation', () => {
  expect(calc('Hello')).toBeNull();
  expect(calc('1 / 0')).toBeNull();
});

it('finds weekdays, letters, pages and typos', () => {
  expect(dayOf('What day is 14 July 2027?')).toEqual({ e: '14 July 2027', v: 3 });
  expect(letters('How many r in strawberry?')?.v).toBe(3);
  expect(search('Can I bring my dog?')[0].t).toBe('Pets');
  expect(search('Do you sell T-shirts?')).toEqual([]);
  expect(fixText('send teh report on monday')).toBe('Send the report on Monday.');
});
