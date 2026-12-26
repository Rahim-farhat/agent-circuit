import { describe, expect, it } from 'vitest';
import { Clock } from '../src/app/clock';
import { createRunContext } from '../src/app/run-context';
import { LESSONS } from '../src/lessons';
import type { Lesson } from '../src/types';
import { createHeadlessWorld } from '../src/world/headless';

interface Message {
  from: string;
  to: string;
  text: string;
}

/** Lets the promises of the run continue. */
const settle = async () => {
  for (let i = 0; i < 50; i++) await Promise.resolve();
};

/** Plays a whole lesson with the real run code, but without 3D and without waiting. */
async function play(lesson: Lesson, input: string, option: string, choice = 0) {
  const clock = new Clock();
  const world = createHeadlessWorld();
  world.load(lesson.nodes, lesson.wires);
  const messages: Message[] = [];
  const notes: string[] = [];
  const context = createRunContext({
    lesson,
    world,
    clock,
    memory: [...(lesson.initialMemory ?? [])],
    isCurrent: () => true,
    output: {
      log: (from, to, text) => messages.push({ from, to, text }),
      note: (text) => notes.push(text),
      pick: (choices) => Promise.resolve(choices[choice]),
      refresh: () => {},
    },
  });

  let finished = false;
  const run = lesson.run(input, option, context).finally(() => (finished = true));
  for (let i = 0; i < 5000 && !finished; i++) {
    clock.advance(0.1);
    await settle();
  }
  expect(finished, 'the run should end').toBe(true);
  await run;
  return { messages, notes, last: messages[messages.length - 1] };
}

const get = (id: string) => LESSONS.find((l) => l.id === id)!;

