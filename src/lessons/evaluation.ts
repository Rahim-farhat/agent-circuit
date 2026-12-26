import { bot, defineLesson, tool, BLUE, PURPLE, YELLOW } from './define';
import { calc } from './helpers';

const SUM = /^\d+(\.\d+)?(\s*[-+*/]\s*\d+(\.\d+)?)+$/;
const SAVED = ['7 * 6', '2 + 3 * 4', '10 / 4'];

/** Version 1 has a bug: it works from left to right, so 2 + 3 * 4 becomes 20. */
function leftToRight(sum: string): number {
  const [first, ...rest] = sum.match(/[\d.]+|[-+*/]/g)!;
  let value = Number(first);
  for (let i = 0; i < rest.length; i += 2) {
    const next = Number(rest[i + 1]);
    if (rest[i] === '+') value += next;
    else if (rest[i] === '-') value -= next;
    else if (rest[i] === '*') value *= next;
    else value /= next;
  }
  return Math.round(value * 1e6) / 1e6;
}

export default defineLesson({
  id: 'evaluation',
  group: 'In production',
  title: 'Evaluation',
  what: 'An evaluation is an exam for your agent: a fixed list of questions with known answers. You run it after every change and compare the scores.',
  realLife:
    'A cook tastes every dish again after changing the recipe, not only the one that was bad.',
  experiment: 'Version 2 was made to fix "2 + 3 * 4". Run both versions and see what else changed.',
  placeholder: 'Add your own test, like 8 + 2 * 5',
  examples: ['8 + 2 * 5', '9 / 2', '12 + 30'],
  option: { label: 'Agent', values: ['Version 1', 'Version 2'] },
  check: (input) =>
    SUM.test(input.trim()) && calc(input)
      ? ''
      : 'Type a calculation with + - * or /, for example 8 + 2 * 5.',
  nodes: [
    bot(
      'tester',
      'Tester',
      BLUE,
      'visor',
      -20,
      2,
      'Asks every question and compares the answers. This is normal code.',
    ),
    tool('tests', 'Test set', 'book', PURPLE, 0, -5, 'Questions with the correct answers.'),
    bot(
      'agent',
      'Agent',
      YELLOW,
      'antenna',
      20,
      1,
      'The agent being tested. It does sums in its head.',
      'You solve calculations. Reply with the number only.',
    ),
  ],
  wires: ['in-tester', 'tester-tests', 'tester-agent', 'tester-out'],
  waits: 'tester',
  async run(input, option, c) {
    const cases = [...SAVED, input.trim()];
    // Version 2 has a new bug: it rounds to whole numbers.
    const solve = (sum: string) =>
      option === 'Version 1' ? leftToRight(sum) : Math.round(calc(sum)!.v);
    c.quick = 1.7;
    await c.send('you', 'tester', `Add a test: ${input}`);
    await c.send('tester', 'tests', `save("${input}")`);
    await c.send('tests', 'tester', `${cases.length} tests with answers`);

    const failed: string[] = [];
    for (const sum of cases) {
      const expected = calc(sum)!.v;
      await c.send('tester', 'agent', sum);
      const answer = solve(sum);
      await c.work('agent', 'Thinking...', 1.2);
      const isRight = answer === expected;
      await c.send('agent', 'tester', String(answer), isRight ? '' : 'bad');
      await c.work('tester', isRight ? 'Pass' : `Fail: it should be ${expected}`, 1.3);
      if (!isRight) failed.push(sum);
    }
    const score = `${option}: ${cases.length - failed.length} of ${cases.length} passed.`;
    await c.send(
      'tester',
      'you',
      failed.length ? `${score} Failed: ${failed.join(', ')}` : score,
      failed.length ? 'bad' : '',
    );
    c.note(
      option === 'Version 1'
        ? 'Version 1 works from left to right. Now test version 2, which fixes that.'
        : 'Version 2 fixed "2 + 3 * 4" but now rounds, so "10 / 4" broke. You only see that because the old tests ran again.',
    );
  },
  code: `tests = [("7 * 6", 42), ("2 + 3 * 4", 14), ("10 / 4", 2.5)]

passed = 0
for question, expected in tests:
    if agent(question) == expected:
        passed += 1

print(f"{passed} of {len(tests)} passed")`,
  quiz: {
    question: 'You changed the prompt to fix one mistake. What now?',
    answers: ['Test only that mistake', 'Run all the tests again', 'Publish it right away'],
    correct: 1,
    why: 'A fix in one place often breaks another. For answers without one correct wording, a person or a second model can give the grade.',
  },
});
