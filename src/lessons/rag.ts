import { bot, defineLesson, tool, ORANGE, TEAL, YELLOW } from './define';
import { search } from './helpers';

export default defineLesson({
  id: 'rag',
  group: 'Knowledge',
  title: 'RAG: look it up first',
  what: 'RAG means retrieval-augmented generation. One step finds the right pages, the next writes an answer from those pages only.',
  realLife: 'It is an open-book exam. You find the page first, then you answer.',
  experiment:
    'Turn the library off and ask about the dog. Then ask something the handbook does not cover.',
  placeholder: 'Ask about the cafe',
  examples: [
    'Can I bring my dog?',
    'Is the lemon cake safe with a nut allergy?',
    'When do you open on Sunday?',
    'Do you sell T-shirts?',
  ],
  option: { label: 'Library', values: ['On', 'Off'] },
  nodes: [
    bot(
      'ret',
      'Retriever',
      YELLOW,
      'antenna',
      -20,
      1,
      'Finds pages. It never answers.',
      'You search documents.',
    ),
    tool('lib', 'Cafe handbook', 'shelf', ORANGE, 0, -5, '7 pages about an invented cafe.'),
    bot(
      'ans',
      'Answerer',
      TEAL,
      'none',
      20,
      2,
      'Writes the answer from the pages it receives.',
      'Answer using ONLY the pages given. If they do not contain the answer, say the handbook does not say. If there are no pages, you may guess but say so.',
    ),
  ],
  wires: ['in-ret', 'in-ans', 'ret-lib', 'ret-ans', 'ans-out'],
  async run(input, option, c) {
    if (option === 'Off') {
      await c.send('you', 'ans', input);
      const a = await c.ask('ans', 'Yes, I think so. Most cafes are like that.');
      await c.send('ans', 'you', a, 'bad');
      return c.note(
        'No page was read, so this is a guess about cafes in general, not about this one.',
      );
    }
    await c.send('you', 'ret', input);
    await c.send('ret', 'lib', `search("${input}")`);
    const r = search(input);
    await c.work('lib', `${r.length} of 7 pages match`, 1.6);
    await c.send('lib', 'ret', r.length ? r.map((d) => d.t).join(', ') : 'Nothing found');
    await c.send(
      'ret',
      'ans',
      r.length ? r.map((d) => d.x).join(' ') : 'No pages for this question',
    );
    const a = await c.ask('ans', r.length ? r[0].x : 'The handbook does not say.');
    await c.send('ans', 'you', a);
    c.note(
      r.length
        ? `Source: page "${r[0].t}". You can check it.`
        : 'Saying "I do not know" is better than inventing an answer.',
    );
  },
  code: `pages = library.search(question, top_k=2)

answer = llm(f"""
Use only these pages: {pages}
Question: {question}
""")`,
  quiz: {
    question: 'What does RAG add to a model?',
    answers: ['More training', 'A faster chip', 'The right documents at the right moment'],
    correct: 2,
    why: 'The model stays the same. It just receives useful pages before it answers.',
  },
});
