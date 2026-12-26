import { LESSONS } from '../lessons';
import { BLUE, ORANGE, PINK, TEAL, YELLOW } from '../lessons/define';
import { $, el } from './dom';

const KEY = 'agent-circuit-intro';
const GROUP_COLORS = [YELLOW, BLUE, PINK, ORANGE, TEAL];

/** Storage can be blocked. Then the introduction shows on every visit. */
export function isIntroSeen(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

function rememberSeen() {
  try {
    localStorage.setItem(KEY, 'seen');
  } catch {
    // Not saved.
  }
}

/** All lessons as branches: AI agents, then the groups, then the concepts. */
function buildTree() {
  const tree = el('ul', 'tree');
  [...new Set(LESSONS.map((l) => l.group))].forEach((group, i) => {
    const branch = el('li');
    branch.style.setProperty('--c', GROUP_COLORS[i % GROUP_COLORS.length]);
    const leaves = el('ul');
    for (const lesson of LESSONS)
      if (lesson.group === group) leaves.append(el('li', '', lesson.shortTitle ?? lesson.title));
    branch.append(el('b', '', group), leaves);
    tree.append(branch);
  });
  return tree;
}

/** The first thing a new visitor sees: what this is, and what there is to learn. */
export function createWelcome() {
  const dialog = $<HTMLDialogElement>('welcome');
  const title = el('h2', '', 'Welcome to Agent Circuit');
  title.id = 'welcome-title';
  const map = el('div', 'map');
  map.append(el('p', 'root', 'AI agents'), buildTree());
  const skip = el('button', '', 'Skip the tour');
  const tour = el('button', 'next', 'Show me around');
  tour.autofocus = true;
  const buttons = el('div', 'row');
  buttons.append(skip, tour);
  dialog.append(
    title,
    el(
      'p',
      '',
      `This is an interactive game that teaches you ${LESSONS.length} concepts of AI agents. You send messages, small robots do the work, and you see what happens.`,
    ),
    map,
    buttons,
  );

  let wantsTour = false;
  let onTour = () => {};
  let onSkip = () => {};
  tour.onclick = () => {
    wantsTour = true;
    dialog.close();
    // At once: the close event can come a moment later.
    onTour();
  };
  skip.onclick = () => dialog.close();
  // Also runs after the Escape key.
  dialog.onclose = () => {
    rememberSeen();
    if (!wantsTour) onSkip();
  };

  return {
    open(whenTour: () => void, whenSkipped = () => {}) {
      wantsTour = false;
      onTour = whenTour;
      onSkip = whenSkipped;
      dialog.showModal();
      map.scrollTop = 0;
    },
  };
}
