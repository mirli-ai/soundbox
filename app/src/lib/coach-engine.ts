/**
 * The recording coach's audio: the mic, live pitch, guide tones, and taking
 * one take.
 *
 * A plain class, not React state: pitch is read sixty times a second and
 * drawn straight onto a canvas from `live`, which would be sixty renders a
 * second through React. The page subscribes for the coarse changes only
 * (mic on, a take finishing).
 *
 * The mic is opened with echo cancellation, noise suppression and automatic
 * gain all off. Each of them reshapes a sung voice (AGC pumps a held note,
 * suppression eats breath and sibilants), and the model would learn the
 * processing as part of the voice.
 */

import { getText } from "@/i18n/app";
import { singingText } from "@/i18n/en/app/singing";
import { fmt } from "@/i18n/format";
import { detectPitch, hzToMidi } from "@/lib/pitch";
import { midiToHz, type CoachPath, type CoachStep, type TakeStats } from "@/lib/vocal-coach";
// Served as a file: the desktop app's script-src 'self' CSP refuses inlined workers.
import captureWorklet from "@/lib/worklets/coach-capture-worklet.js?url&no-inline";

/** A target drawn on the roll, in AudioContext seconds. */
export type Segment =
  | { kind: "guide" | "sing"; glide: true; pts: { t: number; m: number }[] }
  | { kind: "guide" | "sing"; glide?: false; t0: number; t1: number; m: number };

export interface Banner {
  label: string;
  sing?: boolean;
}

export interface RecordedTake {
  data: Float32Array;
  sampleRate: number;
  stats: TakeStats;
}

/** What the roll and the meter read every frame. */
export interface Live {
  history: { t: number; m: number | null }[];
  targets: Segment[];
  banner: ((now: number) => Banner | null) | null;
  /** Sample peak of the last frame, and the held peak over 1.5 s. */
  peak: number;
  peakHold: number;
  note: number | null;
  now: number;
}

/** How far back the roll's trace reaches. */
const HISTORY_S = 8;
const FRAME = 2048;

const wait = (sec: number) => new Promise<void>((r) => setTimeout(r, Math.max(0, sec * 1000)));

export class CoachEngine {
  live: Live = { history: [], targets: [], banner: null, peak: 0, peakHold: 0, note: null, now: 0 };
  /** Set while "Find it" listens for a held note. */
  private finding: number[] | null = null;
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private src: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private rec: AudioWorkletNode | null = null;
  private chunks: Float32Array[] = [];
  private onFlushed: (() => void) | null = null;
  private capturing = false;
  private stats: { voiced: number; notes: Record<number, number> } | null = null;
  private raf = 0;
  private lastT = 0;
  private peakAt = 0;
  private frame = new Float32Array(FRAME);
  private playing: AudioScheduledSourceNode[] = [];
  private media: HTMLAudioElement | null = null;
  private stopFree: (() => void) | null = null;
  private running = false;
  private listeners = new Set<() => void>();

  get micOn(): boolean {
    return this.stream !== null;
  }

  get busy(): boolean {
    return this.running;
  }

  /** The sing-along track's melody, as glides in track seconds. */
  private along: { t: number; m: number }[][] | null = null;

  /**
   * Give the roll the sing-along track's melody (lib/along-guide.ts). From
   * then on, whenever the track plays here, its line scrolls on the roll in
   * time with it: grey while you listen, green while you record.
   */
  setAlong(guide: { contour: (number | null)[]; hop: number; shift: number } | null): void {
    if (!guide) {
      this.along = null;
      return;
    }
    const runs: { t: number; m: number }[][] = [];
    let run: { t: number; m: number }[] = [];
    guide.contour.forEach((m, i) => {
      const prev = run[run.length - 1];
      if (m === null || (prev && Math.abs(m + guide.shift - prev.m) > 3)) {
        if (run.length > 3) runs.push(run);
        run = [];
      }
      if (m !== null) run.push({ t: i * guide.hop, m: m + guide.shift });
    });
    if (run.length > 3) runs.push(run);
    this.along = runs;
  }

  private showAlong(offset: number, kind: "guide" | "sing"): void {
    if (!this.along) return;
    this.live.targets = this.along.map((pts) => ({ kind, glide: true as const, pts: pts.map((p) => ({ t: p.t + offset, m: p.m })) }));
  }

  /** Where the sing-along track is, in its own seconds, while it plays. */
  get trackTime(): number | null {
    return this.media && !this.media.paused ? this.media.currentTime : null;
  }

