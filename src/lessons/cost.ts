import { bot, defineLesson, tool, PURPLE, YELLOW } from './define';
import { cap, hash } from './helpers';

const SHOPS = 6;
const BUDGET = 3;
/** Each step sends the whole conversation again, so each step is bigger than the last. */
const stepTokens = (step: number) => 300 + step * 300;
/** An invented price: 1 cent for 1,000 tokens. */
const cents = (tokens: number) => tokens / 1000;
const SECONDS_PER_STEP = 2;

/** Invented prices. The second shop is good, and the last one is sometimes better. */
function shopPrices(product: string): number[] {
  const seed = hash(product.toLowerCase());
  const base = 20 + (seed % 40);
  return [6, 0, 4, 5, 3, seed % 3 ? 2 : -2].map((extra) => base + extra);
}

export default defineLesson({
  id: 'cost',
  group: 'In production',
  title: 'Cost, speed and stopping',
  what: 'Every step of an agent costs money and time, and later steps cost more because the whole conversation is sent again. So decide in advance when the agent has to stop.',
  realLife:
    'You compare a few shops before you buy a kettle. You do not visit every shop in the country to save one euro.',
  experiment:
    'Run the same product with all three stop rules. Compare the price, cents and seconds.',
  placeholder: 'Name something to buy',
  examples: ['Kettle', 'Backpack', 'Desk lamp'],
  option: { label: 'Stop at', values: ['Good enough', '3 cents', 'All shops'] },
  view: (memory) =>
    memory.length
      ? { heading: 'The bill', items: memory.map((text) => ({ text, visible: true })) }
      : null,
  nodes: [
    bot(
      'agent',
      'Agent',
      YELLOW,
      'visor',
      -12,
      1,
      'Looks for a low price, one shop per step.',
      'Find the lowest price. Check one shop at a time.',
    ),
    tool('shops', 'Shops', 'shelf', PURPLE, 14, -1, 'Six shops with invented prices.'),
  ],
  wires: ['in-agent', 'agent-shops', 'agent-out'],
  async run(input, option, c) {
    const product = cap(input.trim());
    const prices = shopPrices(input.trim());
    let best = Infinity;
    let bestShop = 0;
    let withoutBetter = 0;
    let used = 0;
    let step = 0;
    let reason = 'All shops checked.';
    c.quick = 1.7;
    c.memory.length = 0;
    c.refresh();
    await c.send('you', 'agent', `Find the best price: ${input.trim()}`);

    while (step < SHOPS) {
      if (option === '3 cents' && cents(used + stepTokens(step + 1)) > BUDGET) {
        reason = 'The next step would go over the budget.';
        break;
      }
      if (option === 'Good enough' && withoutBetter === 2) {
        reason = 'Two shops in a row were not cheaper.';
        break;
      }
      step++;
      const price = prices[step - 1];
      await c.send('agent', 'shops', `price("${product}", shop ${step})`);
      await c.send('shops', 'agent', `${price} euros`);
      used += stepTokens(step);
      c.memory.push(
        `Step ${step}: ${stepTokens(step)} tokens, ${cents(stepTokens(step)).toFixed(1)} cents`,
      );
      c.refresh();
      withoutBetter = price < best ? 0 : withoutBetter + 1;
      if (price < best) [best, bestShop] = [price, step];
      await c.work('agent', `Best: ${best} euros. Spent: ${cents(used).toFixed(1)} cents.`, 1.8);
    }
    if (step < SHOPS) await c.work('agent', `Stop. ${reason}`, 2.6);
    await c.send(
      'agent',
      'you',
      `${product}: ${best} euros in shop ${bestShop}. Cost: ${step} steps, ${cents(used).toFixed(1)} cents, ${step * SECONDS_PER_STEP} seconds.`,
    );
    const missed = best - Math.min(...prices);
    c.note(
      step === SHOPS
        ? bestShop === SHOPS
          ? 'The last shop was the cheapest. Checking everything finds the best price, but always at the highest cost.'
          : `The best price was found in step ${bestShop}. Everything after that cost money and changed nothing.`
        : missed
          ? `A later shop was ${missed} euros cheaper. Stopping early saves money and time, but it can miss something. Choose the rule that fits the task.`
          : `No later shop was cheaper, so the ${SHOPS - step} skipped steps were pure savings.`,
    );
    c.note('Prices, cents and seconds are invented. That later steps cost more is real.');
  },
  code: `while not done:
    if steps >= MAX_STEPS: break
    if cost + next_step_cost > BUDGET: break
    if no_progress_for >= 2: break

    result = agent.step(history)   # all of it is sent again
    history.append(result)`,
  quiz: {
    question: 'Why does step 10 usually cost more than step 1?',
    answers: [
      'The model gets tired',
      'Prices rise during the day',
      'The whole conversation so far is sent again',
    ],
    correct: 2,
    why: 'Shorter histories, fewer steps and a smaller model for easy work all lower the bill.',
  },
});
