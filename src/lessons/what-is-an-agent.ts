import { bot, defineLesson, tool, ORANGE, PURPLE, YELLOW } from './define';

export default defineLesson({
  id: 'what-is-an-agent',
  group: 'Single agent basics',
  title: 'Chatbot or agent?',
  what: 'A chatbot answers with words. An agent can also act: it has a goal, tools, and permission to use them. Neither one runs between messages.',
  realLife:
    'A chatbot is a friend who tells you how to book a taxi. An agent is a friend who books it.',
  experiment:
    'Send a reminder without a time. The agent notices something is missing and asks you.',
  placeholder: 'Ask for a reminder',
  examples: [
    'Remind me to call mum at 6pm',
    'Remind me to submit my homework at 21:30',
    'Remind me to water the plants',
  ],
  nodes: [
    bot(
      'chat',
      'Chatbot',
      PURPLE,
      'none',
      -19,
      0,
      'Can only write text back.',
      'You are a chatbot with no tools. You cannot set reminders. Tell the user how they could do it themselves.',
    ),
    bot(
      'agent',
      'Agent',
      YELLOW,
      'antenna',
      2,
      1,
      'Has a goal and a calendar it may use.',
      'You are an agent with a calendar tool. Do the task, then confirm it.',
    ),
    tool('cal', 'Calendar', 'calendar', ORANGE, 21, -3, 'A tool. It only does what it is told.'),
  ],
  wires: ['in-chat', 'in-agent', 'agent-cal', 'chat-out', 'agent-out'],
  async run(input, _option, c) {
    const m = input.match(/\bat\s+(\d{1,2}(?::\d\d)?\s*(?:am|pm)?)/i),
      task = input
        .replace(/^.*?remind me (?:to )?/i, '')
        .replace(/\s*\bat\s+\d.*$/i, '')
        .replace(/[.?!]$/, '');
    await Promise.all([c.send('you', 'chat', input), c.send('you', 'agent', input)]);
    await Promise.all([
      (async () => {
        const a = await c.ask('chat', 'You could open your phone and set a reminder there.');
        await c.send('chat', 'you', a);
      })(),
      (async () => {
        if (!m) {
          await c.work('agent', 'No time given. I should ask.', 2);
          return c.send('agent', 'you', 'At what time?');
        }
        await c.work('agent', 'I need the calendar for this.', 2);
        await c.send('agent', 'cal', `add("${task}", "${m[1].trim()}")`);
        await c.work('cal', 'Saving...', 1);
        await c.send('cal', 'agent', 'Saved');
        const a = await c.ask('agent', `Done. I will remind you to ${task} at ${m[1].trim()}.`);
        await c.send('agent', 'you', a);
      })(),
    ]);
    c.note(
      m
        ? 'Same message, two results. The chatbot gave advice. The agent changed something in the calendar.'
        : 'Asking for a missing detail is also a good decision for an agent.',
    );
  },
  code: `def chatbot(message):
    return llm(message)          # words only

def agent(message):
    plan = llm(message, tools=[calendar])
    result = calendar.add(plan.task, plan.time)
    return llm(f"Tool said: {result}")`,
  quiz: {
    question: 'What makes something an agent?',
    answers: [
      'It writes longer answers',
      'It can take actions to reach a goal',
      'It has a friendly name',
    ],
    correct: 1,
    why: 'Longer or friendlier text is still only text. Acting toward a goal is the difference.',
  },
});
