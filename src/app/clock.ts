/** Thrown inside a run that was stopped, so that it ends quietly. */
export const STALE = Symbol('stale');

interface Waiter {
  at: number;
  resolve: () => void;
  reject: (reason: unknown) => void;
}

/** Every animation waits on this clock, so pause and speed work everywhere. */
export class Clock {
  now = 0;
  private waiters: Waiter[] = [];

  wait(seconds: number): Promise<void> {
    return new Promise((resolve, reject) => {
      this.waiters.push({ at: this.now + seconds, resolve, reject });
    });
  }

  advance(dt: number): void {
    this.now += dt;
    const due = this.waiters.filter((w) => w.at <= this.now);
    if (!due.length) return;
    this.waiters = this.waiters.filter((w) => w.at > this.now);
    due.forEach((w) => w.resolve());
  }

  /** Ends everything that is still waiting. */
  cancelAll(): void {
    const cancelled = this.waiters;
    this.waiters = [];
    cancelled.forEach((w) => w.reject(STALE));
  }
}
