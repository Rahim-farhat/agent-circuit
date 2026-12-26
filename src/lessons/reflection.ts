import { bot, defineLesson, ORANGE, TEAL } from './define';
import { cap, words } from './helpers';

export default defineLesson({
  id: 'reflection',
  group: 'Reliability',
  title: 'Reflection',
  what: 'One agent writes, another criticises, and the writer improves the text. A few rounds beat one attempt.',
  realLife: 'It is a friend who reads your message before you send it.',
  experiment: 'Send the critic away and see what would have been published.',
  placeholder: 'Write a clumsy slogan',
  examples: [
    'our REALLY amazing cafe has very good coffee and also really nice cakes for everyone!!!',
    'Fresh bread, every morning',
    'JUST BUY our very cheap shoes',
  ],
  option: { label: 'Critic', values: ['On', 'Off'] },
  nodes: [
    bot(
      'wr',
      'Writer',
      ORANGE,
      'beret',
      -13,
      1,
      'Writes and rewrites.',
      'You write slogans. Return only the slogan.',
    ),
    bot(
      'cr',
      'Critic',
      TEAL,
      'glasses',
      13,
      -1,
      'Has 3 rules: no shouting, no filler words, 8 words at most.',
      'You are a critic with 3 rules: no shouting, no filler words (very, really, also, just), 8 words at most. If all pass reply exactly "Approved". Otherwise name one problem.',
    ),
  ],
  wires: ['in-wr', 'wr-cr', 'wr-out'],
  waits: 'wr',
  async run(input, option, c) {
    const F = /\b(very|really|also|just|so)\b\s*/gi,
      shout = (s: string) => /!{2,}/.test(s) || /\b[A-Z]{4,}\b/.test(s);
    const bad = (s: string) =>
      shout(s)
        ? 'You are shouting'
        : s.search(F) >= 0
          ? 'Remove filler words'
          : words(s).length > 8
            ? `${words(s).length} words. The limit is 8`
            : '';
    const fix = (s: string) => {
      if (shout(s)) return cap(s.toLowerCase().replace(/!+/g, ''));
      if (s.search(F) >= 0) return cap(s.replace(F, '').trim());
      let w = words(s);
      while (w.length > 8) {
        const i = w
          .map((x) => /^(and|for|with|that|because|but|in|to)$/i.test(x))
          .lastIndexOf(true);
        w = i > 2 ? w.slice(0, i) : w.slice(0, 8);
      }
      return w.join(' ');
    };
    await c.send('you', 'wr', input);
    let d = input;
    if (option === 'Off') {
      await c.work('wr', 'Looks fine to me!', 1.6);
      await c.send('wr', 'you', d, bad(d) ? 'bad' : '');
      return c.note(
        bad(d)
          ? `Published with a problem: ${bad(d).toLowerCase()}.`
          : 'This one was fine. You had no way to know.',
      );
    }
    for (let i = 1; i <= 4; i++) {
      await c.send('wr', 'cr', d);
      const v = await c.ask('cr', bad(d) || 'Approved');
      if (/^approved/i.test(v)) {
        await c.send('cr', 'wr', 'Approved');
        await c.send('wr', 'you', d);
        return c.note(
          i > 1
            ? `Better after ${i - 1} ${i > 2 ? 'rewrites' : 'rewrite'}.`
            : 'Approved the first time.',
        );
      }
      await c.send('cr', 'wr', v, 'bad');
      d = await c.ask('wr', fix(d));
    }
    await c.send('wr', 'you', d);
    c.note('Round limit reached. This is the best version so far.');
  },
  code: `draft = writer(task)
for _ in range(MAX_ROUNDS):
    review = critic(draft, rules)
    if review == "approved":
        break
    draft = writer(draft, review)`,
  quiz: {
    question: 'What makes a critic useful?',
    answers: ['It is always positive', 'Clear rules to check against', 'It writes the text itself'],
    correct: 1,
    why: '"Make it better" is vague. "At most 8 words" can be checked.',
  },
});
