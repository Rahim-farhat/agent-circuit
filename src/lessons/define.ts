import type { BotNode, Hat, Lesson, ToolModel, ToolNode, Wire } from '../types';

export const YELLOW = '#ffc93c';
export const TEAL = '#2fcfa8';
export const ORANGE = '#ff7a66';
export const PURPLE = '#a08cff';
export const BLUE = '#3fb4ff';
export const PINK = '#ff86c3';

export const YOU = { id: 'you', kind: 'human', name: 'You', color: '#2f6bff' } as const;

export const bot = <Id extends string>(
  id: Id,
  name: string,
  color: string,
  hat: Hat,
  x: number,
  z: number,
  role: string,
  prompt?: string,
): BotNode<Id> => ({ id, kind: 'bot', name, color, hat, x, z, role, prompt });

export const tool = <Id extends string>(
  id: Id,
  name: string,
  model: ToolModel,
  color: string,
  x: number,
  z: number,
  role: string,
): ToolNode<Id> => ({ id, kind: 'tool', name, model, color, x, z, role });

type LessonInput<Id extends string> = Omit<Lesson<Id>, 'nodes' | 'wires' | 'waits' | 'run'> & {
  nodes: (BotNode<Id> | ToolNode<Id>)[];
  wires: Wire<NoInfer<Id>>[];
  waits?: NoInfer<Id>;
  run: Lesson<NoInfer<Id>>['run'];
};

/** Checks at compile time that cables, messages and `waits` only use ids listed in `nodes`. */
export const defineLesson = <Id extends string>(lesson: LessonInput<Id>): Lesson =>
  lesson as unknown as Lesson;
