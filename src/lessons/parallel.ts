import { bot, defineLesson, BLUE, PINK, TEAL, YELLOW } from './define';
import { words, typos } from './helpers';

export default defineLesson({
  id: 'parallel',
  group: 'Multi-agent patterns',
  title: 'Working in parallel',
  what: 'When tasks do not depend on each other, agents can work at the same time. The total time is that of the slowest one, not the sum.',
  realLife:
    'Three friends clean three rooms together. You wait for the biggest room, not for all three.',
  experiment: 'Run it both ways and compare the seconds.',
  placeholder: 'Write a text to review',
  examples: [
    'SEND ME teh files NOW!!!',
    'I would like to recieve your feedback, thanks',
    'ur app is great but it is slow',
  ],
  option: { label: 'Reviewers', values: ['All at once', 'One by one'] },
  nodes: [
    bot(
      'lead',
      'Lead',
      YELLOW,
      'visor',
      -22,
      3,
      'Hands out copies and merges the reviews.',
      'You merge reviews into one verdict.',
    ),
    bot(
      'sp',
      'Spelling',
      TEAL,
      'glasses',
      -7,
      5,
      'Looks for spelling mistakes. Takes 2 seconds.',
      'Check spelling only.',
    ),
    bot(
      'to',
      'Tone',
      PINK,
      'beret',
      8,
      -5,
      'Checks if it sounds kind. Takes 4 seconds.',
      'Check tone only: polite or rude?',
    ),
    bot(
      'le',
      'Length',
      BLUE,
      'none',
      23,
      2,
      'Checks the length. Takes 3 seconds.',
      'Check length only: too short, too long or fine?',
    ),
  ],
  wires: ['in-lead', 'lead-sp', 'lead-to', 'lead-le', 'lead-out'],
  waits: 'lead',
  async run(input, option, c) {
    const t = typos(input),
      rude =
        /!!|\bNOW\b/.test(input) ||
        input.replace(/[^A-Z]/g, '').length > input.replace(/[^a-z]/g, '').length * 0.5,
      n = words(input).length;
    const J: [id: 'sp' | 'to' | 'le', seconds: number, review: string][] = [
      ['sp', 2, t.length ? `${t.length} to fix: ${t.join(', ')}` : 'No mistakes found'],
      ['to', 4, rude ? 'Sounds like shouting' : 'Tone is fine'],
      ['le', 3, `${n} words, ${n > 25 ? 'too long' : n < 4 ? 'too short' : 'good length'}`],
    ];
    await c.send('you', 'lead', input);
    const go = async ([i, d, a]: (typeof J)[number]) => {
      await c.send('lead', i, 'Review this');
      const r = await c.ask(i, a, d);
      await c.send(i, 'lead', r);
      return r;
    };
    let r: string[] = [];
    if (option === 'All at once') r = await Promise.all(J.map(go));
    else for (const j of J) r.push(await go(j));
    const a = await c.ask('lead', r.join('. ') + '.');
    await c.send('lead', 'you', a);
    c.note(
      option === 'All at once'
        ? 'Review time: 4 seconds, the slowest reviewer.'
        : 'Review time: 2 + 4 + 3 = 9 seconds.',
    );
  },
  code: `# one by one: 9 seconds
for r in reviewers: await r(text)

# all at once: 4 seconds
await asyncio.gather(*[r(text) for r in reviewers])`,
  quiz: {
    question: 'When should agents NOT run in parallel?',
    answers: [
      'When there are more than two',
      'When the text is short',
      'When one needs the result of another',
    ],
    correct: 2,
    why: 'If B needs what A produces, B has to wait. That is a pipeline.',
  },
});
