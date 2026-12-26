import { bot, defineLesson, ORANGE, PURPLE, YELLOW } from './define';
import { STOP, cap, words, fixText } from './helpers';

export default defineLesson({
  id: 'pipeline',
  group: 'Multi-agent patterns',
  title: 'Pipeline',
  what: 'Each agent does one step and passes its result to the next. It is simple and predictable.',
  realLife: 'It is a sandwich line: bread, filling, wrapping, always in that order.',
  experiment:
    'Let the first robot make a mistake. Everyone after it works perfectly, on wrong information.',
  placeholder: 'Write a messy message',
  examples: [
    'hey can u send me teh report by friday thx',
    'pls book a room for 12 people tmrw',
    'i cant come to the meting on monday',
  ],
  option: { label: 'First robot', values: ['Careful', 'Makes a mistake'] },
  nodes: [
    bot(
      'fix',
      'Fixer',
      YELLOW,
      'glasses',
      -20,
      1,
      'Corrects spelling.',
      'Correct spelling and grammar only. Return only the corrected message.',
    ),
    bot(
      'pol',
      'Polisher',
      ORANGE,
      'beret',
      0,
      -1,
      'Makes it polite.',
      'Make the message polite and natural. Keep every fact. Return only the message.',
    ),
    bot(
      'fmt',
      'Formatter',
      PURPLE,
      'visor',
      20,
      -2,
      'Turns it into an email.',
      'Turn the message into a very short email starting with "Subject:". Keep every fact.',
    ),
  ],
  wires: ['in-fix', 'fix-pol', 'pol-fmt', 'fmt-out'],
  async run(input, option, c) {
    await c.send('you', 'fix', input);
    let a = await c.ask('fix', fixText(input));
    const good = a;
    if (option !== 'Careful') {
      const d = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|today)\b/i;
      a = d.test(a)
        ? a.replace(d, (m) => (/tuesday/i.test(m) ? 'Thursday' : 'Tuesday'))
        : /\d+/.test(a)
          ? a.replace(/\d+/, (m) => String(+m * 10))
          : a.replace(/\s*\S+$/, '.');
      c.note(`Mistake added: "${good}" became "${a}"`);
    }
    await c.send('fix', 'pol', a, option === 'Careful' ? '' : 'bad');
    let p = a
      .replace(/^(hey|hi|yo|hello)[, ]*/i, '')
      .replace(/[, ]*thanks\.?$/i, '')
      .replace(/[.?!]$/, '');
    const ask = /^(can|could|will) you|^please/i.test(p);
    p = p
      .replace(/^please\s*/i, 'Could you ')
      .replace(/^(can|could|will) you\s*/i, 'Could you ')
      .replace(/^Could you\s*/, 'Could you please ');
    p = ask
      ? cap(p) + '? Thank you.'
      : cap(p.replace(/^I can't/, "Unfortunately, I can't")) + '. Thank you for understanding.';
    p = await c.ask('pol', p);
    await c.send('pol', 'fmt', p, option === 'Careful' ? '' : 'bad');
    const s = words(p.replace(/[^a-z0-9 ']/gi, ''))
      .filter(
        (w) =>
          !STOP.has(w.toLowerCase()) &&
          !/^(could|please|thank|send|by|unfortunately|can't|come|understanding|book)$/i.test(w),
      )
      .slice(0, 3)
      .join(' ');
    const e = await c.ask(
      'fmt',
      `Subject: ${cap(s) || 'Quick note'}. Hello, ${/^I\b/.test(p) ? p : p[0].toLowerCase() + p.slice(1)}`,
    );
    await c.send('fmt', 'you', e, option === 'Careful' ? '' : 'bad');
    if (option !== 'Careful')
      c.note('Nobody caught it, because each robot only sees the message before it.');
  },
  code: `text = fixer(message)
text = polisher(text)
email = formatter(text)`,
  quiz: {
    question: 'What is the main weakness of a pipeline?',
    answers: [
      'An early mistake travels to the end',
      'Agents argue too much',
      'It only works with 3 agents',
    ],
    correct: 0,
    why: 'Later agents trust what they receive. That is why pipelines often add a check in the middle.',
  },
});
