import { LESSONS } from '../lessons';
import type { Lesson, World } from '../types';
import { Clock, STALE } from './clock';
import { $, el } from './dom';
import { MessageLog } from './message-log';
import { loadProgress, saveProgress } from './progress';
import { createRunContext, type RunOutput } from './run-context';
import type { Smoke } from './smoke';

const SPEEDS = [1, 2, 0.5];

/**
 * The page around the stage: sidebar, input, message log, quiz, pause and speed.
 * Without `smoke`, scenes change at once.
 */
export function createApp(world: World, smoke: Smoke | null) {
  const clock = new Clock();
  const log = new MessageLog();
  const done = loadProgress();
  const input = $<HTMLInputElement>('q');

  let lesson: Lesson = LESSONS[0];
  let option = '';
  let memory: string[] = [];
  let technical = false;
  let paused = false;
  let speed = 1;
  let selected: string | null = null;
  /** Goes up each time a run stops, so that an old run knows it is over. */
  let runId = 0;
  /** Puts the new lesson on stage. Null once that is done. */
  let loadScene: (() => void) | null = null;

  /* ---------- Running a lesson ---------- */

  const output: RunOutput = {
    log: (from, to, text, kind) => log.add(lesson, from, to, text, kind),
    note: (text) => log.note(text),
    refresh: renderView,
    pick: (choices) =>
      new Promise((resolve) => {
        const box = $('ask');
        const buttons = choices.map((choice) => {
          const button = el('button', '', choice);
          button.onclick = () => {
            box.hidden = true;
            resolve(choice);
          };
          return button;
        });
        box.replaceChildren(...buttons);
        box.hidden = false;
        buttons[0].focus({ preventScroll: true });
      }),
  };

  function showMessage(text: string) {
    $('msg').textContent = text;
    $('msg').hidden = !text;
  }

  function switchOffNodes() {
    for (const node of lesson.nodes) world.state[node.id] = { status: 'off', say: '' };
  }

  function stop() {
    runId++;
    clock.cancelAll();
    $('ask').hidden = true;
    $('go').textContent = 'Run';
  }

  async function run() {
    const text = input.value.trim();
    const error = text ? (lesson.check?.(text) ?? '') : 'Type something first, or pick an example.';
    $('err').textContent = error;
    $('err').hidden = !error;
    if (error) return;

    stop();
    // Run was pressed before the smoke covered the old scene.
    loadScene?.();
    const id = runId;
    const current = lesson;
    setPaused(false);
    log.clear();
    world.clearLinks();
    switchOffNodes();
    world.resetScreen();
    showMessage('');
    $('go').textContent = 'Restart';

    const context = createRunContext({
      lesson: current,
      world,
      clock,
      memory,
      output,
      isCurrent: () => id === runId,
    });
    try {
      await context.typeIn(text, 1.8);
      await current.run(text, option, context);
      done.add(current.id);
      saveProgress(done);
      renderNav();
    } catch (error) {
      if (error !== STALE) {
        console.error(error);
        showMessage('Something went wrong in this run. Press Run to try again.');
      }
    }
    if (id === runId) {
      $('go').textContent = 'Run again';
      switchOffNodes();
    }
  }

  /* ---------- Page ---------- */

  function renderNav() {
    const items: HTMLElement[] = [];
    let group = '';
    for (const l of LESSONS) {
      if (l.group !== group) items.push(el('h2', '', (group = l.group)));
      const button = el('button', done.has(l.id) ? 'ok' : '');
      button.append(el('span', '', l.shortTitle ?? l.title));
      button.dataset.id = l.id;
      button.setAttribute('aria-current', String(l === lesson));
      if (done.has(l.id)) button.setAttribute('aria-label', `${l.title}, done`);
      items.push(button);
    }
    const progress = el('p', '', `${done.size} of ${LESSONS.length} tried`);
    progress.id = 'prog';
    $('nav').replaceChildren(...items, progress);
  }

  function renderView() {
    const view = lesson.view?.(memory, option);
    world.contextBlocks = view?.items.filter((item) => item.visible).length ?? 0;
    const box = $('view');
    box.replaceChildren();
    if (!view) return;
    const list = el('ul', 'view');
    list.append(...view.items.map((item) => el('li', item.visible ? '' : 'gone', item.text)));
    box.append(el('h3', '', view.heading), list);
  }

  function renderOptions() {
    const box = $('opt');
    box.replaceChildren();
    if (!lesson.option) return;
    const segment = el('div', 'seg');
    for (const value of lesson.option.values) {
      const button = el('button', '', value);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(value === option));
      button.onclick = () => {
        option = value;
        renderOptions();
        renderView();
      };
      segment.append(button);
    }
    box.append(lesson.option.label, segment);
  }

  function renderQuiz() {
    const { question, answers, correct, why } = lesson.quiz;
    const result = el('p');
    const buttons = answers.map((answer, i) => {
      const button = el('button', '', answer);
      button.onclick = () => {
        buttons.forEach((b, j) => (b.className = j === correct ? 'y' : j === i ? 'n' : ''));
        result.textContent = (i === correct ? 'Correct. ' : 'Not quite. ') + why;
      };
      return button;
    });
    $('quiz').replaceChildren(el('p', '', question), ...buttons, result);
  }

  function renderSelected() {
    const node = lesson.nodes.find((n) => n.id === selected);
    const box = $('who');
    box.hidden = !node;
    if (!node) return;
    const isBot = node.kind === 'bot';
    box.replaceChildren(
      el('b', '', node.name),
      el(
        'p',
        'small',
        node.about ??
          (isBot
            ? 'Agent: decides what to do next'
            : 'Tool: does one job when called, decides nothing'),
      ),
      el('p', '', node.role),
    );
    if (isBot && node.prompt && technical) box.append(el('pre', '', node.prompt));
    box.scrollIntoView({ block: 'nearest' });
  }

  function renderExamples() {
    const buttons = lesson.examples.map((example) => {
      const button = el('button', '', example);
      button.type = 'button';
      button.title = example;
      button.onclick = () => {
        input.value = example;
        void run();
      };
      return button;
    });
    $('ex').replaceChildren(...buttons);
  }

  function select(id: string | null) {
    selected = id;
    renderSelected();
  }

  function setPaused(value: boolean) {
    paused = value;
    $('pause').textContent = paused ? 'Resume' : 'Pause';
  }

  /** Opens a lesson. An unknown id opens the first one. The page changes at once, the scene may wait. */
  function open(id: string, loadNow = true) {
    stop();
    lesson = LESSONS.find((l) => l.id === id) ?? LESSONS[0];
    memory = [...(lesson.initialMemory ?? [])];
    option = lesson.option?.values[0] ?? '';
    select(null);
    showMessage('');

    $('ti').textContent = lesson.title;
    $('what').textContent = lesson.what;
    $('life').textContent = lesson.realLife;
    $('exp').textContent = lesson.experiment;
    $('src').textContent = lesson.code;
    input.value = lesson.examples[0];
    input.placeholder = lesson.placeholder;
    input.inputMode = lesson.numeric ? 'numeric' : 'text';
    $('err').hidden = true;
    log.showEmpty('Nothing is running yet. An agent only runs when a message reaches it.');

    const next = LESSONS[LESSONS.indexOf(lesson) + 1];
    $('next').textContent = next ? `Next: ${next.title}` : 'Back to the first concept';
    $('next').onclick = () => (location.hash = (next ?? LESSONS[0]).id);

    loadScene = () => {
      loadScene = null;
      world.load(lesson.nodes, lesson.wires);
      world.resetScreen();
    };
    if (loadNow) loadScene();
    renderNav();
    renderExamples();
    renderOptions();
    renderQuiz();
    renderView();
    $('panel').scrollTop = 0;
    if (innerWidth < 640)
      $('nav')
        .querySelector('[aria-current=true]')
        ?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }

  /* ---------- Events ---------- */

  $('nav').onclick = (e) => {
    const button = (e.target as Element).closest('button');
    if (button?.dataset.id) location.hash = button.dataset.id;
  };
  addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (id === lesson.id) return;
    const previous = LESSONS.indexOf(lesson);
    open(id, !smoke);
    const isForward = LESSONS.indexOf(lesson) > previous;
    smoke?.play(isForward ? 1 : -1, () => loadScene?.());
  });
  $('f').onsubmit = (e) => {
    e.preventDefault();
    void run();
  };
  $('pause').onclick = () => setPaused(!paused);
  $('speed').onclick = () => {
    speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    $('speed').textContent = `${speed}x`;
  };
  $('tech').onclick = () => {
    technical = !technical;
    $('tech').setAttribute('aria-pressed', String(technical));
    $('code').hidden = !technical;
    log.setTechnical(technical);
    renderSelected();
  };
  world.onPick = select;

  /* ---------- Time ---------- */

  function advance(dt: number) {
    clock.advance(dt);
    for (const link of world.links)
      if (!link.done) link.progress = Math.min(1, (clock.now - link.startedAt) / link.duration);
  }

  function startLoop() {
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!paused) advance(dt * speed);
      world.frame(now / 1000, dt, clock.now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  return { open, run, advance, startLoop, clock };
}
