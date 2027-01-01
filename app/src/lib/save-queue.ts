/**
 * Saves that must finish before something else uses what they saved. A text
 * box saves when it is left, which is the same click that presses the button
 * acting on the text.
 */
export interface SaveQueue {
  /** Run a save after the ones before it, so the last edit is the last one stored. */
  add<T>(save: () => Promise<T>): Promise<T>;
  /** Wait for every save so far. False when one failed since this was last asked. */
  settled(): Promise<boolean>;
}

export function createSaveQueue(): SaveQueue {
  let tail: Promise<unknown> = Promise.resolve();
  let failed = false;
  return {
    add(save) {
      const mine = tail.then(save);
      tail = mine.catch(() => {
        failed = true;
      });
      return mine;
    },
    async settled() {
      for (let seen: unknown; seen !== tail; ) await (seen = tail);
      const ok = !failed;
      failed = false;
      return ok;
    },
  };
}
