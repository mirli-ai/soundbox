/**
 * Read a line that has performance tags in it: each stretch of words is its
 * own run of the model, and a pause is silence put between them. A line with
 * nothing to split goes to the model exactly as it always did.
 */

import { randomInt } from "node:crypto";

import * as dsp from "../audio/dsp.js";
import { modelFaults } from "../audio/qa.js";
import { CancelledJob } from "../errors.js";
import type { GenerationModel, SpeakOptions, StreamChunk } from "../models/types.js";
import { hasWords, type SpeechPlan } from "./tags.js";
import type { SpokenPartTime } from "./words.js";

const silence = (channels: number, seconds: number, rate: number): dsp.Audio =>
  Array.from({ length: channels }, () => new Float32Array(Math.round(seconds * rate)));

/** The same voice in every part: a model with no voice to copy can pick another
 *  speaker for each run, unless they share a seed. */
const oneSeed = <T extends SpeakOptions>(plan: SpeechPlan, options: T): T =>
  plan.pieces.length > 1 && options.seed == null ? { ...options, seed: randomInt(2 ** 31 - 1) } : options;

/** Silence a plan asks for. */
export const pausedS = (plan: SpeechPlan): number => plan.pieces.reduce((s, p) => s + ("pause_s" in p ? p.pause_s : 0), 0);

/** A read, and for one in parts what the joined audio would hide. */
export interface Spoken {
  audio: dsp.Audio;
  sampleRate: number;
  /** Faults in any part of it: a silent part looks like a pause. */
  faults?: string[];
  /** Silence that was asked for. */
  paused_s?: number;
  /** What was said, and where in the audio it is. */
  parts?: SpokenPartTime[];
}

export async function speakPlan(
  model: GenerationModel,
  plan: SpeechPlan,
  options: SpeakOptions,
  between?: () => void,
): Promise<Spoken> {
  const only = plan.pieces.length === 1 ? plan.pieces[0]! : null;
  if (only && "text" in only) {
    const clip = await model.speak(only.text, options);
    return { ...clip, parts: [{ text: only.text, start_s: 0, end_s: dsp.frameCount(clip.audio) / clip.sampleRate }] };
  }

  if (!hasWords(plan)) {
    const { sample_rate, channels } = model.describe();
    const paused_s = pausedS(plan);
    return { audio: silence(channels, paused_s, sample_rate), sampleRate: sample_rate, faults: [], paused_s };
  }
  const shared = oneSeed(plan, options);
  const total = plan.pieces.filter((p) => "text" in p).length;
  const clips = new Map<number, dsp.Audio>();
  const faults = new Set<string>();
  let rate = 0;
  let done = 0;
  for (const [i, p] of plan.pieces.entries()) {
    if (!("text" in p)) continue;
    between?.();
    const base = done / total;
    const progress = options.progress;
    const clip = await model.speak(p.text, {
      ...shared,
      // The job travels on the function, for the runtime to cancel by.
      progress: progress
        ? Object.assign((f: number, message: string) => progress(base + f / total, message), { handle: progress.handle })
        : undefined,
    });
    for (const fault of modelFaults(clip.audio, clip.sampleRate)) faults.add(fault);
    if (!rate) rate = clip.sampleRate;
    const audio = clip.sampleRate === rate ? clip.audio : dsp.resampleAudio(clip.audio, clip.sampleRate, rate);
    // The model's own silence at the edges would make every pause longer than asked.
    clips.set(i, dsp.trimSilence(audio, rate));
    done++;
  }
  const channels = Math.max(...[...clips.values()].map((c) => c.length));
  const joined: dsp.Audio[] = [];
  const parts: SpokenPartTime[] = [];
  const at = () => joined.reduce((n, a) => n + dsp.frameCount(a), 0) / rate;
  plan.pieces.forEach((p, i) => {
    if ("pause_s" in p) {
      joined.push(silence(channels, p.pause_s, rate));
      return;
    }
    const start_s = at();
    joined.push(clips.get(i)!);
    parts.push({ text: p.text, start_s, end_s: at() });
  });
  return {
    audio: dsp.concatAudio(joined, rate),
    sampleRate: rate,
    faults: [...faults],
    paused_s: pausedS(plan),
    parts,
  };
}

/** The same for a streamed read: one stretch after another, silence as chunks. */
export async function* streamPlan(
  model: GenerationModel & { speakStream: NonNullable<GenerationModel["speakStream"]> },
  plan: SpeechPlan,
  options: SpeakOptions & { signal: AbortSignal },
): AsyncGenerator<StreamChunk> {
  let format: { channels: number; sampleRate: number } | null = null;
  let owed = 0;
  let ttftMs: number | null = null;
  const shared = oneSeed(plan, options);
  if (!hasWords(plan)) {
    const { sample_rate, channels } = model.describe();
    yield { kind: "audio", audio: silence(channels, pausedS(plan), sample_rate), sampleRate: sample_rate };
    yield { kind: "done", ttftMs };
    return;
  }
  for (const p of plan.pieces) {
    if (options.signal.aborted) throw new CancelledJob();
    if ("pause_s" in p) {
      // The format is only known once the model has spoken.
      if (format) yield { kind: "audio", audio: silence(format.channels, p.pause_s, format.sampleRate), sampleRate: format.sampleRate };
      else owed += p.pause_s;
      continue;
    }
    for await (const chunk of model.speakStream(p.text, shared)) {
      if (chunk.kind === "done") {
        ttftMs ??= chunk.ttftMs;
        continue;
      }
      if (!format) {
        format = { channels: chunk.audio.length, sampleRate: chunk.sampleRate };
        if (owed) yield { kind: "audio", audio: silence(format.channels, owed, format.sampleRate), sampleRate: format.sampleRate };
      }
      yield chunk;
    }
  }
  yield { kind: "done", ttftMs };
}
