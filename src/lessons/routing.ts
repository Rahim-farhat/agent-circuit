import { bot, defineLesson, BLUE, ORANGE, PURPLE, YELLOW } from './define';

type Desk = 'bill' | 'ship' | 'tech';

const TOPICS: Record<Desk, { words: RegExp; choice: string; answer: string }> = {
  bill: {
    words: /\b(money|refund|charged?|pay|paid|payment|bill|invoice|price|card|twice)\b/gi,
    choice: 'Payment',
    answer: 'I found your payment and sent it to be corrected.',
  },
  ship: {
    words: /\b(parcel|package|deliver\w*|arrived?|shipping|late|address|courier|lost)\b/gi,
    choice: 'Delivery',
    answer: 'I found your parcel. It arrives tomorrow.',
  },
  tech: {
    words:
      /\b(app|crash\w*|error|log ?in|password|bug|broken|slow|screen|work|working|website)\b/gi,
    choice: 'Technical',
    answer: 'Please update the app. That fixes this problem.',
  },
};
const DESKS = Object.keys(TOPICS) as Desk[];

export default defineLesson({
  id: 'routing',
  group: 'Multi-agent patterns',
  title: 'Routing',
  what: 'A router reads a message, picks the one specialist that fits and passes it on. Each specialist stays small and good at one thing.',
  realLife:
    'It is the reception of a hospital. They do not treat you, they send you to the right door.',
  experiment: 'Try the last example, which fits two desks. Compare "Ask me" with "Guess".',
  placeholder: 'Write to customer service',
  examples: [
    'My parcel has not arrived',
    'I was charged twice',
    'The app crashes when I log in',
    'It does not work, I want my money',
  ],
  option: { label: 'If unsure', values: ['Ask me', 'Guess'] },
  nodes: [
    bot(
      'router',
      'Router',
      YELLOW,
      'visor',
      -22,
      3,
      'Picks a desk. It never answers the question itself.',
      'Reply with one word: billing, delivery, technical or unsure.',
    ),
    bot(
      'bill',
      'Billing',
      PURPLE,
      'glasses',
      -7,
      5,
      'Only knows about payments.',
      'You handle payments and refunds.',
    ),
    bot(
      'ship',
      'Delivery',
      ORANGE,
      'helmet',
      8,
      -5,
      'Only knows about parcels.',
      'You handle parcels and delivery.',
    ),
    bot(
      'tech',
      'Technical',
      BLUE,
      'antenna',
      23,
      2,
      'Only knows about the app.',
      'You solve problems with the app.',
    ),
  ],
  wires: [
    'in-router',
    'router-bill',
    'router-ship',
    'router-tech',
    'router-out',
    'bill-out',
    'ship-out',
    'tech-out',
  ],
  async run(input, option, c) {
    const hits = (desk: Desk) => input.match(TOPICS[desk].words)?.length ?? 0;
    const ranked = [...DESKS].sort((a, b) => hits(b) - hits(a));
    const isUnsure = hits(ranked[0]) === hits(ranked[1]);
    let desk = ranked[0];
    await c.send('you', 'router', input);

    if (!isUnsure) {
      await c.ask('router', '', 1.4);
      await c.work('router', `This is for ${c.name(desk)}.`, 1.6);
    } else if (option === 'Ask me') {
      await c.work('router', 'This fits no single desk. I ask.', 2);
      c.asking = true;
      await c.send('router', 'you', 'What is it mainly about?');
      c.asking = false;
      const choice = await c.pick(DESKS.map((d) => TOPICS[d].choice));
      await c.send('you', 'router', choice);
      desk = DESKS.find((d) => TOPICS[d].choice === choice) ?? desk;
    } else await c.work('router', `Not sure. I just take ${c.name(desk)}.`, 2);

    await c.send('router', desk, input);
    const isGuess = isUnsure && option === 'Guess';
    const a = await c.ask(desk, TOPICS[desk].answer);
    await c.send(desk, 'you', a, isGuess ? 'bad' : '');
    c.note(
      isGuess
        ? 'It answered with full confidence, but the desk was a guess. One wrong turn at the start spoils everything after it.'
        : isUnsure
          ? 'One short question was cheaper than a wrong answer.'
          : 'Only one specialist woke up. The router was done after one step, unlike a supervisor, who waits for results and combines them.',
    );
  },
  code: `desk = router(message)     # a small, cheap model is enough

if desk == "unsure":
    desk = ask_user()

return specialists[desk](message)`,
  quiz: {
    question: 'What is the difference between a router and a supervisor?',
    answers: [
      'There is none',
      'A router hands over once, a supervisor stays in charge',
      'A router does all the work itself',
    ],
    correct: 1,
    why: 'The router picks a door and is done. The supervisor splits the work, waits and combines the results.',
  },
});
