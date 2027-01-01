/**
 * Saves that must finish before something else uses what they saved. A text
 * box saves when it is left, which is the same click that presses the button
 * acting on the text.
 */
export interface SaveQueue {
  /**
   * Run a save after the ones before it, so the last edit is the last one
   * stored. Give a `key` when a failed save leaves the edit on screen: it is
   * then kept, and tried again by `settled`, until a newer one replaces it.
   */
  add<T>(save: () => Promise<T>, key?: string): Promise<T>;
  /** Forget a failed save: its edit is no longer on screen. */
  discard(key: string): void;
  /** Wait for every save, trying the failed ones again. False when what is on screen is not what is stored. */
  settled(): Promise<boolean>;
}

export function createSaveQueue(): SaveQueue {
  let tail: Promise<unknown> = Promise.resolve();
  /** Failed saves that had no key. Their control shows the stored value again. */
  let lost = 0;
  const unsaved = new Map<string, () => Promise<unknown>>();

  const add: SaveQueue["add"] = (save, key) => {
    if (key !== undefined) unsaved.delete(key);
    const mine = tail.then(save);
    tail = mine.then(
      () => {
        // An earlier edit may have failed while this one was already waiting.
        if (key !== undefined) unsaved.delete(key);
      },
      () => {
        if (key === undefined) lost += 1;
        else unsaved.set(key, save);
      },
    );
    return mine;
  };
  const drained = async () => {
    for (let seen: unknown; seen !== tail; ) await (seen = tail);
  };
  return {
    add,
    discard: (key) => void unsaved.delete(key),
    async settled() {
      const before = lost;
      await drained();
      for (const [key, save] of [...unsaved]) add(save, key).catch(() => {});
      await drained();
      return lost === before && unsaved.size === 0;
    },
  };
}
