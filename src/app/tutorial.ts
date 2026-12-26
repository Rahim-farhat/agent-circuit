import { LESSONS } from '../lessons';
import { $, el } from './dom';

const GAP = 14;

interface Step {
  /** Id of the part of the page that stays bright. */
  target: string;
  title: string;
  text: string;
}

const STEPS: Step[] = [
  {
    target: 'stage',
    title: 'Meet the agents',
    text: 'These robots are AI agents. They sleep until a message reaches them. After this tour, click one to see what it does, or drag to look around.',
  },
  {
    target: 'bar',
    title: 'Send a message',
    text: 'Type something or pick an example, then press Run. You can pause or change the speed at any time.',
  },
  {
    target: 'panel',
    title: 'See who said what',
    text: 'Every message is listed here while the agents work. Below it you find a short explanation and a quiz.',
  },
  {
    target: 'nav',
    title: `Try all ${LESSONS.length} lessons`,
    text: 'Start with a single agent and work up to whole teams. A lesson gets a check once you have run it.',
  },
];

/** A short tour that highlights one part of the page at a time. */
export function createTutorial() {
  const dialog = $<HTMLDialogElement>('tour');
  const spot = el('div', 'spot');
  const card = el('div', 'card');
  const count = el('p', 'count');
  const body = el('div');
  body.setAttribute('aria-live', 'polite');
  const title = el('h2');
  title.id = 'tour-title';
  const text = el('p');
  body.append(title, text);
  const skip = el('button', 'plain', 'Skip');
  const back = el('button', 'plain', 'Back');
  const next = el('button', 'next');
  next.autofocus = true;
  const buttons = el('div', 'row');
  buttons.append(skip, back, next);
  card.append(count, body, buttons);
  dialog.append(spot, card);

  let index = 0;
  let lastLabel = '';
  let onClose = () => {};

  /** Puts the card beside the bright part, or over it when there is no room. */
  function place() {
    if (!dialog.open) return;
    const box = $(STEPS[index].target).getBoundingClientRect();
    spot.style.left = `${box.left}px`;
    spot.style.top = `${box.top}px`;
    spot.style.width = `${box.width}px`;
    spot.style.height = `${box.height}px`;

    const { offsetWidth: width, offsetHeight: height } = card;
    const middleX = box.left + (box.width - width) / 2;
    const middleY = box.top + (box.height - height) / 2;
    const places = [
      [box.right + GAP, middleY],
      [box.left - GAP - width, middleY],
      [middleX, box.top - GAP - height],
      [middleX, box.bottom + GAP],
    ];
    const fits = ([x, y]: number[], i: number) =>
      i < 2 ? x >= 0 && x + width <= innerWidth : y >= 0 && y + height <= innerHeight;
    const [x, y] = places.find(fits) ?? [middleX, box.bottom - GAP - height];
    card.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, x))}px`;
    card.style.top = `${Math.max(8, Math.min(innerHeight - height - 8, y))}px`;
  }

  function show(step: number) {
    index = step;
    count.textContent = `${index + 1} of ${STEPS.length}`;
    title.textContent = STEPS[index].title;
    text.textContent = STEPS[index].text;
    const isLast = index === STEPS.length - 1;
    back.hidden = index === 0;
    skip.hidden = isLast;
    next.textContent = isLast ? lastLabel : 'Next';
    place();
  }

  back.onclick = () => {
    show(index - 1);
    next.focus();
  };
  next.onclick = () => (index === STEPS.length - 1 ? dialog.close() : show(index + 1));
  skip.onclick = () => dialog.close();
  // Also runs after the Escape key.
  dialog.onclose = () => onClose();
  addEventListener('resize', place);
  // The card also changes size when the fonts arrive.
  new ResizeObserver(place).observe(card);

  return {
    open(label: string, whenClosed = () => {}) {
      lastLabel = label;
      onClose = whenClosed;
      dialog.showModal();
      show(0);
    },
  };
}
