/**
 * The mastering presets, and playback that switches between a master and the
 * sound it was made from.
 */

import { getText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import type { MasterCharacter, MasterLoudness, SoundMastering } from "@/lib/api";
import { ambientTap } from "@/lib/ambient/audio-bus";
import { useOutputStore } from "@/lib/audio-output";

/** A copy of the server's table (`masterPresets` in
 *  `server/src/audio/music-master.ts`); a server test holds the two equal. */
export const MASTER_CHARACTERS: { id: MasterCharacter; label: string }[] = [
  {
    id: "warm",
    get label() {
      return getText(exportText).master.characters.warm;
    },
  },
  {
    id: "balanced",
    get label() {
      return getText(exportText).master.characters.balanced;
    },
  },
  {
    id: "bright",
    get label() {
      return getText(exportText).master.characters.bright;
    },
  },
];

export const MASTER_LOUDNESS: { id: MasterLoudness; label: string; target_lufs: number }[] = [
  {
    id: "low",
    get label() {
      return getText(exportText).master.levels.low;
    },
    target_lufs: -16,
  },
  {
    id: "medium",
    get label() {
      return getText(exportText).master.levels.medium;
    },
    target_lufs: -14,
  },
  {
    id: "high",
    get label() {
      return getText(exportText).master.levels.high;
    },
    target_lufs: -11,
  },
];

export const characterLabel = (id: MasterCharacter) => MASTER_CHARACTERS.find((c) => c.id === id)?.label ?? id;
export const loudnessLabel = (id: MasterLoudness) => MASTER_LOUDNESS.find((l) => l.id === id)?.label ?? id;

/** "−14.0 LUFS", with a real minus sign. */
export const formatLevel = (value: number, unit: string) => `${value.toFixed(1).replace("-", "−")} ${unit}`;

export type CompareSide = "original" | "master";

/** The gain that brings each side to the quieter one's loudness, so the
 *  louder never wins by being louder, and neither is pushed into clipping. */
export function matchedGains(m: Pick<SoundMastering, "lufs" | "source_lufs">): Record<CompareSide, number> {
  const level = Math.min(m.lufs, m.source_lufs);
  const gain = (lufs: number) => 10 ** ((level - lufs) / 20);
  return { original: gain(m.source_lufs), master: gain(m.lufs) };
}

/** Long enough not to click, short enough to sound like a switch. */
const SWITCH_S = 0.012;

/**
 * Both files play at once, started on the same tick of one audio clock, with
 * only one of them audible. Switching moves two gains, so there is no gap and
 * no drift: nothing stops, seeks or loads.
 */
export class ComparePlayer {
  private readonly ctx = new AudioContext();
  private readonly out = this.ctx.createGain();
  private readonly gains: Record<CompareSide, GainNode>;
  private buffers: Record<CompareSide, AudioBuffer> | null = null;
  private loading: Promise<void> | null = null;
  private sources: AudioBufferSourceNode[] = [];
  private startedAt = 0;
  private offset = 0;
  private side: CompareSide = "master";
  private readonly urls: Record<CompareSide, string>;
  private readonly levels: Record<CompareSide, number>;
  private readonly onEnd: () => void;
  playing = false;

  constructor(urls: Record<CompareSide, string>, levels: Record<CompareSide, number>, onEnd: () => void) {
    this.urls = urls;
    this.levels = levels;
    this.onEnd = onEnd;
    this.gains = { original: this.ctx.createGain(), master: this.ctx.createGain() };
    this.gains.original.connect(this.out);
    this.gains.master.connect(this.out);
    this.out.connect(this.ctx.destination);
    const tap = ambientTap(this.ctx);
    if (tap) this.out.connect(tap);
    this.gains.original.gain.value = 0;
    this.gains.master.gain.value = levels.master;
  }

  private load(): Promise<void> {
    const decode = async (url: string) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(getText(exportText).master.loadFailed);
      return this.ctx.decodeAudioData(await res.arrayBuffer());
    };
    this.loading ??= Promise.all([decode(this.urls.original), decode(this.urls.master)]).then(
      ([original, master]) => {
        this.buffers = { original, master };
      },
      (error: unknown) => {
        this.loading = null;
        throw error;
      },
    );
    return this.loading;
  }

  get position(): number {
    if (!this.playing) return this.offset;
    return Math.max(this.offset, this.offset + this.ctx.currentTime - this.startedAt);
  }

  async play(): Promise<void> {
    // The chosen speakers, where the browser can route an AudioContext.
    const ctx = this.ctx as AudioContext & { setSinkId?: (id: string) => Promise<void> };
    await Promise.all([
      this.load(),
      ctx.resume(),
      ctx.setSinkId?.(useOutputStore.getState().sinkId).catch(() => {}),
    ]);
    if (this.ctx.state === "closed") return;
    this.start();
  }

  private start(): void {
    const buffers = this.buffers;
    if (!buffers) return;
    this.halt();
    if (this.offset >= buffers.master.duration - 0.01) this.offset = 0;
    this.startedAt = this.ctx.currentTime + 0.02;
    this.sources = (["original", "master"] as const).map((side) => {
      const source = this.ctx.createBufferSource();
      source.buffer = buffers[side];
      source.connect(this.gains[side]);
      source.start(this.startedAt, this.offset);
      return source;
    });
    this.sources[1].onended = () => {
      this.halt();
      this.offset = 0;
      this.onEnd();
    };
    this.playing = true;
  }

  private halt(): void {
    for (const source of this.sources) {
      source.onended = null;
      source.stop();
      source.disconnect();
    }
    this.sources = [];
    this.playing = false;
  }

  pause(): void {
    this.offset = this.position;
    this.halt();
  }

  seek(seconds: number): void {
    const resume = this.playing;
    this.offset = seconds;
    if (resume) this.start();
  }

  select(side: CompareSide): void {
    if (side === this.side) return;
    this.side = side;
    const now = this.ctx.currentTime;
    for (const s of ["original", "master"] as const) {
      const gain = this.gains[s].gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(gain.value, now);
      gain.linearRampToValueAtTime(s === side ? this.levels[s] : 0, now + SWITCH_S);
    }
  }

  dispose(): void {
    this.halt();
    void this.ctx.close();
  }
}
