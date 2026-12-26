import { bot, defineLesson, tool, BLUE, YELLOW } from './define';

export default defineLesson({
  id: 'short-term-memory',
  group: 'Knowledge',
  title: 'Short-term memory',
  what: 'An agent only sees a limited number of recent messages, called the context window. When it is full, the oldest ones fall out.',
  realLife: 'It is a small desk. To put down a new page, you have to push an old one off.',
  experiment: 'With 3 slots, ask for the name. Then switch to 6 slots and ask again.',
  placeholder: 'Tell it something or ask about it',
  examples: ['What is my name?', 'My city is Sousse', 'What is my cat called?'],
  option: { label: 'Window', values: ['3 messages', '6 messages'] },
  initialMemory: ['My name is Sami', 'My favourite colour is green', 'My cat is called Pixel'],
  view(memory, option) {
    const slots = parseInt(option);
    return {
      heading: 'What the agent can see',
      items: memory.map((text, i) => ({ text, visible: i >= memory.length - slots })),
    };
  },
  nodes: [
    bot(
      'agent',
      'Agent',
      BLUE,
      'none',
      -12,
      1,
      'Can only use what is in the window right now.',
      'Answer using ONLY the conversation below. If the answer is not in it, say you do not know. Never guess.',
    ),
    tool(
      'ctx',
      'Context window',
      'ctx',
      YELLOW,
      14,
      -2,
      'The messages the agent can still see. One block is one message.',
    ),
  ],
  wires: ['in-agent', 'agent-ctx', 'agent-out'],
  async run(input, option, c) {
    const n = parseInt(option);
    if (c.memory.length > 8) c.memory.shift();
    c.memory.push(input);
    const win = c.memory.slice(-n),
      lost = c.memory[c.memory.length - n - 1];
    await c.send('you', 'agent', input);
    await c.send('agent', 'ctx', 'Add this message');
    c.refresh();
    if (lost) c.note(`Fell out of the window: "${lost}"`);
    await c.work('ctx', `${win.length} of ${n} slots used`, 1.2);
    await c.send('ctx', 'agent', `The last ${win.length} messages`);
    const k = input.match(/what(?:'s| is)\s+my\s+(.+?)(?:\s+called)?\??$/i);
    let a = 'Noted.';
    if (k) {
      const f = win
        .map((m) => m.match(/^my\s+(.+?)\s+(?:is called|is|are)\s+(.+?)[.!]?$/i))
        .filter((m) => m !== null)
        .reverse()
        .find(
          (m) =>
            m[1].toLowerCase().includes(k[1].toLowerCase()) ||
            k[1].toLowerCase().includes(m[1].toLowerCase()),
        );
      a = f ? `Your ${f[1]}: ${f[2]}.` : 'I do not know. It is not in my window.';
    } else if (/\?$/.test(input)) a = 'I can only answer "What is my ...?".';
    a = await c.ask('agent', a);
    await c.send('agent', 'you', a);
  },
  code: `WINDOW = 3

messages.append(user_message)
visible = messages[-WINDOW:]     # the rest is invisible
answer = llm(visible)`,
  quiz: {
    question: 'The agent forgot your name. What is the likely reason?',
    answers: ['It is annoyed', 'The message is no longer in its window', 'Names are never stored'],
    correct: 1,
    why: 'Nothing was deleted on purpose. The message simply slid out of view.',
  },
});
