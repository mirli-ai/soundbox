/**
 * What a sing-along track asks of you: its sung melody, and when each lyric
 * line comes.
 *
 * The booth separates the track's lead vocal once (`/api/separate`, kept to
 * the vocals stem and remembered per track in this browser), then reads that
 * vocal in the browser:
 *
 * - **The melody** is the vocal's pitch every 25 ms (lib/pitch.ts, the same
 *   detector the booth uses on you), moved by whole octaves so it sits in your
 *   range. Octaves only, so it still fits the track.
 * - **The phrases** are where it is sung, gaps under half a second joined.
 *   Lyric lines are spread over the sung time only, in order, so a line
 *   lands on singing rather than on the intro or a solo. That is an estimate,
 *   not a forced alignment: close on most pop, loose where a line is
 *   stretched or repeated.
 */

import { getText } from "@/i18n/app";
import { singingText } from "@/i18n/en/app/singing";
import { fmt } from "@/i18n/format";
import { api, type Sound } from "@/lib/api";
import { detectPitch, hzToMidi } from "@/lib/pitch";

export interface AlongGuide {
  /** One reading every HOP seconds of track time; null where nothing is sung. */
  contour: (number | null)[];
  hop: number;
  /** Semitones added to the contour to land it in your range. */
  shift: number;
  /** Where the vocal is sung, in track seconds. */
  phrases: { t0: number; t1: number }[];
  /** Track seconds at which sung line i starts (same order as the lyrics). */
  lineStarts: number[];
}

const HOP = 0.025;
const SR = 16000;
const FRAME = 1024;

function cacheKey(soundId: string) {
  return `mirli.along-vocal.${soundId}`;
}

/** The track's separated vocal, separating it the first time. */
async function vocalOf(sound: Sound, onStatus: (s: string) => void): Promise<Sound> {
  try {
    const cached = localStorage.getItem(cacheKey(sound.id));
    if (cached) return await api.getSound(cached);
  } catch {
    /* not cached, or the stem was deleted: separate again */
  }
  const models = await api.listModels();
  const sep = models.find((m) => m.task === "sep" && m.status === "installed");
  if (!sep) throw new Error(getText(singingText).along.noSeparator);
  onStatus(getText(singingText).along.pulling);
  const ref = await api.separateSound(sep.id, sound.id, { keep: ["vocals"], rest: "discard" });
  for (;;) {
    await new Promise((r) => setTimeout(r, 1500));
    const job = await api.getJob(ref.job_id);
    if (job.status === "done") {
      const id = job.result?.sounds?.[0];
      if (!id) throw new Error(getText(singingText).along.noVocal);
      try {
        localStorage.setItem(cacheKey(sound.id), id);
      } catch {
        /* separated again next time */
      }
      return api.getSound(id);
    }
    if (job.status === "error" || job.status === "cancelled") throw new Error(job.error ?? getText(singingText).along.separationFailed);
    onStatus(fmt(getText(singingText).along.pullingPercent, { percent: Math.round((job.progress ?? 0) * 100) }));
  }
}

const memo = new Map<string, Promise<AlongGuide>>();

export function alongGuide(
  sound: Sound,
  lineCount: number,
  low: number,
  high: number,
  onStatus: (s: string) => void,
): Promise<AlongGuide> {
  const key = `${sound.id}:${lineCount}:${low}:${high}`;
  let hit = memo.get(key);
  if (!hit) {
    hit = build(sound, lineCount, low, high, onStatus);
    hit.catch(() => memo.delete(key));
    memo.set(key, hit);
  }
  return hit;
}

async function build(
  sound: Sound,
  lineCount: number,
  low: number,
  high: number,
  onStatus: (s: string) => void,
): Promise<AlongGuide> {
  const vocal = await vocalOf(sound, onStatus);
  onStatus(getText(singingText).along.reading);
  const buf = await fetch(vocal.file).then((r) => r.arrayBuffer());
  const audio = await new OfflineAudioContext(1, 1, SR).decodeAudioData(buf);
  const x = new Float32Array(audio.length);
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const d = audio.getChannelData(c);
    for (let i = 0; i < x.length; i++) x[i]! += d[i]! / audio.numberOfChannels;
  }
  const hop = Math.round(HOP * audio.sampleRate);
  const contour: (number | null)[] = [];
  for (let start = 0, n = 0; start + FRAME <= x.length; start += hop, n++) {
    const hz = detectPitch(x.subarray(start, start + FRAME), audio.sampleRate);
    contour.push(hz === null ? null : hzToMidi(hz));
    // Let the page breathe: a three-minute song is about 7,000 frames.
    if (n % 400 === 399) await new Promise((r) => setTimeout(r, 0));
  }

  // Into your range, by whole octaves.
  const sung = contour.filter((m): m is number => m !== null).sort((a, b) => a - b);
  const median = sung.length ? sung[sung.length >> 1]! : (low + high) / 2;
  const shift = 12 * Math.round(((low + high) / 2 - median) / 12);

  // Phrases: sung runs, short gaps joined, crumbs dropped.
  const phrases: { t0: number; t1: number }[] = [];
  let open: number | null = null;
  let lastSung = -Infinity;
  contour.forEach((m, i) => {
    const t = i * HOP;
    if (m === null) return;
    if (open === null) open = t;
    else if (t - lastSung > 0.5) {
      phrases.push({ t0: open, t1: lastSung + HOP });
      open = t;
    }
    lastSung = t;
  });
  if (open !== null) phrases.push({ t0: open, t1: lastSung + HOP });
  const kept = phrases.filter((p) => p.t1 - p.t0 >= 0.4);

  // Lines over sung time only: line i starts where i/n of the singing is done.
  const total = kept.reduce((s, p) => s + (p.t1 - p.t0), 0);
  const lineStarts: number[] = [];
  for (let i = 0; i < lineCount; i++) {
    let want = (i / lineCount) * total;
    let at = kept[0]?.t0 ?? 0;
    for (const p of kept) {
      const len = p.t1 - p.t0;
      if (want <= len) {
        at = p.t0 + want;
        break;
      }
      want -= len;
    }
    lineStarts.push(at);
  }

  return { contour, hop: HOP, shift, phrases: kept, lineStarts };
}

/** Which sung line is current at track time `t`: -1 before the first. */
export function lineAtTime(starts: number[], t: number): number {
  let i = -1;
  while (i + 1 < starts.length && starts[i + 1]! <= t) i++;
  return i;
}
