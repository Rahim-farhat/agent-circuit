import { YOU } from '../lessons/define';
import type { Lesson, MessageKind, RunContext, Status, World } from '../types';
import { STALE, type Clock } from './clock';

/** The parts of the page a run writes to. */
export interface RunOutput {
  log(from: string, to: string, text: string, kind: MessageKind): void;
  note(text: string): void;
  /** Shows the choices as buttons and resolves with the one clicked. */
  pick(choices: string[]): Promise<string>;
  refresh(): void;
}

interface RunSetup {
  lesson: Lesson;
  world: World;
  clock: Clock;
  memory: string[];
  output: RunOutput;
  /** False as soon as this run was stopped or replaced. */
  isCurrent(): boolean;
}

export type TypingContext = RunContext & {
  /** Types text into the user's screen. */
  typeIn(text: string, seconds: number): Promise<void>;
};

export const findNode = (lesson: Lesson, id: string) => {
  const node = id === YOU.id ? YOU : lesson.nodes.find((n) => n.id === id);
  if (!node) throw new Error(`Lesson "${lesson.id}" has no node "${id}"`);
  return node;
};

/** Builds the object that a lesson's run() uses to play its flow on the stage. */
export function createRunContext(setup: RunSetup): TypingContext {
  const { lesson, world, clock, memory, output, isCurrent } = setup;
  let begun = false;

  const assertCurrent = () => {
    if (!isCurrent()) throw STALE;
  };
  const wait = async (seconds: number) => {
    await clock.wait(seconds);
    assertCurrent();
  };
  const setState = (id: string, status: Status, say = '', to?: string) => {
    if (world.state[id]) world.state[id] = { status, say, to };
  };
  const isBot = (id: string) => findNode(lesson, id).kind === 'bot';

  /** After sending, agents that expect a reply pause. Everyone else stops running. */
  const settleSender = (from: string, to: string) => {
    const expectsReply = to === YOU.id ? c.asking : !isBot(to) || lesson.waits === from;
    setState(from, isBot(from) && expectsReply ? 'wait' : 'off');
  };

  const c: TypingContext = {
    quick: 1,
    asking: false,
    memory,
    name: (id) => findNode(lesson, id).name,
    refresh: output.refresh,
    wait: (seconds) => wait(seconds / c.quick),

    async typeIn(text, seconds) {
      const start = clock.now;
      while (clock.now - start < seconds) {
        world.type(text, (clock.now - start) / seconds);
        await wait(0.03);
      }
      world.type(text, 1);
    },

    async send(from, to, text, kind = '') {
      assertCurrent();
      if (from !== YOU.id) begun = true;
      // The first message was already typed before the run started.
      else if (begun) await c.typeIn(text, 1.6);

      setState(from, 'on', '', to);
      const link = world.link(from, to, text, kind);
      link.startedAt = clock.now;
      link.duration = 1.9 / c.quick;
      output.log(from, to, text, kind);
      await wait(link.duration);
      link.done = true;

      if (world.state[from]?.to === to) settleSender(from, to);
      if (to === YOU.id) {
        const sender = findNode(lesson, from);
        world.receive(sender.name, sender.color, text, kind === 'bad');
      } else setState(to, 'on', '', from);
      await wait(0.45 / c.quick);
    },

    async work(id, text, seconds = 1.5) {
      assertCurrent();
      setState(id, 'work', text);
      await wait(seconds / c.quick);
      setState(id, 'on');
    },

    async ask(id, answer, seconds = 1.8) {
      await c.work(id, 'Thinking...', seconds);
      return answer;
    },

    note(text) {
      assertCurrent();
      output.note(text);
    },

    pick(choices) {
      assertCurrent();
      // The endless wait never resolves, but it rejects when the run is stopped.
      const stopped = clock.wait(Infinity).then(() => '');
      return Promise.race([output.pick(choices), stopped]);
    },
  };
  return c;
}
