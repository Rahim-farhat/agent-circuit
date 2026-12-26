import { bot, defineLesson, tool, ORANGE, PURPLE, TEAL, YELLOW } from './define';
import { calc, letters, dayOf, DAYS } from './helpers';

export default defineLesson({
  id: 'tool-use',
  group: 'Single agent basics',
  title: 'Using tools',
  what: 'Language models are bad at exact work such as maths. So the agent picks a tool, sends it the right input and uses the result.',
  realLife: 'You know which app to open on your phone. You do not do long division in your head.',
  experiment:
    'Turn the tools off and ask the same question. The agent guesses, and sounds just as sure.',
  placeholder: 'Ask about maths, a date or letters',
  examples: ['What is 48 * 17 + 9?', 'What day is 14 July 2027?', 'How many r in strawberry?'],
  option: { label: 'Tools', values: ['On', 'Off'] },
  nodes: [
    bot(
      'agent',
      'Agent',
      ORANGE,
      'antenna',
      -21,
      3,
      'Reads the question and chooses one tool, or none.',
      'You are an agent. Answer the user using the tool result when one is given.',
    ),
    tool('calc', 'Calculator', 'calc', TEAL, -7, -6, 'Does exact maths.'),
    tool('cal', 'Calendar', 'calendar', YELLOW, 10, 6, 'Knows which day a date falls on.'),
    tool('abc', 'Letter counter', 'abc', PURPLE, 23, -6, 'Counts letters in a word.'),
  ],
  wires: ['in-agent', 'agent-calc', 'agent-cal', 'agent-abc', 'agent-out'],
  async run(input, option, c) {
    const L = letters(input),
      D = dayOf(input),
      M = !L && !D && calc(input);
    await c.send('you', 'agent', input);
    const t: {
      tool: 'abc' | 'cal' | 'calc';
      call: string;
      result: string;
      answer: string;
      guess: string;
    } | null = L
      ? {
          tool: 'abc',
          call: `count("${L.l}", "${L.w}")`,
          result: String(L.v),
          answer: `There ${L.v === 1 ? 'is' : 'are'} ${L.v} "${L.l}" in ${L.w}.`,
          guess: `I count ${Math.max(0, L.v - 1) || 2}.`,
        }
      : D
        ? {
            tool: 'cal',
            call: `weekday("${D.e}")`,
            result: DAYS[D.v],
            answer: `${D.e} is a ${DAYS[D.v]}.`,
            guess: `I think it is a ${DAYS[(D.v + 2) % 7]}.`,
          }
        : M
          ? {
              tool: 'calc',
              call: M.e,
              result: String(M.v),
              answer: `The answer is ${M.v}.`,
              guess: `It is ${Math.round(M.v / 10) * 10 + (M.v % 10 ? 0 : 3)}.`,
            }
          : null;
    if (!t) {
      const a = await c.ask('agent', 'No tool of mine fits that. I know maths, dates and letters.');
      await c.send('agent', 'you', a);
      return c.note('Choosing no tool is a choice too. None of the three was called.');
    }
    if (option === 'Off') {
      await c.work('agent', 'No tools... I will guess.', 2);
      await c.send('agent', 'you', t.guess, 'bad');
      return c.note(
        `Wrong. The correct result is ${t.result}. Nothing in the answer warned you that it was a guess.`,
      );
    }
    await c.work('agent', `This needs the ${c.name(t.tool).toLowerCase()}.`, 1.8);
    await c.send('agent', t.tool, t.call);
    await c.work(t.tool, 'Computing...', 1);
    await c.send(t.tool, 'agent', t.result);
    const a = await c.ask('agent', t.answer);
    await c.send('agent', 'you', a);
    c.note('The tool result is computed for real in this page. The other tools were never called.');
  },
  code: `tools = [calculator, calendar, letter_counter]

call = llm(question, tools=tools)
# call = {"tool": "calculator", "input": "48 * 17 + 9"}

result = run_tool(call)
answer = llm(question, tool_result=result)`,
  quiz: {
    question: 'Who does the maths when an agent uses a calculator?',
    answers: ['The calculator', 'The language model', 'Both, then they vote'],
    correct: 0,
    why: 'The model only chooses the tool and writes its input. Normal code does the exact work.',
  },
});
