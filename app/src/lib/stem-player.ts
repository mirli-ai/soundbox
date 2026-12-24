/**
 * Plays a set of stems as one track.
 *
 * Every stem is decoded up front and started at the same time on one
 * AudioContext, so they are aligned to the sample and cannot drift. A fader,
 * mute or solo only ever moves a gain: the sources keep running underneath, so
 * a stem comes back exactly where the others are, and the move is a short ramp
 * so it does not click.
 */

import { ambientTap } from "@/lib/ambient/audio-bus";

/** Time constant of a gain move: about 40 ms to settle. */
const GAIN_TAU_S = 0.01;
/** Fade at either end of a run, so play, pause and seek do not click. */
const EDGE_S = 0.012;
/** How far ahead a run is scheduled, so no source is asked to start late. */
const LEAD_S = 0.03;

interface Run {
  sources: AudioBufferSourceNode[];
  edge: GainNode[];
  /** Context time at which the run plays `offset`. */
  startedAt: number;
  offset: number;
}

export interface PlayableStem {
  id: string;
  file: string;
}

export class StemPlayer {
  private readonly ctx = new AudioContext();
  private readonly out: GainNode;
  private readonly faders = new Map<string, GainNode>();
  private readonly buffers = new Map<string, AudioBuffer>();
  private loading: Promise<void> | null = null;
  private run: Run | null = null;
  private at = 0;
  private closed = false;

  private readonly stems: readonly PlayableStem[];
  private readonly onEnded: () => void;

  constructor(stems: readonly PlayableStem[], gains: ReadonlyMap<string, number>, onEnded: () => void) {
    this.stems = stems;
    this.onEnded = onEnded;
    this.out = this.ctx.createGain();
    this.out.connect(this.ctx.destination);
    const ambient = ambientTap(this.ctx);
    if (ambient) this.out.connect(ambient);
    for (const stem of stems) {
      const fader = this.ctx.createGain();
      fader.gain.value = gains.get(stem.id) ?? 1;
      fader.connect(this.out);
      this.faders.set(stem.id, fader);
    }
  }

  /** Decode every stem. A failure is forgotten, so pressing play again retries. */
  load(): Promise<void> {
    this.loading ??= Promise.all(
      this.stems.map(async (stem) => {
        const res = await fetch(stem.file);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        this.buffers.set(stem.id, await this.ctx.decodeAudioData(await res.arrayBuffer()));
      }),
    ).then(
      () => undefined,
      (error: unknown) => {
        this.loading = null;
        throw error;
      },
    );
    return this.loading;
  }

  get playing(): boolean {
    return this.run !== null;
  }

  get duration(): number {
    return Math.max(0, ...[...this.buffers.values()].map((b) => b.duration));
  }

  get position(): number {
    if (!this.run) return this.at;
    const t = this.run.offset + Math.max(0, this.ctx.currentTime - this.run.startedAt);
    return Math.min(t, this.duration);
  }

  /** Call from a click: an AudioContext may only start inside one. */
  resume(): void {
    void this.ctx.resume();
  }

  async setSink(sinkId: string): Promise<void> {
    const ctx = this.ctx as AudioContext & { setSinkId?: (id: string) => Promise<void> };
    // A saved speaker that has been unplugged leaves the current output.
    await ctx.setSinkId?.(sinkId).catch(() => {});
  }

  setGains(gains: ReadonlyMap<string, number>): void {
    for (const [id, gain] of gains) {
      this.faders.get(id)?.gain.setTargetAtTime(gain, this.ctx.currentTime, GAIN_TAU_S);
    }
  }

  play(): void {
    if (this.closed || this.run) return;
    this.resume();
    if (this.at >= this.duration) this.at = 0;
    this.start(this.at);
  }

  pause(): void {
    if (!this.run) return;
    this.at = this.position;
    this.stopRun();
  }

  seek(t: number): void {
    const to = Math.max(0, this.buffers.size ? Math.min(t, this.duration) : t);
    if (this.run) {
      this.stopRun();
      this.start(to);
    } else {
      this.at = to;
    }
  }

  close(): void {
    this.closed = true;
    this.stopRun();
    void this.ctx.close();
  }

  private start(offset: number): void {
    const startedAt = this.ctx.currentTime + LEAD_S;
    const run: Run = { sources: [], edge: [], startedAt, offset };
    let last: { source: AudioBufferSourceNode; duration: number } | null = null;
    for (const [id, buffer] of this.buffers) {
      if (offset >= buffer.duration) continue;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const edge = this.ctx.createGain();
      // The top of the track plays as written; only a start inside it fades.
      if (offset > 0) {
        edge.gain.setValueAtTime(0, startedAt);
        edge.gain.linearRampToValueAtTime(1, startedAt + EDGE_S);
      }
      source.connect(edge).connect(this.faders.get(id)!);
      source.start(startedAt, offset);
      run.sources.push(source);
      run.edge.push(edge);
      if (!last || buffer.duration > last.duration) last = { source, duration: buffer.duration };
    }
    this.run = run;
    const finish = (): void => {
      if (this.run !== run) return; // stopped or moved by hand
      this.run = null;
      this.at = 0;
      this.onEnded();
    };
    if (last) last.source.onended = finish;
    else finish();
  }

  private stopRun(): void {
    const run = this.run;
    if (!run) return;
    this.run = null;
    const now = this.ctx.currentTime;
    for (const edge of run.edge) edge.gain.setTargetAtTime(0, now, EDGE_S / 4);
    for (const source of run.sources) source.stop(now + EDGE_S * 2);
  }
}
