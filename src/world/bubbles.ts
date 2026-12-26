export type Rect = [left: number, top: number, right: number, bottom: number];

const overlaps = (a: Rect, b: Rect) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

const SHIFTS_X = [0, -30, 30, -60, 60, -95, 95, -130, 130, -170, 170];
const MAX_SHIFT_Y = 200;
/** Free space around a bubble, so that the glow of a cable stays visible too. */
const GAP = 7;
/** Something bubbles should not cover, as evenly spaced points in pixels. */
export interface Avoid {
  points: [x: number, y: number][];
  /** Cost of covering one point, compared to moving a bubble by one pixel. */
  cost: number;
}

function coverCost([left, top, right, bottom]: Rect, avoid: Avoid[]): number {
  let total = 0;
  for (const { points, cost } of avoid)
    for (const [x, y] of points)
      if (x > left - GAP && x < right + GAP && y > top - GAP && y < bottom + GAP) total += cost;
  return total;
}

/** Places speech bubbles and message labels where they cover as little as possible. */
export class BubblePlacer {
  /** Robots, tools and name tags. */
  obstacles: Rect[] = [];
  /** Asked only when a bubble needs a new place. */
  getAvoided: () => Avoid[] = () => [];
  /** The text is kept because a bubble only needs a new place when its text changes. */
  private placed = new Map<
    HTMLElement,
    { text: string | null; rect: Rect; anchor: [x: number, y: number] }
  >();

  /** Makes a bubble look for a new place next time. */
  invalidate(bubble: HTMLElement): void {
    const entry = this.placed.get(bubble);
    if (entry) entry.text = null;
  }

  invalidateAll(): void {
    this.placed.forEach((entry) => (entry.text = null));
  }

  remove(bubble: HTMLElement): void {
    this.placed.delete(bubble);
    bubble.remove();
  }

  /** Moves a placed bubble along with its point, while the view turns. */
  private follow(bubble: HTMLElement, x: number, y: number) {
    const entry = this.placed.get(bubble)!;
    const dx = x - entry.anchor[0];
    const dy = y - entry.anchor[1];
    if (!dx && !dy) return;
    const [left, top, right, bottom] = entry.rect;
    entry.rect = [left + dx, top + dy, right + dx, bottom + dy];
    entry.anchor = [x, y];
    this.show(bubble, entry.rect);
  }

  private show(bubble: HTMLElement, [left, top]: Rect) {
    bubble.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`;
  }

  /** Puts a bubble above the point (x, y), or as near to it as possible. */
  place(bubble: HTMLElement, x: number, y: number, stageWidth: number, stageHeight: number) {
    const text = bubble.textContent;
    if (this.placed.get(bubble)?.text === text) return this.follow(bubble, x, y);
    const width = bubble.offsetWidth;
    const height = bubble.offsetHeight;
    const busy = [...this.obstacles];
    this.placed.forEach((entry, other) => {
      if (other !== bubble && !other.hidden) busy.push(entry.rect);
    });

    const avoid = this.getAvoided();
    let best: Rect = [4, 4, 4 + width, 4 + height];
    let bestCost = Infinity;
    for (let dy = 0; dy <= MAX_SHIFT_Y; dy += 10)
      for (const dx of SHIFTS_X)
        for (const direction of dy ? [-1, 1] : [-1]) {
          const left = Math.max(4, Math.min(stageWidth - width - 4, x - width / 2 + dx));
          const top = Math.max(4, y - height - 6 + dy * direction);
          if (top + height > stageHeight - 4) continue;
          const rect: Rect = [left, top, left + width, top + height];
          const collisions = busy.filter((other) => overlaps(rect, other)).length;
          const distance = dy + Math.abs(dx) * 0.7 + (direction > 0 ? 25 : 0);
          if (distance >= bestCost) continue;
          const cost = distance + collisions * 400 + coverCost(rect, avoid);
          if (cost < bestCost) {
            bestCost = cost;
            best = rect;
          }
        }
    this.placed.set(bubble, { text, rect: best, anchor: [x, y] });
    this.show(bubble, best);
  }
}
