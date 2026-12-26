import { bot, defineLesson, tool, BLUE, ORANGE, TEAL } from './define';
import { cap } from './helpers';

/** The hour each place closes. A visit takes one hour, and the day starts at 10. */
const CLOSES: Record<string, number> = {
  bakery: 11,
  bank: 12,
  library: 13,
  'post office': 14,
  supermarket: 20,
};
const START = 10;
const DONE = 'done: ';

/** The places in the order they were typed, each one once. */
const readPlaces = (text: string) => [
  ...new Set(
    [...text.toLowerCase().matchAll(/bakery|bank|library|post office|supermarket/g)].map(
      (m) => m[0],
    ),
  ),
];

export default defineLesson({
  id: 'planning',
  group: 'Single agent basics',
  title: 'Planning',
  what: 'For a task with several steps, an agent can write a plan first. It looks at everything that has to happen, picks a good order and ticks off each step.',
  realLife:
    'You check when the shops close before you leave the house, not when you stand at the door.',
  experiment: 'Run the first example without a plan. Which doors are closed, and why?',
  placeholder: 'List places: bakery, bank, library, post office, supermarket',
  examples: [
    'Supermarket, library, bank, bakery',
    'Library, bakery, post office',
    'Bakery, then the bank',
  ],
  option: { label: 'Plan first', values: ['Yes', 'No'] },
  check: (input) =>
    readPlaces(input).length > 1
      ? ''
      : 'Name at least two of these: bakery, bank, library, post office, supermarket.',
  view: (memory) =>
    memory.length
      ? {
          heading: 'The plan',
          items: memory.map((line) => ({
            text: line.replace(DONE, ''),
            visible: !line.startsWith(DONE),
          })),
        }
      : null,
  nodes: [
    bot(
      'agent',
      'Agent',
      TEAL,
      'visor',
      -20,
      2,
      'Runs your errands, one per hour, starting at 10:00.',
      'First write a plan with every step in a good order. After each step, check the plan again.',
    ),
    tool('hours', 'Opening hours', 'calendar', ORANGE, 0, -5, 'Knows when every place closes.'),
    tool('town', 'Town', 'box', BLUE, 19, -5, 'Five places. Some close early.'),
  ],
  wires: ['in-agent', 'agent-hours', 'agent-town', 'agent-out'],
  async run(input, option, c) {
    const typed = readPlaces(input);
    let order = typed;
    c.quick = 1.4;
    c.memory.length = 0;
    c.refresh();
    await c.send('you', 'agent', input);

    if (option === 'Yes') {
      await c.send('agent', 'hours', `closing_times(${typed.length} places)`);
      await c.send('hours', 'agent', typed.map((p) => `${cap(p)} ${CLOSES[p]}:00`).join(', '));
      order = [...typed].sort((a, b) => CLOSES[a] - CLOSES[b]);
      await c.work('agent', 'What closes first comes first.', 2.2);
      c.memory.push(...order.map((p, i) => `${START + i}:00 ${cap(p)}`));
      c.refresh();
      c.note('The plan is ready before the first step.');
    } else await c.work('agent', 'I just start with the first one.', 1.8);

    const missed: string[] = [];
    for (const [i, place] of order.entries()) {
      const hour = START + i;
      const isOpen = hour < CLOSES[place];
      await c.send('agent', 'town', `${hour}:00, go to the ${place}`);
      await c.send(
        'town',
        'agent',
        isOpen ? 'Done' : `Closed since ${CLOSES[place]}:00`,
        isOpen ? '' : 'bad',
      );
      if (!isOpen) missed.push(place);
      if (c.memory.length) {
        c.memory[i] = DONE + c.memory[i];
        c.refresh();
      }
    }
    await c.send(
      'agent',
      'you',
      missed.length ? `Not done, already closed: ${missed.join(', ')}.` : 'All errands done.',
      missed.length ? 'bad' : '',
    );
    c.note(
      option === 'Yes'
        ? order.join() === typed.join()
          ? 'Your order was already the best one. Checking it cost one extra call.'
          : 'Same errands, better order. One look ahead saved the day.'
        : missed.length
          ? 'Every single step looked fine. The order was the problem, and nobody looked at it.'
          : 'Lucky: your order happened to work. For short tasks a plan is often not needed.',
    );
  },
  code: `plan = llm(f"Goal: {goal}. List the steps in order.")

while plan:
    step = plan.pop(0)
    result = act(step)
    if result.failed:
        plan = llm(f"{step} failed. Make a new plan.", plan)`,
  quiz: {
    question: 'Halfway through, a step fails. What should a good agent do?',
    answers: ['Finish the old plan anyway', 'Update the plan', 'Start again from zero'],
    correct: 1,
    why: 'A plan is a first guess. Good agents check it after every step and change it when the world does.',
  },
});
