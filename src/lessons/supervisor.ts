import { bot, defineLesson, BLUE, ORANGE, PURPLE, TEAL } from './define';

const WORKERS = ['cook', 'time', 'acc'] as const;
type Worker = (typeof WORKERS)[number];

export default defineLesson({
  id: 'supervisor',
  group: 'Multi-agent patterns',
  title: 'Supervisor',
  what: 'One agent splits the goal, starts only the workers it needs and combines their results.',
  realLife: 'It is a head chef. They do not cook every dish, they decide who does.',
  experiment: 'Compare the three examples and watch who never starts.',
  placeholder: 'Give the team a goal',
  examples: [
    'Plan a birthday party for 10 people with $200',
    'Cook dinner for 4',
    'Picnic for 8 with $60',
  ],
  nodes: [
    bot(
      'sup',
      'Supervisor',
      PURPLE,
      'visor',
      -22,
      3,
      'Splits the goal and combines the answers. Does no work itself.',
      'You are a supervisor with three workers: Cook (food), Scheduler (timing), Accountant (money).',
    ),
    bot(
      'cook',
      'Cook',
      ORANGE,
      'chef',
      -7,
      5,
      'Food only.',
      'You are a cook. Suggest a simple menu with quantities.',
    ),
    bot(
      'time',
      'Scheduler',
      BLUE,
      'glasses',
      8,
      -5,
      'Timing only.',
      'You are a scheduler. Give a simple timeline.',
    ),
    bot(
      'acc',
      'Accountant',
      TEAL,
      'none',
      23,
      2,
      'Money only.',
      'You are an accountant. Work out the budget per person.',
    ),
  ],
  wires: ['in-sup', 'sup-cook', 'sup-time', 'sup-acc', 'sup-out'],
  waits: 'sup',
  async run(input, _option, c) {
    const n =
        +(input.match(/(\d+)\s*(?:people|friends|guests|kids|students)/i) ||
          input.match(/for\s+(\d+)/i) ||
          [])[1] || 4,
      m = input.match(/[$€]\s*(\d+)|(\d+)\s*(?:dollars|euros|dinars|dt)\b/i),
      $$ = m && +(m[1] || m[2]);
    await c.send('you', 'sup', input);
    let need: Worker[] = [
      /dinner|lunch|party|picnic|food|cook|meal|breakfast|birthday|bbq/i.test(input) &&
        ('cook' as const),
      /plan|trip|party|day\b|schedule|birthday|event|weekend/i.test(input) && ('time' as const),
      ($$ || /budget|cheap|cost|money/i.test(input)) && ('acc' as const),
    ].filter((w) => typeof w === 'string');
    if (!need.length) need = ['time'];
    const names = (w: Worker[]) => w.map((i) => c.name(i)).join(', ');
    await c.ask('sup', `I need: ${names(need)}`);
    const W: Record<Worker, [task: string, result: string]> = {
      cook: [
        `Menu for ${n} people`,
        `${Math.ceil(n * 1.5)} sandwiches, ${Math.ceil(n / 8)} ${n > 8 ? 'cakes' : 'cake'}, ${n * 2} drinks`,
      ],
      time: ['Make a timeline', '15:00 set up, 16:00 start, 18:00 clean up'],
      acc: [
        'Work out the budget',
        $$
          ? `$${$$} for ${n} is $${($$ / n).toFixed($$ % n ? 2 : 0)} per person`
          : 'I need an amount to work with',
      ],
    };
    const r = await Promise.all(
      need.map(async (i) => {
        await c.send('sup', i, W[i][0]);
        const a = await c.ask(i, W[i][1]);
        await c.send(i, 'sup', a);
        return a;
      }),
    );
    const a = await c.ask('sup', 'Plan ready. ' + r.join('. ') + '.');
    await c.send('sup', 'you', a);
    c.note(
      need.length < 3
        ? `${names(WORKERS.filter((i) => !need.includes(i)))} never started. Running only who you need saves time and money.`
        : 'This goal needed the whole team.',
    );
  },
  code: `tasks = supervisor.split(goal)
# [("cook", "Menu for 10"), ("accountant", "Budget")]

results = [workers[name](task) for name, task in tasks]
answer = supervisor.combine(results)`,
  quiz: {
    question: 'What does a supervisor do?',
    answers: ['Every task, but faster', 'Shares out the work and combines it', 'It only watches'],
    correct: 1,
    why: 'It decides who works on what. The specialists do the actual tasks.',
  },
});
