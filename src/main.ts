import { createApp } from './app/app';
import { $ } from './app/dom';
import { createSmoke } from './app/smoke';
import { createTutorial } from './app/tutorial';
import { createWelcome, isIntroSeen } from './app/welcome';
import type { World } from './types';
import { createWorld } from './world';
import { createHeadlessWorld } from './world/headless';

declare global {
  interface Window {
    /** Set before the page loads to stop all motion, for screenshots that can be compared. */
    __still?: boolean;
    /** Only with `__still`: moves time by hand. */
    __t?: { advance(dt: number): void; frame(count?: number): void };
  }
}

function startWorld(): World {
  try {
    const world = createWorld($('stage'));
    $('load').remove();
    return world;
  } catch (error) {
    console.error(error);
    $('load').textContent =
      'The 3D scene needs WebGL, which this browser has turned off. The lessons and messages still work.';
    return createHeadlessWorld();
  }
}

const world = startWorld();
const isCalm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const app = createApp(world, isCalm || window.__still ? null : createSmoke($('stage')));
app.open(location.hash.slice(1));
const tutorial = createTutorial();
const welcome = createWelcome();
$('help').onclick = () => welcome.open(() => tutorial.open('Done'));

if (window.__still) {
  window.__t = {
    advance: app.advance,
    frame: (count = 1) => {
      for (let i = 0; i < count; i++) world.frame(1.3, 0.1, app.clock.now);
    },
  };
} else {
  app.startLoop();
  // The agents sleep until the introduction is over.
  const run = () => void app.run();
  if (isIntroSeen()) run();
  else welcome.open(() => tutorial.open('Start', run), run);
}
