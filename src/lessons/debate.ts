import { bot, defineLesson, BLUE, ORANGE, PURPLE } from './define';
import { cap } from './helpers';

/** Splits "Should I do A or B?" into A and B. */
const choices = (input: string) =>
  input
    .replace(/[?.!]+$/, '')
    .match(/^(?:should (?:i|we) |is it better to )?(.+?)\s+or\s+(.+)$/i)
    ?.slice(1);

export default defineLesson({
  id: 'debate',
  group: 'Multi-agent patterns',
  title: 'Debate',
  what: 'Two agents defend opposite sides and a judge decides. Weak arguments get challenged before you see the answer.',
  realLife: 'It is a court: two lawyers and one judge who has to hear both.',
  experiment: 'Change what the judge cares about. The same arguments give a different winner.',
  placeholder: 'Ask a question with "or"',
  examples: [
    'Python or JavaScript?',
    'Study in the morning or at night?',
    'Big project or small project?',
  ],
  option: { label: 'Judge values', values: ['Quick results', 'Long term'] },
  check: (input) => (choices(input) ? '' : 'Write two choices with "or" between them.'),
  nodes: [
    bot(
      'a',
      'Side A',
      ORANGE,
      'none',
      -20,
      2,
      'Defends the first choice.',
      'You defend the first choice in a friendly debate. Give your single best argument.',
    ),
    bot(
      'j',
      'Judge',
      PURPLE,
      'wig',
      0,
      -5,
      'Hears both sides, then decides.',
      'You are a fair judge. Pick one side and give the reason.',
    ),
    bot(
      'b',
      'Side B',
      BLUE,
      'none',
      20,
      2,
      'Defends the second choice.',
      'You defend the second choice in a friendly debate. Give your single best argument.',
    ),
  ],
  wires: ['in-a', 'in-b', 'a-b', 'a-j', 'j-b', 'j-out'],
  waits: 'a',
  async run(input, option, c) {
    const [A, Z] = choices(input)!;
    await Promise.all([c.send('you', 'a', `Defend: ${A}`), c.send('you', 'b', `Defend: ${Z}`)]);
    const x = await c.ask('a', `${cap(A)}: you see results sooner.`);
    await c.send('a', 'b', x);
    const y = await c.ask('b', `Sooner is not better. ${cap(Z)} pays off for longer.`);
    await c.send('b', 'a', y);
    await Promise.all([c.send('a', 'j', 'My case: ' + x), c.send('b', 'j', 'My case: ' + y)]);
    const w = option === 'Quick results' ? A : Z;
    const v = await c.ask('j', `${cap(w)}, because you value ${option.toLowerCase()}.`);
    await c.send('j', 'you', v);
    c.note(
      'These debaters reuse stock arguments whatever you ask, so do not take the verdict as advice. The pattern is the lesson.',
    );
  },
  code: `case_a = agent_a(question)
case_b = agent_b(question, reply_to=case_a)
verdict = judge(case_a, case_b, values)`,
  quiz: {
    question: 'Why use a debate?',
    answers: [
      'Weak arguments get challenged',
      'It is the cheapest pattern',
      'It always finds the truth',
    ],
    correct: 0,
    why: 'It costs more calls and can still be wrong, but bad reasoning is harder to hide.',
  },
});