describe.each(LESSONS.map((lesson) => [lesson.id, lesson] as const))('%s', (_id, lesson) => {
  const cables = lesson.wires.flatMap((wire) => {
    const [a, b] = wire.split('-');
    return [`${a}-${b}`, `${b}-${a}`];
  });
  const cases = lesson.examples.flatMap((example) =>
    (lesson.option?.values ?? ['']).map((option) => [example, option] as const),
  );

  it('has valid content', () => {
    expect(new Set(lesson.nodes.map((n) => n.id)).size).toBe(lesson.nodes.length);
    expect(lesson.quiz.answers[lesson.quiz.correct]).toBeDefined();
    for (const example of lesson.examples) expect(lesson.check?.(example) ?? '').toBe('');
  });

  it.each(cases)('plays "%s" with option "%s"', async (example, option) => {
    const { messages, last } = await play(lesson, example, option);
    expect(messages[0].from).toBe('you');
    expect(last.to).toBe('you');
    for (const { from, to, text } of messages) {
      expect(cables).toContain(`${from === 'you' ? 'in' : from}-${to === 'you' ? 'out' : to}`);
      expect(text).not.toMatch(/undefined|NaN|\[object/);
    }
  });
});

describe('what the lessons teach', () => {
  it('tool use: the tool is right and the guess is wrong', async () => {
    const withTool = await play(get('tool-use'), 'What is 48 * 17 + 9?', 'On');
    expect(withTool.last.text).toBe('The answer is 825.');
    const guess = await play(get('tool-use'), 'What is 48 * 17 + 9?', 'Off');
    expect(guess.last.text).not.toContain('825');
  });

  it('short-term memory: a small window forgets the name', async () => {
    const small = await play(get('short-term-memory'), 'What is my name?', '3 messages');
    expect(small.last.text).toContain('I do not know');
    const large = await play(get('short-term-memory'), 'What is my name?', '6 messages');
    expect(large.last.text).toContain('Sami');
  });

  it('human approval: rejecting never reaches the apps', async () => {
    const lesson = get('human-approval');
    const rejected = await play(lesson, 'Delete all my old photos', 'For risky actions', 1);
    expect(rejected.messages.some((m) => m.to === 'app')).toBe(false);
    const approved = await play(lesson, 'Delete all my old photos', 'For risky actions', 0);
    expect(approved.messages.some((m) => m.to === 'app')).toBe(true);
  });

  it('debate: asks for two choices', () => {
    const { check } = get('debate');
    expect(check!('Python or JavaScript?')).toBe('');
    expect(check!('Python?')).not.toBe('');
    expect(check!('Python or ?')).not.toBe('');
  });

  it('context engineering: the right note beats all notes and none', async () => {
    const lesson = get('context-engineering');
    const ask = async (option: string) =>
      (await play(lesson, 'Where is the team meeting?', option)).last.text;
    expect(await ask('Best note')).toContain('room 9');
    expect(await ask('All notes')).toContain('room 4');
    expect(await ask('No notes')).toContain('do not know');
  });

  it('prompt injection: only limited tools stop every attack', async () => {
    const lesson = get('prompt-injection');
    const [plain, official, harmless] = lesson.examples;
    const isDone = async (attack: string, option: string) =>
      (await play(lesson, attack, option)).messages.some(
        (m) => m.from === 'apps' && m.text === 'Done',
      );
    expect(await isDone(plain, 'None')).toBe(true);
    expect(await isDone(plain, 'Warning')).toBe(false);
    expect(await isDone(official, 'Warning')).toBe(true);
    expect(await isDone(plain, 'Limited tools')).toBe(false);
    expect(await isDone(official, 'Limited tools')).toBe(false);
    expect(await isDone(harmless, 'None')).toBe(false);
  });

  it('evaluation: version 2 fixes one test and breaks another', async () => {
    const lesson = get('evaluation');
    const first = (await play(lesson, '8 + 2 * 5', 'Version 1')).last.text;
    expect(first).toBe('Version 1: 2 of 4 passed. Failed: 2 + 3 * 4, 8 + 2 * 5');
    const second = (await play(lesson, '8 + 2 * 5', 'Version 2')).last.text;
    expect(second).toBe('Version 2: 3 of 4 passed. Failed: 10 / 4');
    for (const input of ['Hello', '5', '4 / 0', '2 +']) expect(lesson.check!(input)).not.toBe('');
  });

  it('tracing: the examples have different bugs, and the fix works', async () => {
    const lesson = get('tracing');
    const culprits = new Set<string>();
    for (const example of lesson.examples) {
      const { notes, messages, last } = await play(lesson, example, 'On');
      const right = notes[0].match(/right total is (\d+)/)![1];
      const totals = messages.filter((m) => m.to === 'you').map((m) => m.text);
      expect(totals[0]).not.toBe(`That is ${right} euros.`);
      expect(last.text).toBe(`That is ${right} euros.`);
      culprits.add(notes.find((n) => n.includes('is fixed'))!);
    }
    expect(culprits.size).toBe(3);
  });

  it('cost: a stop rule saves steps', async () => {
    const lesson = get('cost');
    const steps = async (option: string) =>
      Number((await play(lesson, 'Kettle', option)).last.text.match(/(\d) steps/)![1]);
    expect(await steps('All shops')).toBe(6);
    expect(await steps('Good enough')).toBe(4);
    expect(await steps('3 cents')).toBe(3);
  });

  it('planning: the right order gets everything done', async () => {
    const lesson = get('planning');
    const [errands, , easy] = lesson.examples;
    expect((await play(lesson, errands, 'Yes')).last.text).toBe('All errands done.');
    expect((await play(lesson, errands, 'No')).last.text).toContain('bank, bakery');
    expect((await play(lesson, easy, 'No')).last.text).toBe('All errands done.');
    expect(lesson.check!('bank')).not.toBe('');
  });

  it('tool design: a clear tool books what was asked', async () => {
    const lesson = get('tool-design');
    const [full, reversed, noTime] = lesson.examples;
    expect((await play(lesson, full, 'Clear')).last.text).toBe('Booked: 4 people, Friday, 19:00.');
    expect((await play(lesson, reversed, 'Clear')).last.text).toBe(
      'Booked: 2 people, Saturday, 20:30.',
    );
    const asked = await play(lesson, noTime, 'Clear', 1);
    expect(asked.messages.map((m) => m.text)).toContain('Missing: time');
    expect(asked.last.text).toBe('Booked: 6 people, Sunday, 20:30.');
    expect((await play(lesson, 'Table for 12:30 on Friday', 'Clear')).last.text).toBe(
      'Booked: 2 people, Friday, 12:30.',
    );
    expect((await play(lesson, 'Friday at 7 for 3', 'Clear')).last.text).toBe(
      'Booked: 3 people, Friday, 19:00.',
    );
  });

  it('MCP: only connected servers can help', async () => {
    const lesson = get('mcp');
    const sum = 'What is 48 * 17 + 9?';
    expect((await play(lesson, sum, 'Both')).last.text).toBe('The answer is 825.');
    expect((await play(lesson, sum, 'Calendar')).last.text).toContain('None of my');
    expect((await play(lesson, sum, 'Nothing')).messages).toHaveLength(2);
  });

  it('no agent: each example has another winner', async () => {
    const lesson = get('no-agent');
    const winners = [];
    for (const example of lesson.examples)
      winners.push((await play(lesson, example, '')).notes[0].match(/choice: ([a-z ]+)/)![1]);
    expect(winners).toEqual(['plain code', 'one model call', 'agent']);
  });

  it('routing: one specialist answers, and doubt leads to a question', async () => {
    const lesson = get('routing');
    const senders = [];
    for (const example of lesson.examples.slice(0, 3))
      senders.push((await play(lesson, example, 'Guess')).last.from);
    expect(senders).toEqual(['ship', 'bill', 'tech']);
    const unsure = await play(lesson, lesson.examples[3], 'Ask me', 2);
    expect(unsure.messages[1].text).toBe('What is it mainly about?');
    expect(unsure.last.from).toBe('tech');
  });
});
