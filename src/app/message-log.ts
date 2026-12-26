import type { Lesson, MessageKind } from '../types';
import { $, el } from './dom';
import { findNode } from './run-context';

/** The "Who sent what" list in the side panel. */
export class MessageLog {
  private readonly box = $('log');
  private steps = 0;
  private showJson = false;

  clear(): void {
    this.steps = 0;
    this.box.replaceChildren();
  }

  showEmpty(text: string): void {
    this.box.replaceChildren(el('div', 'empty', text));
  }

  note(text: string): void {
    this.box.append(el('div', 'note', text));
  }

  add(lesson: Lesson, fromId: string, toId: string, text: string, kind: MessageKind): void {
    const from = findNode(lesson, fromId);
    const to = findNode(lesson, toId);
    const step = ++this.steps;

    const dot = el('i');
    dot.style.setProperty('--c', from.color);
    const header = el('div', 'r');
    header.append(dot, `${step}. ${from.name} to ${to.name}`);

    const type =
      from.kind === 'bot' && to.kind === 'tool'
        ? 'tool_call'
        : from.kind === 'tool'
          ? 'tool_result'
          : 'message';
    const json = el(
      'pre',
      '',
      JSON.stringify({ step, from: fromId, to: toId, type, content: text }, null, 1),
    );
    json.hidden = !this.showJson;

    const entry = el('div', kind);
    entry.append(header, el('div', '', text), json);
    this.box.append(entry);
  }

  setTechnical(on: boolean): void {
    this.showJson = on;
    this.box.querySelectorAll('pre').forEach((pre) => (pre.hidden = !on));
  }
}
