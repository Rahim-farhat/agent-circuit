import { bot, defineLesson, tool, PINK, TEAL } from './define';

export default defineLesson({
  id: 'long-term-memory',
  group: 'Knowledge',
  title: 'Long-term memory',
  what: 'A new chat starts empty. To remember across chats, the agent writes facts in a store and looks them up later.',
  realLife: 'It is a diary. You may forget last month, but you can open the page.',
  experiment: 'Turn the notebook off. In the second chat you are a stranger again.',
  placeholder: 'Tell it a fact about you',
  examples: ['My exam is on Monday', 'I am allergic to peanuts', 'My team is called Blue Foxes'],
  option: { label: 'Notebook', values: ['On', 'Off'] },
  nodes: [
    bot(
      'agent',
      'Agent',
      PINK,
      'beret',
      -12,
      1,
      'Forgets everything between chats, unless it writes it down.',
      'You are a friendly agent with a notebook that lasts between chats.',
    ),
    tool(
      'note',
      'Notebook',
      'book',
      TEAL,
      14,
      -1,
      'Long-term memory. It keeps facts when the chat ends.',
    ),
  ],
  wires: ['in-agent', 'agent-note', 'agent-out'],
  async run(input, option, c) {
    const on = option === 'On';
    c.note('First chat');
    await c.send('you', 'agent', input);
    if (on) {
      await c.work('agent', 'Worth remembering.', 1.6);
      await c.send('agent', 'note', `save("${input}")`);
    }
    await c.send('agent', 'you', 'Got it!');
    c.note('Second chat, the next day. The conversation is empty.');
    await c.wait(1.5);
    await c.send('you', 'agent', 'What did I tell you last time?');
    if (on) {
      await c.work('agent', 'Let me check my notebook.', 1.6);
      await c.send('agent', 'note', 'search("about this user")');
      await c.work('note', '1 fact found', 1);
      await c.send('note', 'agent', input);
    }
    const a = await c.ask(
      'agent',
      on ? `You told me: "${input}".` : 'I think this is our first chat.',
    );
    await c.send('agent', 'you', a, on ? '' : 'bad');
  },
  code: `# chat 1
store.save(user_id, fact)

# chat 2, a new empty conversation
facts = store.search(user_id, question)
answer = llm(question, facts)`,
  quiz: {
    question: 'Where does long-term memory live?',
    answers: ['Outside the model, in a store', "Inside the model's brain", 'In the chat window'],
    correct: 0,
    why: 'The model does not change when you talk to it. The facts sit in a database and are read back in.',
  },
});
