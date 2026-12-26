/** Everything the lessons, the 3D world and the page share. */

export type Hat = 'none' | 'antenna' | 'glasses' | 'beret' | 'visor' | 'chef' | 'helmet' | 'wig';

export type ToolModel =
  'calc' | 'calendar' | 'abc' | 'box' | 'ctx' | 'book' | 'shelf' | 'mail' | 'radar' | 'radio';

interface NodeBase<Id extends string> {
  id: Id;
  name: string;
  color: string;
  role: string;
  /** Replaces the sentence that says what an agent or a tool is. */
  about?: string;
  /** Position on the board. */
  x: number;
  z: number;
}

/** An agent: a robot standing on the floor. */
export interface BotNode<Id extends string = string> extends NodeBase<Id> {
  kind: 'bot';
  hat: Hat;
  /** System prompt, shown in the technical view. */
  prompt?: string;
}

/** A tool: an object on the wall shelf. */
export interface ToolNode<Id extends string = string> extends NodeBase<Id> {
  kind: 'tool';
  model: ToolModel;
}

export type LessonNode<Id extends string = string> = BotNode<Id> | ToolNode<Id>;

/**
 * A cable. `in` and `out` are the two sockets of the user's screen.
 * A tool comes last, so a tool that answers the user directly has the cable `out-tool`.
 */
export type Wire<Id extends string = string> = `${Id | 'in'}-${Id | 'out'}` | `out-${Id}`;

/** Normal messages have no kind; `bad` ones are drawn in red. */
export type MessageKind = '' | 'bad';

/** What a lesson can do while it runs. */
export interface RunContext<Id extends string = string> {
  /** Speeds up every step of the run, 1 is normal. */
  quick: number;
  /** True while the agent waits for an answer from the user. */
  asking: boolean;
  /** Messages kept between runs, until another lesson is opened. */
  memory: string[];
  name(id: Id): string;
  /** Redraws the lesson's own view in the side panel. */
  refresh(): void;
  wait(seconds: number): Promise<void>;
  /** Sends a message along a cable. */
  send(from: Id | 'you', to: Id | 'you', text: string, kind?: MessageKind): Promise<void>;
  /** Shows a robot or tool busy with something. */
  work(id: Id, text: string, seconds?: number): Promise<void>;
  /** One simulated model call: the robot thinks, then `answer` comes back. */
  ask(id: Id, answer: string, seconds?: number): Promise<string>;
  /** Adds an explanation to the message log. */
  note(text: string): void;
  /** Shows buttons and waits for a click. */
  pick(choices: string[]): Promise<string>;
}

export interface Quiz {
  question: string;
  answers: string[];
  /** Index of the right answer. */
  correct: number;
  why: string;
}

export interface LessonView {
  heading: string;
  items: { text: string; visible: boolean }[];
}

export interface Lesson<Id extends string = string> {
  id: string;
  group: string;
  title: string;
  /** For the sidebar, when the title is too long. */
  shortTitle?: string;
  what: string;
  realLife: string;
  experiment: string;
  placeholder: string;
  /** The first one is filled in when the lesson opens. */
  examples: string[];
  /** Shows a number keyboard on phones. */
  numeric?: boolean;
  /** A switch above the input. The first value is the default. */
  option?: { label: string; values: string[] };
  nodes: LessonNode<Id>[];
  wires: Wire<Id>[];
  /** An agent that pauses until the other agents answer. Calls to tools always wait. */
  waits?: Id;
  /** Python-like code for the technical view. */
  code: string;
  quiz: Quiz;
  /** Returns an error message, or '' when the input is fine. */
  check?(input: string): string;
  /** What the memory holds when the lesson opens. */
  initialMemory?: string[];
  /** Null while there is nothing to show. */
  view?(memory: string[], option: string): LessonView | null;
  run(input: string, option: string, c: RunContext<Id>): Promise<void>;
}

export type Status = 'off' | 'on' | 'wait' | 'work';

export interface NodeState {
  status: Status;
  /** Text in the speech bubble. */
  say: string;
  /** Who the robot looks at. */
  to?: string;
}

/** A message travelling along a cable. */
export interface Link {
  from: string;
  to: string;
  /** From 0 at the sender to 1 at the receiver. */
  progress: number;
  done: boolean;
  startedAt: number;
  duration: number;
}

/** The stage the lessons play on. `createHeadlessWorld` is the version without 3D. */
export interface World {
  state: Record<string, NodeState>;
  links: Link[];
  /** Number of blocks to show in the context window model. */
  contextBlocks: number;
  /** Called with a node id, or null for an empty spot. */
  onPick: (id: string | null) => void;
  load(nodes: LessonNode[], wires: Wire[]): void;
  link(from: string, to: string, text: string, kind: MessageKind): Link;
  clearLinks(): void;
  /** Types into the user's screen; progress goes from 0 to 1. */
  type(text: string, progress: number): void;
  receive(name: string, color: string, text: string, bad: boolean): void;
  resetScreen(): void;
  /** `now` and `dt` are real time; `clock` stops when paused. */
  frame(now: number, dt: number, clock: number): void;
}
