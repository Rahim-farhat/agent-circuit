import type { RunContext } from '../types';
import { bot, defineLesson, ORANGE, PINK, TEAL } from './define';
import { hash } from './helpers';

const MENU: Record<string, number> = { coffee: 3, tea: 2, cake: 4, juice: 5 };
const STEPS = ['Reader', 'Pricer', 'Cashier'];
type StepId = 'reader' | 'pricer' | 'cashier';

const readOrder = (text: string) =>
  [...text.matchAll(/\b([1-9]\d?)\s*(coffee|tea|cake|juice)s?\b/gi)].map((m) => ({
    count: Number(m[1]),
    item: m[2].toLowerCase(),
  }));

/** Plays the three steps. `broken` is the index of the step that makes a mistake, or -1. */
async function takeOrder(input: string, broken: number, hasTrace: boolean, c: RunContext<StepId>) {
  const record = (step: string, received: string, sent: string) => {
    if (!hasTrace) return;
    c.memory.push(`${step}. In: ${received}. Out: ${sent}`);
    c.refresh();
  };
  const shown = (text: string) => (hasTrace ? text : '(not recorded)');

  await c.send('you', 'reader', input);
  const order = readOrder(input);
  if (broken === 0) order[0].count++;
  const items = order.map(({ count, item }) => `${count} x ${item}`).join(', ');
  await c.work('reader', 'Reading the order...', 1.4);
  record('Reader', input, items);
  await c.send('reader', 'pricer', shown(items));

  const lines = order.map(({ count, item }) => ({ count, price: MENU[item] }));
  if (broken === 1) lines[0].price += 2;
  const sum = lines.map(({ count, price }) => `${count} x ${price}`).join(' + ');
  await c.work('pricer', 'Looking up prices...', 1.4);
  record('Pricer', items, sum);
  await c.send('pricer', 'cashier', shown(sum));

  let total = lines.reduce((all, { count, price }) => all + count * price, 0);
  if (broken === 2) total += 10;
  await c.work('cashier', 'Adding it up...', 1.4);
  record('Cashier', sum, `${total} euros`);
  await c.send('cashier', 'you', `That is ${total} euros.`, broken < 0 ? '' : 'bad');
}

export default defineLesson({
  id: 'tracing',
  group: 'In production',
  title: 'Tracing and debugging',
  what: 'A trace records what went into every step and what came out. When the final answer is wrong, it shows you which step went wrong first.',
  realLife: 'It is parcel tracking. You see at which stop the parcel got lost.',
  experiment:
    'One agent has a bug. Find it with the trace, then switch the trace off and try another order.',
  placeholder: 'Order coffee, tea, cake or juice',
  examples: ['2 coffees and 1 cake', '3 teas and 2 juices', '1 juice and 4 cakes'],
  option: { label: 'Trace', values: ['On', 'Off'] },
  check: (input) =>
    readOrder(input).length ? '' : 'Order coffee, tea, cake or juice, for example "2 coffees".',
  view: (memory) =>
    memory.length
      ? { heading: 'Trace', items: memory.map((text) => ({ text, visible: true })) }
      : null,
  nodes: [
    bot(
      'reader',
      'Reader',
      TEAL,
      'glasses',
      -20,
      2,
      'Turns the order into a list.',
      'List every item with its number.',
    ),
    bot(
      'pricer',
      'Pricer',
      ORANGE,
      'visor',
      0,
      -1,
      'Knows the menu: coffee 3, tea 2, cake 4, juice 5 euros.',
      'Replace every item by its price from the menu.',
    ),
    bot(
      'cashier',
      'Cashier',
      PINK,
      'beret',
      20,
      2,
      'Adds everything up.',
      'Work out the total. Reply with the amount.',
    ),
  ],
  wires: ['in-reader', 'reader-pricer', 'pricer-cashier', 'cashier-out'],
  async run(input, option, c) {
    const hasTrace = option === 'On';
    const broken = hash(input) % STEPS.length;
    const total = readOrder(input).reduce((all, o) => all + o.count * MENU[o.item], 0);
    c.quick = 1.2;
    c.memory.length = 0;
    c.refresh();
    await takeOrder(input, broken, hasTrace, c);

    c.note(
      `The right total is ${total} euros. The menu: coffee 3, tea 2, cake 4, juice 5. ${
        hasTrace
          ? 'Compare "In" and "Out" of each step in the trace. Who made the mistake?'
          : 'Nothing was recorded. Who made the mistake?'
      }`,
    );
    const guess = await c.pick(STEPS);
    const culprit = STEPS[broken];
    c.note(
      guess === culprit
        ? `Yes, it was the ${culprit}. ${hasTrace ? 'The trace proves it.' : 'But that was luck: you had no evidence.'}`
        : `No, it was the ${culprit}. The ${guess} did its own job correctly${hasTrace ? '. Its "Out" fits its "In".' : ', but you could not see that.'}`,
    );
    c.note(`The ${culprit} is fixed. Same order again.`);
    c.memory.length = 0;
    c.refresh();
    await takeOrder(input, -1, hasTrace, c);
    c.note('Running the same input again is how you check a fix.');
  },
  code: `with trace.span("reader") as span:
    span.input = order
    items = reader(order)
    span.output = items

# later: open the trace and find the first
# step whose output does not fit its input`,
  quiz: {
    question: 'The last agent gives a wrong answer. Where is the bug?',
    answers: [
      'Always in the last agent',
      'In the first step where the output does not fit the input',
      'In the user',
    ],
    correct: 1,
    why: 'A mistake travels down the line. The last agent may have done its job perfectly with wrong data.',
  },
});
