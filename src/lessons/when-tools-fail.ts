import { bot, defineLesson, tool, ORANGE, PURPLE, TEAL } from './define';
import { cap } from './helpers';

export default defineLesson({
  id: 'when-tools-fail',
  group: 'Reliability',
  title: 'When things fail',
  what: 'Tools break. A solid agent tries again, then switches to a backup, and is honest when nothing works.',
  realLife: 'The bus is late: you wait a bit, then you take a taxi.',
  experiment: 'Set the main tool to "Always fails" and watch the backup take over.',
  placeholder: 'Name a city',
  examples: ['Sousse', 'Paris', 'Tokyo'],
  option: { label: 'Main tool', values: ['Fails once', 'Always fails', 'Works'] },
  nodes: [
    bot('agent', 'Agent', PURPLE, 'none', -20, 2, 'Counts its attempts and has a plan B.'),
    tool(
      'main',
      'Main weather tool',
      'radar',
      ORANGE,
      0,
      -5,
      'The first choice. You can break it.',
    ),
    tool('back', 'Backup tool', 'radio', TEAL, 20, 2, 'Slower, but it works.'),
  ],
  wires: ['in-agent', 'agent-main', 'agent-back', 'agent-out'],
  async run(input, option, c) {
    const T = 12 + ([...input.toLowerCase()].reduce((a, x) => a + x.charCodeAt(0), 0) % 18),
      city = cap(input.trim());
    await c.send('you', 'agent', `Weather in ${city}?`);
    for (let i = 1; i <= 2; i++) {
      await c.send('agent', 'main', `weather("${city}"), try ${i}`);
      await c.work('main', '...', 1);
      if (option === 'Works' || (option === 'Fails once' && i === 2)) {
        await c.send('main', 'agent', `${T} degrees`);
        await c.send('agent', 'you', `${city}: ${T} degrees.`);
        return c.note(
          (i > 1
            ? 'The second try worked. Many failures are temporary. '
            : 'No problem this time. ') + 'The temperature is invented.',
        );
      }
      await c.send('main', 'agent', 'Error 503', 'bad');
      await c.work('agent', i < 2 ? 'Failed. I wait, then try again.' : 'Failed twice. Plan B.', 2);
    }
    await c.send('agent', 'back', `weather("${city}")`);
    await c.work('back', 'Slow but working...', 2);
    await c.send('back', 'agent', `${T} degrees`);
    await c.send('agent', 'you', `${city}: ${T} degrees, from the backup.`);
    c.note('The agent said which source it used. The temperature is invented.');
  },
  code: `for attempt in range(2):
    try:
        return main_tool(city)
    except ToolError:
        sleep(2 ** attempt)      # wait longer each time

return backup_tool(city)`,
  quiz: {
    question: 'A tool fails once. What is the best first move?',
    answers: ['Invent a result', 'Wait a little and try again', 'Stop forever'],
    correct: 1,
    why: 'Short failures are common. Inventing a result is the worst option, because nobody notices.',
  },
});
