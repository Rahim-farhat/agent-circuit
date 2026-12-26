import type { FaceName } from './faces';

/** How a sleeping robot looks at one moment after a click. */
export interface StartlePose {
  face: FaceName;
  say: string;
  /** Height of the jump, from 0 to 1. */
  jump: number;
  /** Turns the head to the sides, in radians. */
  look: number;
  /** Lets the head sink forward, in radians. */
  nod: number;
  /** Raises the arms, from 0 to 1. */
  arms: number;
  /** From 0, still grey, to 1, in full color. */
  awake: number;
}

const JUMP_END = 0.4;
const DROWSY_AT = 1.25;
const SLEEP_AT = 1.85;
/** Seconds from the click until the robot sleeps again. */
export const STARTLE_TIME = 2.4;

/** The part of the way from `start` to `end`, from 0 to 1. */
const between = (time: number, start: number, end: number) =>
  Math.max(0, Math.min(1, (time - start) / (end - start)));

/**
 * A click wakes a robot for a moment: it jumps, looks around, finds no message and dozes off.
 * It is only a reaction. The agent stays off, because only a message makes an agent run.
 */
export function startlePose(time: number): StartlePose {
  const isDrowsy = time >= DROWSY_AT;
  const face =
    time < JUMP_END + 0.1
      ? 'startled'
      : !isDrowsy
        ? 'awake'
        : time < SLEEP_AT
          ? 'drowsy'
          : 'asleep';
  return {
    face,
    say: isDrowsy ? 'No message. Zzz...' : 'Huh? A message?',
    jump: Math.sin(between(time, 0, JUMP_END) * Math.PI),
    look: Math.sin(between(time, JUMP_END, DROWSY_AT) * Math.PI * 2) * 0.55,
    nod: Math.sin(between(time, DROWSY_AT, STARTLE_TIME) * Math.PI) * 0.28,
    arms: between(time, 0, 0.08) * (1 - between(time, JUMP_END, JUMP_END + 0.3)),
    awake: 1 - between(time, DROWSY_AT, STARTLE_TIME),
  };
}
