const KEY = 'agent-playground-done';

/** Ids of the lessons already tried. Storage can be blocked, the page works without it. */
export function loadProgress(): Set<string> {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}

export function saveProgress(done: Set<string>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...done]));
  } catch {
    // Not saved: the progress lasts until the page is closed.
  }
}
