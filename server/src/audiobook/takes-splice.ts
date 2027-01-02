/**
 * Audiobooks: regenerate a selection inside a voiced paragraph.
 *
 * No installed model returns word timings (the ASR path returns text only),
 * so the selection's place in the audio is estimated: characters map to time
 * across the voiced region, and each cut is then snapped to the nearest real
 * pause. A cut only happens in silence. If either edge of the selection has no
 * pause near it (common mid-sentence, where words run together), the words
 * plan is reported as unreliable and widened to the sentence, whose edges
 * almost always fall on a pause. If even that fails, the whole paragraph is
 * regenerated. The caller reports which plan ran and why.
 *
 * Pure: arrays in, arrays out, tested with synthetic tone-and-silence audio.
 */

import type { Audio } from "../audio/dsp.js";
import { parseTags } from "../speech/tags.js";

export interface CharRange {
  start: number;
  end: number;
}

export type SpliceMode = "words" | "sentence" | "paragraph";

export interface SplicePlan {
  mode: SpliceMode;
  /** Text range to re-voice (expanded to whole words or the sentence). */
  start: number;
  end: number;
  /** Cut points in the existing audio, seconds. Null in paragraph mode. */
  cut_start_s: number | null;
  cut_end_s: number | null;
  /** Why the plan was widened, when it was. */
  reason: string | null;
}

