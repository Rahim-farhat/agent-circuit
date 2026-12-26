import { bot, defineLesson, tool, ORANGE, PURPLE, TEAL, YELLOW } from './define';
import { words } from './helpers';

/** Every topic has an old note and the one that replaced it. */
const TOPICS = [
  {
    match: /meeting|room/i,
    old: 'The team meeting is in room 4.',
    current: 'Update: the team meeting moved to room 9.',
    oldAnswer: 'It is in room 4.',
    answer: 'It is in room 9.',
  },
  {
    match: /report|due|deadline/i,
    old: 'The report is due on Friday.',
    current: 'Update: the report is due on Wednesday.',
    oldAnswer: 'It is due on Friday.',
    answer: 'It is due on Wednesday.',
  },
  {
    match: /lunch|order|pizza|food|eat/i,
    old: 'We order pizza for lunch.',
    current: 'Update: we order soup for lunch.',
    oldAnswer: 'We order pizza.',
    answer: 'We order soup.',
  },
];
const NOTES = [...TOPICS.map((t) => t.old), ...TOPICS.map((t) => t.current)];

/** A rough rule: 3 words are about 4 tokens. */
const tokens = (texts: string[]) => Math.round((words(texts.join(' ')).length * 4) / 3);

export default defineLesson({
  id: 'context-engineering',
  group: 'Knowledge',
  title: 'Context engineering',
  what: 'An agent only knows what is in its context when it answers. Context engineering means choosing what goes in: enough to answer well, and nothing that distracts.',
  realLife:
    'It is packing a bag for a trip. An empty bag is useless, and in a stuffed one you grab the wrong thing.',
  experiment:
    'Ask the same question with all three settings. More text does not always give a better answer.',
  placeholder: 'Ask about the meeting, the report or lunch',
  examples: [
    'Where is the team meeting?',
    'When is the report due?',
    'What do we order for lunch?',
  ],
  option: { label: 'Pack', values: ['Best note', 'All notes', 'No notes'] },
  view: (memory) =>
    memory.length
      ? {
          heading: 'What is in the context',
          items: memory.map((text) => ({ text, visible: true })),
        }
      : null,
  nodes: [
    bot(
      'packer',
      'Packer',
      YELLOW,
      'visor',
      -21,
      3,
      'Decides what the agent gets to read. In most apps this is normal code.',
    ),
    tool('notes', 'Notes', 'shelf', ORANGE, -6, -5, 'Six notes. Three of them are out of date.'),
    tool('ctx', 'Context', 'ctx', PURPLE, 9, -5, 'One block is one piece of text.'),
    bot(
      'agent',
      'Agent',
      TEAL,
      'antenna',
      23,
      2,
      'Answers from the context and nothing else.',
      'Answer the question in one sentence, using only the context.',
    ),
  ],
  wires: ['in-packer', 'packer-notes', 'packer-ctx', 'packer-agent', 'agent-out'],
  async run(input, option, c) {
    const topic = TOPICS.find((t) => t.match.test(input));
    c.quick = 1.2;
    c.memory.length = 0;
    c.refresh();
    await c.send('you', 'packer', input);

    let picked: string[] = [];
    if (option !== 'No notes') {
      const all = option === 'All notes';
      await c.send('packer', 'notes', all ? 'Give me all notes' : `newest("${input}")`);
      picked = all ? NOTES : topic ? [topic.current] : [];
      await c.send(
        'notes',
        'packer',
        all ? `${NOTES.length} notes, old and new` : (topic?.current ?? 'No note about this'),
      );
    }
    const context = [...picked, input];
    await c.send('packer', 'ctx', `Pack ${context.length}: notes and question`);
    c.memory.push(...context);
    c.refresh();
    const size = `About ${tokens(context)} tokens`;
    await c.work('ctx', size, 1.2);
    await c.send('ctx', 'packer', size);
    await c.send('packer', 'agent', `Context: ${size.toLowerCase()}`);

    if (!topic || !picked.length) {
      const a = await c.ask('agent', 'I do not know. My context does not say.');
      await c.send('agent', 'you', a, topic ? 'bad' : '');
      return c.note(
        topic
          ? 'The answer was in the notes, but nobody packed it.'
          : 'No note covers this. Saying so is the right answer.',
      );
    }
    const isWrong = option === 'All notes';
    const a = await c.ask('agent', isWrong ? topic.oldAnswer : topic.answer);
    await c.send('agent', 'you', a, isWrong ? 'bad' : '');
    c.note(
      isWrong
        ? 'Wrong: it used an old note. Real models often get this right, but every extra or conflicting text raises the risk, and you pay for all of it.'
        : `One fresh note was enough: ${tokens(context)} tokens instead of ${tokens([...NOTES, input])}.`,
    );
  },
  code: `notes = store.search(question)
notes = remove_outdated(notes)
notes = notes[:MAX_NOTES]        # best ones first

context = [rules, *notes, question]
answer = llm(context)`,
  quiz: {
    question: 'The agent has a huge context window. What should you put in it?',
    answers: ['Everything you have', 'Only what helps with this task', 'As little as possible'],
    correct: 1,
    why: 'Missing facts lead to "I do not know". Useless or old ones lead to wrong answers and higher costs.',
  },
});
