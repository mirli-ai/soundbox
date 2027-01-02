/**
 * How long a dub still takes. Every step works in parts (a section of the
 * video, a batch of lines), and each part is timed: from this job once one of
 * the kind is done, and until then from earlier jobs on this machine. With
 * nothing to go by there is no estimate.
 */

import { readFileSync, writeFileSync } from "node:fs";

export type Step = "separate" | "transcribe" | "align" | "translate" | "speak";

/** How much a part was, in units of its step's own work, and the seconds it took. */
type Part = [units: number, seconds: number];

interface Seen {
  /** The first part of a job, which has the model to load as well. */
  first: Part[];
  rest: Part[];
}

export interface History {
  steps: Partial<Record<Step, Seen>>;
  /** Translation units to one second of video, which a prepare needs before the words are known. */
  density: number | null;
}

/** Parts kept of each kind. */
const KEPT = 12;
/** Parts of this job its pace is taken from: something else can start using the computer. */
const RECENT = 4;
/** What is left of a part that is taking longer than expected, as a share of its time so far. */
const OVERRUN = 0.25;
/** A part this many times bigger than any seen isn't guessed at: what a short one took is mostly getting started. */
const REACH = 3;
/** A first part over sooner than this was mostly loading the model, and says nothing about the ones after it. */
const LOADING_S = 30;

export function readHistory(path: string): History {
  try {
    const raw = JSON.parse(readFileSync(path, "utf8")) as Partial<History>;
    return { steps: raw.steps ?? {}, density: raw.density ?? null };
  } catch {
    return { steps: {}, density: null };
  }
}

/** Seconds for a part of `units`, from parts seen before; null when they say nothing about one that size. */
export function guess(seen: readonly Part[], units: number): number | null {
  const parts = seen.filter(([u]) => u > 0);
  if (!parts.length) return null;
  const sizes = parts.map(([u]) => u);
  const most = Math.max(...sizes);
  const sumU = sizes.reduce((a, b) => a + b, 0);
  const sumS = parts.reduce((n, [, s]) => n + s, 0);
  if (most >= 2 * Math.min(...sizes)) {
    // A line through them: what every part costs, and what each unit adds.
    const meanU = sumU / parts.length;
    const meanS = sumS / parts.length;
    const slope =
      parts.reduce((n, [u, s]) => n + (u - meanU) * (s - meanS), 0) / parts.reduce((n, [u]) => n + (u - meanU) ** 2, 0);
    const start = meanS - slope * meanU;
    if (slope > 0 && start >= 0) return units <= REACH * most ? start + slope * units : null;
  }
  return units <= REACH * most ? (sumS / sumU) * units : null;
}

export class Pace {
  /** Units still to do, and how many make a part. */
  private readonly left = new Map<Step, { units: number; part: number }>();
  private readonly own = new Map<Step, Part[]>();
  private step: Step | null = null;
  private since = 0;

  constructor(
    private readonly path: string,
    readonly history: History = readHistory(path),
    private readonly now: () => number = () => performance.now() / 1000,
  ) {}

  /** What a step has to do, and in parts of about what size. Null when it can't be told yet. */
  plan(step: Step, units: number | null, part: number): void {
    this.left.set(step, { units: units ?? NaN, part });
  }

  start(step: Step): void {
    this.step = step;
    this.since = this.now();
  }

  /** A part of the running step is finished. */
  done(units: number): void {
    if (!this.step) return;
    const now = this.now();
    const parts = this.own.get(this.step) ?? [];
    const last = parts.at(-1);
    // Lines that were done in one go are one part.
    if (last && now - this.since < 0.005) last[0] += units;
    else parts.push([units, now - this.since]);
    this.own.set(this.step, parts);
    const plan = this.left.get(this.step);
    if (plan) plan.units = Math.max(0, plan.units - units);
    this.since = now;
  }

  private expect(step: Step, units: number, first: boolean): number | null {
    const own = this.own.get(step) ?? [];
    const seen = this.history.steps[step];
    if (first) return guess(seen?.first ?? [], units) ?? this.expect(step, units, false);
    const long = (parts: readonly Part[] = []) => parts.filter(([, seconds]) => seconds >= LOADING_S);
    return guess(own.slice(1).slice(-RECENT), units) ?? guess(seen?.rest ?? [], units) ?? guess(long(own), units) ?? guess(long(seen?.first), units);
  }

  /** Seconds left, or null. */
  remaining(): number | null {
    let total = 0;
    for (const [step, { units, part }] of this.left) {
      if (units === 0) continue;
      if (Number.isNaN(units)) return null;
      const size = Math.min(part, units);
      const begun = (this.own.get(step)?.length ?? 0) > 0;
      const next = this.expect(step, size, !begun);
      const others = this.expect(step, size, false);
      if (next === null || others === null) return null;
      const spent = step === this.step ? this.now() - this.since : 0;
      // The parts after one that is running late are expected to be as late.
      const late = Math.max(1, spent / next);
      total += Math.max(next - spent, late > 1 ? spent * OVERRUN : 0) + others * late * (units / size - 1);
    }
    return total;
  }

  /** Keep what was measured for the next job. */
  save(): void {
    for (const [step, [first, ...rest]] of this.own) {
      const seen = this.history.steps[step] ?? { first: [], rest: [] };
      this.history.steps[step] = {
        first: [...seen.first, ...(first ? [first] : [])].slice(-KEPT),
        rest: [...seen.rest, ...rest].slice(-KEPT),
      };
    }
    try {
      writeFileSync(this.path, JSON.stringify(this.history), "utf8");
    } catch {
      // An estimate is not worth failing a dub for.
    }
  }
}
