/**
 * Designing a voice: a written description in, a few spoken takes out, and the
 * one you like saved as an ordinary clone with the take as its reference clip.
 *
 * How each family takes the description, as its own documentation says:
 *
 * - VoxCPM2 reads it from the text: "Put the voice description in parentheses
 *   at the start of `text`". https://huggingface.co/openbmb/VoxCPM2
 * - Qwen3 TTS VoiceDesign takes an `instruct` option.
 *   https://github.com/QwenLM/Qwen3-TTS#voice-design
 *   https://github.com/0xShug0/audio.cpp/blob/main/docs/models/qwen3_tts.md
 * - Irodori TTS (600M v3 VoiceDesign, v4 Small) takes a caption. audio.cpp
 *   calls the option `instruct` from v0.9 and `instruction` before that; every
 *   version also accepts `caption`, so the catalogue uses that name.
 *   https://github.com/0xShug0/audio.cpp/blob/main/docs/models/irodori_tts.md
 *
 * audio.cpp's `vdes` task needs no driving of its own: for all three, `tts` and
 * `vdes` enter the same synthesis code.
 */

import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import * as dsp from "../audio/dsp.js";
import { ModelError } from "../errors.js";
import type { VoiceDesignTake } from "../schemas.js";

/** What the takes say when the caller gives no line: long enough to clone
 *  from, with a statement, a question and a list to hear the voice move. */
export const DEFAULT_SAMPLE_TEXT =
  "It rained all morning, so we stayed in and told stories. Do you remember the one about the lighthouse? " +
  "There was a lamp, a boat, and a very patient dog.";

/** How long an unsaved take is kept after it was last played. */
export const TAKE_TTL_MS = 60 * 60 * 1000;
/** Unsaved takes kept at once; the oldest goes first. */
export const MAX_TAKES = 30;
const SWEEP_MS = 10 * 60 * 1000;

/** The text and request options that ask a model for a described voice. */
export function designRequest(
  option: string | null,
  description: string,
  text: string,
): { text: string; requestOptions: Record<string, string> } {
  const oneLine = description.replace(/\s+/g, " ").trim();
  // A bracket inside the description would end it early, and the rest would
  // be read aloud.
  const wanted =
    option === null
      ? oneLine.replace(/\s*[()（）]\s*/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim()
      : oneLine;
  if (!/[\p{L}\p{N}]/u.test(wanted)) throw new ModelError("Describe the voice in words.");
  return option === null
    ? { text: `(${wanted})${text}`, requestOptions: {} }
    : { text, requestOptions: { [option]: wanted } };
}

interface StoredTake extends VoiceDesignTake {
  path: string;
  expires_at: number;
}

/**
 * Takes nobody has saved yet. They live in the cache folder, never in the
 * library, and go when they are saved, dismissed, too old or the server
 * restarts.
 */
export class DesignTakes {
  private readonly takes = new Map<string, StoredTake>();
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly dir: () => string,
    private readonly now: () => number = Date.now,
  ) {}

  /** Write a take's clip and remember it. */
  add(take: VoiceDesignTake, clip: { audio: dsp.Audio; sampleRate: number }): void {
    const dir = this.dir();
    mkdirSync(dir, { recursive: true });
    const path = join(dir, `${take.id}.wav`);
    dsp.writeWav(path, clip.audio, clip.sampleRate);
    this.takes.set(take.id, { ...take, path, expires_at: this.now() + TAKE_TTL_MS });
    this.sweep();
    this.timer ??= setInterval(() => this.sweep(), SWEEP_MS).unref();
  }

  get(id: string): StoredTake | null {
    this.sweep();
    const take = this.takes.get(id);
    if (!take) return null;
    take.expires_at = this.now() + TAKE_TTL_MS;
    return take;
  }

  delete(id: string): boolean {
    const take = this.takes.get(id);
    if (!take) return false;
    this.takes.delete(id);
    try {
      rmSync(take.path, { force: true });
    } catch {
      // Still being played on Windows; `clear` empties the folder next start.
    }
    return true;
  }

  sweep(): void {
    const t = this.now();
    for (const take of [...this.takes.values()]) if (take.expires_at <= t) this.delete(take.id);
  }

  /** Drop the oldest over the limit. Once a run is done, so one that fails or
   *  is cancelled has not cost the takes already on the page. */
  trim(): void {
    for (const id of [...this.takes.keys()].slice(0, Math.max(0, this.takes.size - MAX_TAKES))) this.delete(id);
  }

  /** Forget every take and empty the folder, files from an earlier run included. */
  clear(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.takes.clear();
    try {
      rmSync(this.dir(), { recursive: true, force: true });
    } catch {
      // A file still open; the next start gets it.
    }
  }
}
