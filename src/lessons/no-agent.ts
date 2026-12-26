import { bot, defineLesson, tool, ORANGE, PURPLE, YELLOW } from './define';
import { calc, cap, dayOf, DAYS, letters } from './helpers';

type Method = 'code' | 'model' | 'agent';
interface Attempt {
  text: string;
  isGood: boolean;
}

/** An exact answer that a few lines of code can work out. */
function exactAnswer(task: string): { right: string; guess: string } | null {
  const count = letters(task);
  if (count) return { right: String(count.v), guess: String(count.v + 1) };
  const date = dayOf(task);
  if (date) return { right: DAYS[date.v], guess: DAYS[(date.v + 2) % 7] };
  const sum = calc(task);
  return sum && { right: String(sum.v), guess: String(sum.v + 10) };
}

/** What each method makes of the task, and which one is enough. */
function solve(task: string): { best: Method; why: string } & Record<Method, Attempt> {
  const exact = exactAnswer(task);
  if (exact)
    return {
      best: 'code',
      why: 'There is one exact answer and a fixed way to get it. Code is always right here, and it is free.',
      code: { text: exact.right, isGood: true },
      model: { text: `${exact.guess}, I think.`, isGood: false },
      agent: { text: exact.right, isGood: true },
    };
  const noRule = { text: 'Error: no rule for this', isGood: false };
  if (/\b(find|book|compare|organi[sz]e|research|investigate|arrange)\b/i.test(task))
    return {
      best: 'agent',
      why: 'Nobody knows the steps in advance, and it needs tools. This is what agents are for.',
      code: noRule,
      model: { text: 'I can give tips, but I cannot search or book.', isGood: false },
      agent: { text: 'Done. I compared three and took the best one.', isGood: true },
    };
  const name = task.match(/\bfor ([a-z]+)/i)?.[1];
  const text = /birthday/i.test(task)
    ? `Happy birthday${name ? `, ${cap(name)}` : ''}! Have a wonderful day.`
    : 'Here is a first draft.';
  return {
    best: 'model',
    why: 'It is one step of language work. The agent ends up with the same text, only later and for more money.',
    code: noRule,
    model: { text, isGood: true },
    agent: { text, isGood: true },
  };
}

export default defineLesson<Method>({
  id: 'no-agent',
  group: 'Single agent basics',
  title: 'When not to use an agent',
  what: 'Agents are slower, cost more and are harder to predict. Start with the simplest thing that works: plain code, then a single model call, and an agent only when the steps are not known in advance.',
  realLife: 'You do not hire a travel agent to cross the street.',
  experiment: 'Run all three examples. Each one has a different winner.',
  placeholder: 'Give all three the same task',
  examples: [
    'What is 48 * 17 + 9?',
    'Write a birthday wish for Lina',
    'Find a hotel in Rome and book it',
  ],
  view: (memory) =>
    memory.length
      ? { heading: 'Comparison', items: memory.map((text) => ({ text, visible: true })) }
      : null,
  nodes: [
    tool(
      'code',
      'Plain code',
      'calc',
      ORANGE,
      -20,
      -5,
      'Follows fixed rules. Exact, instant and free.',
    ),
    {
      ...bot(
        'model',
        'One model call',
        PURPLE,
        'none',
        0,
        1,
        'Good with language. It has no tools and gets one try.',
        'Do the task in one reply.',
      ),
      about: 'Not an agent: it answers once and cannot act',
    },
    bot(
      'agent',
      'Agent',
      YELLOW,
      'antenna',
      20,
      1,
      'Can use tools and take many steps.',
      'Work step by step and use your tools until the task is done.',
    ),
  ],
  wires: ['in-code', 'in-model', 'in-agent', 'out-code', 'model-out', 'agent-out'],
  async run(input, _option, c) {
    const result = solve(input);
    c.memory.length = 0;
    c.refresh();
    const finish = async (method: Method, facts: string) => {
      const { text, isGood } = result[method];
      await c.send(method, 'you', text, isGood ? '' : 'bad');
      c.memory.push(`${c.name(method)}: ${isGood ? 'works' : 'fails'}, ${facts}`);
      c.refresh();
    };
    await Promise.all([
      (async () => {
        await c.send('you', 'code', input);
        await c.work('code', 'Checking the rules...', 0.6);
        await finish('code', '0.01 seconds, free');
      })(),
      (async () => {
        await c.send('you', 'model', input);
        await c.work('model', 'Thinking...', 3);
        await finish('model', '2 seconds, 0.1 cents');
      })(),
      (async () => {
        await c.send('you', 'agent', input);
        for (const step of ['Making a plan...', 'Using a tool...', 'Checking the result...'])
          await c.work('agent', step, 2.6);
        await finish('agent', '12 seconds, 2 cents');
      })(),
    ]);
    c.note(`Best choice: ${c.name(result.best).toLowerCase()}. ${result.why}`);
    c.note('Times, costs and the answers of the model and the agent are invented.');
  },
  code: `if a_fixed_rule_solves_it(task):
    return code(task)

if one_reply_is_enough(task):
    return llm(task)

return agent(task, tools)        # the last resort, not the first`,
  quiz: {
    question: 'A form must check if an email address contains an @. What do you use?',
    answers: ['One line of code', 'One model call', 'An agent with tools'],
    correct: 0,
    why: 'The rule is fixed and exact. A model would be slower, cost money and sometimes be wrong.',
  },
});