/** Grow a range to whole words. */
export function expandToWords(text: string, r: CharRange): CharRange {
  let start = Math.max(0, Math.min(r.start, text.length));
  let end = Math.max(start, Math.min(r.end, text.length));
  while (start > 0 && /[\p{L}\p{N}'’-]/u.test(text[start - 1]!)) start--;
  while (end < text.length && /[\p{L}\p{N}'’-]/u.test(text[end]!)) end++;
  // Drop surrounding whitespace.
  while (start < end && /\s/.test(text[start]!)) start++;
  while (end > start && /\s/.test(text[end - 1]!)) end--;
  return { start, end };
}

/** Grow a range to the sentence(s) it touches, closing punctuation included. */
export function expandToSentence(text: string, r: CharRange): CharRange {
  let start = r.start;
  while (start > 0 && !/[.!?…]["”’)\]]?\s$/.test(text.slice(Math.max(0, start - 3), start))) start--;
  let end = r.end;
  const tail = /[.!?…]+["”’)\]]*/g;
  tail.lastIndex = Math.max(0, end - 1);
  const m = tail.exec(text);
  end = m ? m.index + m[0].length : text.length;
  while (start < end && /\s/.test(text[start]!)) start++;
  return { start, end };
}

/** Frame energies (dBFS RMS over all channels) at `hopS` spacing. */
export function frameDb(audio: Audio, sampleRate: number, hopS = 0.01): Float32Array {
  const hop = Math.max(1, Math.round(sampleRate * hopS));
  const n = audio[0]?.length ?? 0;
  const frames = Math.ceil(n / hop);
  const out = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let sum = 0;
    let count = 0;
    for (const ch of audio) {
      for (let i = f * hop; i < Math.min(n, (f + 1) * hop); i++) {
        sum += ch[i]! * ch[i]!;
        count++;
      }
    }
    out[f] = count ? 10 * Math.log10(sum / count + 1e-12) : -120;
  }
  return out;
}

/** Leading/trailing silence and the silent runs (pauses) of a clip. */
export function pauses(
  audio: Audio,
  sampleRate: number,
  opts: { minPauseS?: number; hopS?: number } = {},
): { voiced_start_s: number; voiced_end_s: number; gaps: { start_s: number; end_s: number }[] } {
  const hopS = opts.hopS ?? 0.01;
  const minFrames = Math.round((opts.minPauseS ?? 0.06) / hopS);
  const db = frameDb(audio, sampleRate, hopS);
  let peak = -120;
  for (const v of db) peak = Math.max(peak, v);
  const threshold = Math.max(-55, peak - 35);
  const silent = Array.from(db, (v) => v < threshold);
  let first = silent.indexOf(false);
  let last = silent.lastIndexOf(false);
  if (first === -1) {
    first = 0;
    last = db.length - 1;
  }
  const gaps: { start_s: number; end_s: number }[] = [];
  let run = -1;
  for (let f = first; f <= last + 1; f++) {
    if (f <= last && silent[f]) {
      if (run === -1) run = f;
    } else if (run !== -1) {
      if (f - run >= minFrames) gaps.push({ start_s: run * hopS, end_s: f * hopS });
      run = -1;
    }
  }
  return { voiced_start_s: first * hopS, voiced_end_s: (last + 1) * hopS, gaps };
}

/**
 * Where character `index` is spoken, by weight: letters 1, a comma or dash
 * 4, sentence punctuation 8 (each roughly a pause), a digit 5 (it is read as
 * a word: "1984" takes as long as "nineteen eighty-four").
 */
export function charTime(text: string, index: number, voicedStartS: number, voicedEndS: number): number {
  const weight = (c: string) => (/[.!?…;:]/.test(c) ? 8 : /[,—–]/.test(c) ? 4 : /\s/.test(c) ? 0.6 : /\d/.test(c) ? 5 : 1);
  let total = 0;
  let before = 0;
  for (let i = 0; i < text.length; i++) {
    const w = weight(text[i]!);
    if (i < index) before += w;
    total += w;
  }
  if (total === 0) return voicedStartS;
  return voicedStartS + (before / total) * (voicedEndS - voicedStartS);
}

/** What `hideTags` puts for a pause, and for the rest of it or another tag. */
const PAUSE = "\uE000";
const TAG = "\uE001";
const AFTER_TAG = /\uE001[\s,.!?…;:—–"”’)\]]*$/;
const PAUSE_PUNCT = new RegExp(`(?:[,.!?…;:—–]["”’)\\]]*|${PAUSE}${TAG}*)$`);

/**
 * `text` with its tags as marks of the same length, so no letter of a tag is
 * taken for a spoken one, and the silence each pause asks for. One at either
 * end is outside the voiced part, so it is no pause in it.
 */
function hideTags(text: string): { text: string; pauses_s: number[] } {
  const pauses_s: number[] = [];
  const pieces = parseTags(text);
  const said = pieces.map((p) => p.kind === "text" && p.text.trim() !== "");
  const hidden = pieces.map((p, i) => {
    if (p.kind === "text") return p.text;
    const inside = said.indexOf(true) < i && i < said.lastIndexOf(true);
    if (p.kind === "tag" || !inside) return TAG.repeat(p.raw.length);
    pauses_s.push(p.seconds);
    return PAUSE + TAG.repeat(p.raw.length - 1);
  });
  return { text: hidden.join(""), pauses_s };
}

/** Text offsets where a reader pauses: just after , . ! ? ; : — and the
 *  following space. In reading order. */
export function pausePoints(text: string): number[] {
  const out: number[] = [];
  // A pause tag makes one pause with the punctuation around it, and with the next.
  for (const m of text.matchAll(/(?:[,.!?…;:—–]+["”’)\]]*(?=\s|\uE000)|(?=\uE000))(?:\s*\uE000\uE001*(?:\s*[,.!?…;:—–]+["”’)\]]*)*)*(?=\s*[^\s\uE000\uE001])/g)) out.push((m.index ?? 0) + m[0].length);
  return out;
}

/** Grow a selection end over punctuation right after it ("soundly" -> "soundly,"). */
function takePunctuation(text: string, end: number): number {
  const m = /^[,.!?…;:—–]+["”’)\]]*/.exec(text.slice(end));
  return m ? end + m[0].length : end;
}

/**
 * Decide how to re-voice `range` of `text` given the current take's audio.
 *
 * A cut is only made where the text has a pause (after punctuation) and the
 * audio has a matching silence. When the clip has as many internal pauses as
 * the text, the k-th text pause is the k-th gap. Otherwise the gap must be
 * within 0.25 s of where the characters predict.
 */
export function planSelection(written: string, range: CharRange, audio: Audio, sampleRate: number): SplicePlan {
  const { text, pauses_s } = hideTags(written);
  const durationS = (audio[0]?.length ?? 0) / sampleRate;
  const p = pauses(audio, sampleRate);
  const points = pausePoints(text);
  /** The silence asked for at each point, 0 for plain punctuation. */
  let used = 0;
  const asked_s = points.map((pt, i) => {
    const tags = text.slice(points[i - 1] ?? 0, pt).split(PAUSE).length - 1;
    return pauses_s.slice(used, (used += tags)).reduce((a, b) => a + b, 0);
  });
  const aligned = points.length === p.gaps.length && p.gaps.every((g, i) => g.end_s - g.start_s >= asked_s[i]! * 0.8);
  const paragraph = (reason: string | null): SplicePlan =>
    ({ mode: "paragraph", start: 0, end: text.length, cut_start_s: null, cut_end_s: null, reason });

  /** Nothing said: blank, or only tags. */
  const unsaid = (part: string): boolean => /^[\s\uE000\uE001]*$/.test(part);

  /** Where in the audio a text boundary can be cut, or null. */
  const cutAt = (offset: number): number | null => {
    const before = text.slice(0, offset).trimEnd();
    const after = text.slice(offset).trimStart();
    // A pause at either end of the line stays as it is.
    if (unsaid(before)) return before ? p.voiced_start_s : 0;
    if (unsaid(after)) return after ? p.voiced_end_s : durationS;
    const beforePause = after.startsWith(PAUSE);
    if (!beforePause && !PAUSE_PUNCT.test(before)) return null;
    const k = points.findIndex((pt) => pt >= before.length);
    if (k === -1) return null;
    // All of a pause that was asked for is kept, on whichever side it is.
    const cut = (g: { start_s: number; end_s: number }): number =>
      beforePause ? g.start_s : AFTER_TAG.test(before) ? g.end_s : (g.start_s + g.end_s) / 2;
    if (aligned) return cut(p.gaps[k]!);
    // A guess could land on a breath and leave the pause behind, words and all.
    if (pauses_s.length) return null;
    const t = charTime(text, offset, p.voiced_start_s, p.voiced_end_s);
    let best: number | null = null;
    let closest = Infinity;
    for (const g of p.gaps) {
      const off = Math.abs((g.start_s + g.end_s) / 2 - t);
      const dist = t >= g.start_s && t <= g.end_s ? 0 : Math.min(Math.abs(t - g.start_s), Math.abs(t - g.end_s));
      if (dist <= 0.25 && off < closest) {
        closest = off;
        best = (g.start_s + g.end_s) / 2;
      }
    }
    return best;
  };
  const isWhole = (r: CharRange) => unsaid(text.slice(0, r.start)) && unsaid(text.slice(r.end));
  /** Without the tags at its edges: their silence is already there. */
  const inner = (r: CharRange): CharRange => {
    const part = text.slice(r.start, r.end);
    const lead = /^[\s\uE000\uE001]*/.exec(part)![0].length;
    return { start: r.start + lead, end: r.start + Math.max(lead, part.replace(/[\s\uE000\uE001]+$/, "").length) };
  };
  const tryRange = (r: CharRange): { a: number; b: number } | null => {
    const a = cutAt(r.start);
    const b = cutAt(r.end);
    return a === null || b === null || b <= a ? null : { a, b };
  };

  const w0 = inner(expandToWords(text, range));
  if (w0.end <= w0.start) return paragraph("The selection is empty.");
  const words = { start: w0.start, end: takePunctuation(text, w0.end) };
  if (isWhole(words)) return paragraph(null);
  const w = tryRange(words);
  if (w) return { mode: "words", ...words, cut_start_s: w.a, cut_end_s: w.b, reason: null };

  const sentence = inner(expandToSentence(text, words));
  if (isWhole(sentence)) {
    return paragraph("The selection's edges fall mid-sentence with no pause to cut at, so the whole paragraph was regenerated.");
  }
  const s = tryRange(sentence);
  if (s) {
    return {
      mode: "sentence",
      ...sentence,
      cut_start_s: s.a,
      cut_end_s: s.b,
      reason: "The selection's edges fall mid-sentence with no pause to cut at, so the whole sentence was regenerated.",
    };
  }
  return paragraph("No pause in the audio matched the sentence's edges, so the whole paragraph was regenerated.");
}

/** Trim silence off both ends of a fragment, keeping `padS` of it. */
export function trimFragment(audio: Audio, sampleRate: number, padS = 0.03): Audio {
  const p = pauses(audio, sampleRate);
  const n = audio[0]?.length ?? 0;
  const a = Math.max(0, Math.floor((p.voiced_start_s - padS) * sampleRate));
  const b = Math.min(n, Math.ceil((p.voiced_end_s + padS) * sampleRate));
  return audio.map((ch) => ch.slice(a, b));
}

/**
 * Replace `[cutStartS, cutEndS)` of `base` with `insert`, joined by
 * equal-power crossfades of `xfadeS` on each side. Channel counts are matched
 * to `base` (missing channels copy the insert's first).
 */
export function spliceAudio(
  base: Audio,
  insert: Audio,
  sampleRate: number,
  cutStartS: number,
  cutEndS: number,
  xfadeS = 0.015,
): Audio {
  const n = base[0]?.length ?? 0;
  const a = Math.max(0, Math.min(n, Math.round(cutStartS * sampleRate)));
  const b = Math.max(a, Math.min(n, Math.round(cutEndS * sampleRate)));
  const x = Math.max(0, Math.round(xfadeS * sampleRate));
  return base.map((ch, c) => {
    const ins = insert[c] ?? insert[0] ?? new Float32Array(0);
    const head = ch.subarray(0, a);
    const tail = ch.subarray(b);
    const xa = Math.min(x, head.length, ins.length);
    const xb = Math.min(x, tail.length, Math.max(0, ins.length - xa));
    const out = new Float32Array(head.length + ins.length + tail.length - xa - xb);
    out.set(head.subarray(0, head.length - xa), 0);
    let o = head.length - xa;
    for (let i = 0; i < xa; i++) {
      const t = (i + 0.5) / xa;
      out[o++] = head[head.length - xa + i]! * Math.cos((t * Math.PI) / 2) + ins[i]! * Math.sin((t * Math.PI) / 2);
    }
    out.set(ins.subarray(xa, ins.length - xb), o);
    o += ins.length - xa - xb;
    for (let i = 0; i < xb; i++) {
      const t = (i + 0.5) / xb;
      out[o++] = ins[ins.length - xb + i]! * Math.cos((t * Math.PI) / 2) + tail[i]! * Math.sin((t * Math.PI) / 2);
    }
    out.set(tail.subarray(xb), o);
    return out;
  });
}
