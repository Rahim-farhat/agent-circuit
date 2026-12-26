import { bot, defineLesson, tool, PURPLE, TEAL } from './define';

export default defineLesson({
  id: 'agent-loop',
  group: 'Single agent basics',
  title: 'The agent loop',
  what: 'Agents work in a loop: think, act, look at the result, then think again. The loop ends when the goal is reached or a limit is hit.',
  realLife:
    'It is how you find the right shower temperature: turn the tap, feel the water, adjust, repeat.',
  experiment:
    'Set the step limit to 4 and hide the number 99. The agent runs out of steps, which is what protects you from endless loops.',
  placeholder: 'Hide a number from 1 to 100',
  examples: ['37', '50', '99'],
  numeric: true,
  option: { label: 'Step limit', values: ['10', '4'] },
  check: (input) =>
    /^\d+$/.test(input.trim()) && +input >= 1 && +input <= 100
      ? ''
      : 'Type a whole number from 1 to 100.',
  nodes: [
    bot(
      'agent',
      'Agent',
      TEAL,
      'glasses',
      -12,
      1,
      'Does not know your number. It can only guess and look at the answer.',
    ),
    tool(
      'box',
      'Secret box',
      'box',
      PURPLE,
      14,
      -1,
      'Holds your number. It answers higher, lower or yes.',
    ),
  ],
  wires: ['in-box', 'in-agent', 'agent-box', 'agent-out'],
  async run(input, option, c) {
    const x = +input,
      max = Number(option);
    c.quick = 1.5;
    await c.send('you', 'box', `Hide ${x}`);
    await c.send('you', 'agent', 'Find my number, 1 to 100');
    let lo = 1,
      hi = 100;
    for (let i = 1; i <= max; i++) {
      const g = Math.floor((lo + hi) / 2);
      await c.work('agent', `Think: it is between ${lo} and ${hi}. Try the middle.`, 1.6);
      await c.send('agent', 'box', `Act: is it ${g}?`);
      const r = g === x ? 'Yes!' : x > g ? 'Higher' : 'Lower';
      await c.send('box', 'agent', `Observe: ${r}`);
      if (g === x) {
        await c.send('agent', 'you', `It is ${g}. Found in ${i} ${i > 1 ? 'steps' : 'step'}.`);
        return c.note('Each observation changed the next thought. That is the loop.');
      }
      if (x > g) lo = g + 1;
      else hi = g - 1;
    }
    await c.send(
      'agent',
      'you',
      `I stopped after ${max} steps. It is between ${lo} and ${hi}.`,
      'bad',
    );
    c.note(
      'The step limit stopped the loop. Without one, a confused agent can run and cost money forever.',
    );
  },
  code: `for step in range(MAX_STEPS):
    thought = think(goal, history)
    result = act(thought)
    history.append(result)       # observe
    if result == "yes":
        break`,
  quiz: {
    question: 'Why do agents need a step limit?',
    answers: [
      'To make them think faster',
      'To make answers shorter',
      'To stop them looping forever',
    ],
    correct: 2,
    why: 'If the goal is never reached, only a limit ends the loop.',
  },
});