  /** Line the melody up with the track each time it (re)starts playing. */
  private followTrack(media: HTMLAudioElement, kind: "guide" | "sing"): void {
    const sync = () => {
      if (this.ctx) this.showAlong(this.ctx.currentTime - media.currentTime, kind);
    };
    media.addEventListener("playing", sync);
    media.addEventListener("seeked", sync);
  }

  /** Playing the exercise or the track to you, before you record. */
  get auditioning(): boolean {
    return this.auditionEnd !== null;
  }

  private auditionEnd: (() => void) | null = null;
  private auditionTimer = 0;

  /**
   * Hear what you are about to sing, without recording: the guide line on
   * the roll with its tone, or the sing-along track. Works before the mic is
   * on, so you can get ready first.
   */
  async audition(step: CoachStep, backingUrl: string | null): Promise<void> {
    if (this.running) return;
    this.stopAudition();
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: "interactive" });
      await this.ctx.audioWorklet.addModule(captureWorklet);
    }
    const ctx = this.ctx;
    await ctx.resume();
    const done = () => {
      window.clearTimeout(this.auditionTimer);
      if (!this.auditionEnd) return;
      this.auditionEnd = null;
      this.live.banner = null;
      this.emit();
    };
    this.auditionEnd = done;
    if (step.path) {
      const t0 = ctx.currentTime + 0.4;
      this.playPath(step.path, t0, 0.22);
      this.live.targets = segmentsFor(step.path, t0, "guide");
      this.live.banner = (now) => (now < t0 + step.path!.d ? { label: getText(singingText).banner.listen } : null);
      this.auditionTimer = window.setTimeout(done, (step.path.d + 0.8) * 1000);
    } else if (backingUrl) {
      this.media = new Audio(backingUrl);
      this.media.volume = 0.8;
      this.media.onended = done;
      this.followTrack(this.media, "guide");
      void this.media.play().catch(done);
    } else {
      done();
      return;
    }
    this.emit();
  }

  stopAudition(): void {
    if (!this.auditionEnd) return;
    const end = this.auditionEnd;
    this.stopAll();
    end();
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }

  async startMic(deviceId?: string): Promise<void> {
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: "interactive" });
      await this.ctx.audioWorklet.addModule(captureWorklet);
    }
    const ctx = this.ctx;
    await ctx.resume();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.src?.disconnect();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: deviceId ? { exact: deviceId } : undefined,
        channelCount: 1,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    this.src = ctx.createMediaStreamSource(this.stream);
    if (!this.analyser || !this.rec) {
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = FRAME;
      this.rec = new AudioWorkletNode(ctx, "coach-capture", { channelCount: 1, channelCountMode: "explicit" });
      this.rec.port.onmessage = (e: MessageEvent<Float32Array | string>) => {
        if (e.data === "flushed") {
          this.onFlushed?.();
          this.onFlushed = null;
        } else if (e.data instanceof Float32Array) {
          this.chunks.push(e.data);
        }
      };
      // Pulled by a silent sink, so the graph runs without the mic reaching
      // the speakers.
      const sink = ctx.createGain();
      sink.gain.value = 0;
      this.analyser.connect(sink);
      this.rec.connect(sink);
      sink.connect(ctx.destination);
    }
    this.src.connect(this.analyser);
    this.src.connect(this.rec);
    if (!this.raf) this.raf = requestAnimationFrame(this.loop);
    this.emit();
  }

  /** The mic in use, for the device picker. */
  get deviceId(): string | null {
    return this.stream?.getAudioTracks()[0]?.getSettings().deviceId ?? null;
  }

  close(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.stopAll();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    void this.ctx?.close();
    this.ctx = null;
    this.analyser = null;
    this.rec = null;
  }

  private loop = (): void => {
    this.raf = requestAnimationFrame(this.loop);
    const ctx = this.ctx;
    if (!ctx || !this.analyser) return;
    this.analyser.getFloatTimeDomainData(this.frame);
    const now = ctx.currentTime;
    let peak = 0;
    for (let i = 0; i < this.frame.length; i++) peak = Math.max(peak, Math.abs(this.frame[i]!));
    const hz = detectPitch(this.frame, ctx.sampleRate);
    const m = hz === null ? null : hzToMidi(hz);
    const dt = Math.min(0.1, now - (this.lastT || now));
    this.lastT = now;
    if (peak >= this.live.peakHold || now - this.peakAt > 1.5) {
      this.live.peakHold = peak;
      this.peakAt = now;
    }
    this.live.peak = peak;
    this.live.note = m;
    this.live.now = now;
    if (m !== null && this.capturing && this.stats) {
      this.stats.voiced += dt;
      const n = Math.round(m);
      this.stats.notes[n] = (this.stats.notes[n] ?? 0) + dt;
    }
    if (m !== null && this.finding) this.finding.push(m);
    const h = this.live.history;
    h.push({ t: now, m });
    while (h.length && h[0]!.t < now - HISTORY_S) h.shift();
  };

  /** Seconds on the context's clock, for the roll when the mic is off. */
  now(): number {
    return this.ctx?.currentTime ?? performance.now() / 1000;
  }

  /** Show what a step asks for, drifting in from the right. */
  preview(step: CoachStep | null): void {
    if (this.running) return;
    this.live.targets = step?.path ? segmentsFor(step.path, this.now() + 1.5, "guide") : [];
    if (!step?.path && step?.along) this.showAlong(this.now() + 1.5, "guide");
  }

  /** Listen for a held note for three seconds; its median, or null. */
  async find(onCount: (n: number) => void): Promise<number | null> {
    if (!this.ctx || this.running) return null;
    this.finding = [];
    for (let s = 3; s > 0; s--) {
      onCount(s);
      await wait(1);
    }
    const vals = this.finding.sort((a, b) => a - b);
    this.finding = null;
    return vals.length < 20 ? null : Math.round(vals[vals.length >> 1]!);
  }

  private setCapture(on: boolean): void {
    this.capturing = on;
    this.rec?.port.postMessage(on);
  }

  private flush(): Promise<void> {
    return new Promise((r) => {
      this.onFlushed = r;
      this.rec?.port.postMessage("flush");
    });
  }

  private at(t: number): Promise<void> {
    return wait(t - (this.ctx?.currentTime ?? 0));
  }

  private tick(at: number, f = 1400): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.25, at + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.08);
    o.connect(g).connect(ctx.destination);
    o.start(at);
    o.stop(at + 0.1);
    this.playing.push(o);
  }

  /** A soft triangle tone along a path: the guide to sing back. */
  private playPath(path: CoachPath, at: number, vol: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = "triangle";
    lp.type = "lowpass";
    lp.frequency.value = 2200;
    g.gain.setValueAtTime(0, at);
    osc.connect(lp).connect(g).connect(ctx.destination);
    if (path.kind === "glide") {
      osc.frequency.setValueAtTime(midiToHz(path.pts[0]!.m), at);
      for (const p of path.pts.slice(1)) osc.frequency.exponentialRampToValueAtTime(midiToHz(p.m), at + p.t);
      g.gain.linearRampToValueAtTime(vol, at + 0.06);
      g.gain.setValueAtTime(vol, at + path.d - 0.1);
      g.gain.linearRampToValueAtTime(0, at + path.d);
    } else {
      for (const n of path.notes) {
        const s = at + n.t;
        osc.frequency.setValueAtTime(midiToHz(n.m), s);
        g.gain.setValueAtTime(0, s);
        g.gain.linearRampToValueAtTime(vol, s + 0.03);
        g.gain.setValueAtTime(vol * 0.85, s + n.d - 0.06);
        g.gain.linearRampToValueAtTime(0, s + n.d - 0.01);
      }
    }
    osc.start(at);
    osc.stop(at + path.d + 0.05);
    this.playing.push(osc);
  }

  private stopAll(): void {
    for (const s of this.playing) {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    }
    this.playing = [];
    this.media?.pause();
    this.media = null;
  }

  /**
   * Record one take of `step`. Guided steps play the line and capture you
   * singing it (with headphones, at the same time; without, after, so the
   * guide never lands in the take). Free steps run until `stop()`. A
   * sing-along plays `backingUrl` underneath.
   */
  async record(step: CoachStep, opts: { phones: boolean; backingUrl?: string | null }): Promise<RecordedTake | null> {
    const ctx = this.ctx;
    if (!ctx || this.running) return null;
    this.stopAudition();
    this.running = true;
    this.chunks = [];
    this.stats = { voiced: 0, notes: {} };
    this.emit();
    try {
      if (step.path) await this.runGuided(step, opts.phones);
      else await this.runFree(opts.backingUrl ?? null);
    } finally {
      this.setCapture(false);
      this.stopAll();
      await this.flush();
      this.live.banner = null;
      this.running = false;
    }
    const n = this.chunks.reduce((s, c) => s + c.length, 0);
    const data = new Float32Array(n);
    let o = 0;
    let peak = 0;
    for (const c of this.chunks) {
      data.set(c, o);
      o += c.length;
      for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i]!));
    }
    this.chunks = [];
    const stats: TakeStats = {
      seconds: n / ctx.sampleRate,
      voiced: this.stats.voiced,
      notes: this.stats.notes,
      peak,
    };
    this.stats = null;
    this.emit();
    return { data, sampleRate: ctx.sampleRate, stats };
  }

  /** End a free take, or abandon a guided one. */
  stop(): void {
    if (this.stopFree) this.stopFree();
    else if (this.running) {
      this.stopAll();
      this.abort?.();
    }
  }

  private abort: (() => void) | null = null;

  private async runGuided(step: CoachStep, phones: boolean): Promise<void> {
    const ctx = this.ctx!;
    const path = step.path!;
    const t0 = ctx.currentTime + 1.3;
    this.tick(ctx.currentTime + 0.15);
    this.tick(ctx.currentTime + 0.7);
    const guide = step.guide && !phones ? step.guide : path;
    let singAt: number;
    if (phones) {
      singAt = t0;
      this.playPath(path, t0, 0.12);
      this.live.targets = segmentsFor(path, t0, "sing");
    } else {
      this.playPath(guide, t0, 0.22);
      singAt = t0 + guide.d + 0.9;
      this.live.targets = [...segmentsFor(guide, t0, "guide"), ...segmentsFor(path, singAt, "sing")];
    }
    const end = singAt + path.d;
    this.live.banner = (now) => {
      const t = getText(singingText).banner;
      return now < t0
        ? { label: t.getReady }
        : !phones && now < singAt
          ? { label: now < t0 + guide.d ? t.listen : t.yourTurn }
          : now < end
            ? { label: t.sing, sing: true }
            : { label: t.done };
    };
    const aborted = new Promise<void>((r) => (this.abort = r));
    await Promise.race([this.at(singAt - 0.15), aborted]);
    this.setCapture(true);
    await Promise.race([this.at(end + 0.45), aborted]);
    this.abort = null;
  }

  private async runFree(backingUrl: string | null): Promise<void> {
    const ctx = this.ctx!;
    this.tick(ctx.currentTime + 0.1);
    this.tick(ctx.currentTime + 0.6);
    const start = ctx.currentTime + 1.1;
    this.live.targets = [];
    this.live.banner = (now) => {
      const t = getText(singingText).banner;
      return now < start ? { label: t.getReady } : { label: fmt(t.recording, { time: clock(now - start) }), sing: true };
    };
    const stopped = new Promise<void>((r) => (this.stopFree = r));
    await this.at(start);
    if (backingUrl) {
      // An <audio> element rather than a decoded buffer: a five-minute song
      // decoded is 100 MB of floats, and it only has to play.
      this.media = new Audio(backingUrl);
      this.media.volume = 0.7;
      this.followTrack(this.media, "sing");
      this.media.onended = () => this.stopFree?.();
      void this.media.play().catch(() => {});
    }
    this.setCapture(true);
    // Four minutes is the longest take worth keeping in one file.
    await Promise.race([stopped, wait(240)]);
    this.stopFree = null;
  }

  private listening: AudioBufferSourceNode | null = null;

  listen(take: RecordedTake, onEnd?: () => void): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.listening?.stop();
    const buf = ctx.createBuffer(1, take.data.length, take.sampleRate);
    buf.copyToChannel(take.data as Float32Array<ArrayBuffer>, 0);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.connect(ctx.destination);
    s.onended = () => onEnd?.();
    s.start();
    this.listening = s;
  }

  stopListening(): void {
    try {
      this.listening?.stop();
    } catch {
      /* already done */
    }
    this.listening = null;
  }
}

export function segmentsFor(path: CoachPath, at: number, kind: "guide" | "sing"): Segment[] {
  if (path.kind === "glide") return [{ kind, glide: true, pts: path.pts.map((p) => ({ t: at + p.t, m: p.m })) }];
  return path.notes.map((n) => ({ kind, t0: at + n.t, t1: at + n.t + n.d, m: n.m }));
}

export function clock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// A booth holds one engine for its whole life, so a hot update would leave it
// running the old class (new methods missing, old behaviour kept). Reload the
// page instead when this file changes in development.
if (import.meta.hot) import.meta.hot.accept(() => window.location.reload());
