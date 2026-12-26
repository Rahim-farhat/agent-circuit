type Point = [x: number, y: number];

/** The user's screen on the front of the computer, drawn as real text over the scene. */
export function createUserScreen(stage: HTMLElement) {
  const root = document.createElement('div');
  root.id = 'scr';
  root.innerHTML = `
    <div class="half"><b>You send</b><div class="in"><span id="sent"></span></div><div class="btn">Send</div></div>
    <div class="half"><b>You receive</b><div id="got"></div></div>
    <svg id="cur" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2 L4 19 L8.6 15 L11.6 21.6 L14.8 20.2 L11.9 13.8 L18 13.4 Z" fill="#fff" stroke="#1f2747" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  stage.append(root);
  const sent = root.querySelector<HTMLElement>('#sent')!;
  const received = root.querySelector<HTMLElement>('#got')!;

  let width = 0;
  let height = 0;

  return {
    isTyping: () => root.classList.contains('typing'),

    /** Types the text, then presses Send near the end of the progress. */
    type(text: string, progress: number) {
      const visible = Math.ceil(text.length * Math.min(1, progress / 0.7));
      sent.textContent = text.slice(0, visible);
      root.classList.toggle('typing', progress < 0.7);
      root.classList.toggle('press', progress >= 0.85 && progress < 1);
    },

    /** Keeps the last three messages. */
    receive(name: string, color: string, text: string, bad: boolean) {
      const message = document.createElement('div');
      const sender = document.createElement('b');
      sender.textContent = `${name}: `;
      message.style.setProperty('--c', color);
      if (bad) message.className = 'bad';
      message.append(sender, text);
      received.append(message);
      while (received.children.length > 3) received.children[0].remove();
      received.classList.toggle('three', received.children.length === 3);
      received.scrollTop = received.scrollHeight;
    },

    reset() {
      sent.textContent = '';
      received.replaceChildren();
      received.classList.remove('three');
      root.classList.remove('typing', 'press');
    },

    /**
     * Lays the screen onto the computer, given three of its corners in pixels. With `fit` it also
     * takes their size. Without, the text keeps its line breaks while the view turns.
     */
    place(topLeft: Point, topRight: Point, bottomLeft: Point, fit: boolean) {
      const right: Point = [topRight[0] - topLeft[0], topRight[1] - topLeft[1]];
      const down: Point = [bottomLeft[0] - topLeft[0], bottomLeft[1] - topLeft[1]];
      if (fit || !width) {
        width = Math.hypot(...right);
        height = Math.hypot(...down);
        root.style.width = `${width}px`;
        root.style.height = `${height}px`;
        root.classList.toggle('tiny', width < 350);
      }
      const matrix = [...right.map((n) => n / width), ...down.map((n) => n / height), ...topLeft];
      root.style.transform = `matrix(${matrix})`;
    },
  };
}
