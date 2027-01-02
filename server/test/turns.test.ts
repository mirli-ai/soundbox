import { describe, expect, it } from "vitest";

import { CancelledJob } from "../src/errors.js";
import { Turns } from "../src/turns.js";

const never = new AbortController().signal;
const tick = () => new Promise((resolve) => setImmediate(resolve));

describe("Turns", () => {
  it("runs as many as there are places, in order", async () => {
    const turns = new Turns(2);
    const started: number[] = [];
    const finish: (() => void)[] = [];
    const all = [0, 1, 2, 3].map((i) =>
      turns.run(never, () => {
        started.push(i);
        return new Promise<void>((resolve) => finish.push(resolve));
      }),
    );
    await tick();
    expect(started).toEqual([0, 1]);
    finish[1]!();
    await tick();
    expect(started).toEqual([0, 1, 2]);
    finish[0]!();
    await tick();
    for (const done of finish) done();
    await Promise.all(all);
    expect(started).toEqual([0, 1, 2, 3]);
  });

  it("drops a caller that leaves the line, and keeps the place for the next", async () => {
    const turns = new Turns(1);
    const release = await turns.take(never);
    const gone = new AbortController();
    const left = turns.take(gone.signal);
    const next = turns.take(never);
    gone.abort();
    await expect(left).rejects.toBeInstanceOf(CancelledJob);
    release();
    release();
    const second = await next;
    let third = false;
    void turns.take(never).then(() => (third = true));
    await tick();
    expect(third).toBe(false);
    second();
    await tick();
    expect(third).toBe(true);
  });

  it("gives the place back when the task throws", async () => {
    const turns = new Turns(1);
    await expect(turns.run(never, () => Promise.reject(new Error("no")))).rejects.toThrow("no");
    await turns.run(never, async () => {});
  });
});
