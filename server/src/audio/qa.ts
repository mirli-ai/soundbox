/**
 * Automatic quality check for renders: catches the mechanical faults that make
 * a sound unusable before anyone hears it.
 *
 * Lifted from `scripts/audio-qa.ts` (the ffmpeg-based audit for files on disk)
 * and reworked to run on samples already in memory, because the server treats
 * ffmpeg as optional and every render passes through `dsp` as float channels
 * anyway. It measures:
 *
 * - Integrated loudness (LUFS), with the BS.1770-4 meter `dsp` already uses.
 * - True peak (dBTP): 4x oversampled with a windowed-sinc interpolator, the
 *   method BS.1770-4 Annex 2 describes. Only the stretches near the sample
 *   peak are oversampled, since an inter-sample peak cannot rise far above
 *   the samples either side of it.
 * - Overs: samples beyond full scale.
 * - Flat tops: runs of 3+ identical samples at a high level, the shape a
 *   clipped waveform leaves. "Identical" rather than "near the peak", so a
 *   loud, slow bass wave (whose top spans many near-equal samples) does not
 *   count, while a clip at any level does, even one that was turned down
 *   afterwards.
 * - Silence: the share of 50 ms blocks under -60 dBFS RMS, and whether the
 *   whole render is below -60 dBFS.
 * - DC offset: the mean of the signal.
 * - Clicks: sample-to-sample jumps larger than half full scale.
 *
 * A render is judged twice. The model's raw output shows what the model did:
 * whether it was silent, or clipped inside the model. The processed audio
 * (trimmed, normalised, ready to write) shows what the listener gets: level,
 * true peak, clicks, DC. The raw check matters because normalisation hides
 * both faults: it turns near-silence into loud hiss, and turns a clipped
 * waveform down until it no longer touches full scale.
 *
 * What it cannot judge: whether a sound is garbled in the musical sense, or
 * matches its prompt. Speech gets one more check when a transcription model
 * is installed: the service transcribes each line on the CPU and compares it
 * with the script (`judgeSpeech` below). Sound effects and music would need a
 * CLAP prompt-match model, which Mirli does not ship.
 */

import type { Audio } from "./dsp.js";
import { integratedLoudness, peakNormalize, truePeak } from "./dsp.js";

export type QaVerdict = "pass" | "warn" | "fail";

/** What the check found about one sound. Stored with the sound as JSON. */
export interface AudioQa {
  /** "fail" is broken for a listener; "warn" is off but may be intended. */
  verdict: QaVerdict;
  /** Plain-language reasons, failures first. Empty on a pass. */
  reasons: string[];
  /** Integrated loudness of the file, or null when it is too short or silent to meter. */
  lufs: number | null;
  /** True peak of the file in dBTP, or null for digital silence. */
  true_peak_db: number | null;
  /** Samples beyond full scale in the file. */
  overs: number;
  /** Clipped runs found in the model's output or the file, whichever has more. */
  flat_tops: number;
  /** Share of 50 ms blocks under -60 dBFS in the model's output, 0 to 1. */
  silence: number;
  dc_offset: number;
  clicks: number;
  /** True when a failed first render was replaced by a second one. */
  retried?: boolean;
  /** Why the first render was rejected, when `retried`. */
  retry_reasons?: string[];
  /** For speech: the script compared with what a speech recogniser heard.
   *  Absent when no transcription model is installed or the read was too
   *  long to check. */
  speech?: {
    /** Word error rate over every checked line, 0 is word for word. */
    wer: number;
    lines_checked: number;
    /** The transcription model that listened. */
    model: string;
  };
  /** Bumped when thresholds change, so old reports can be told apart. */
  version: number;
}

export const QA_VERSION = 1;

/** Below this RMS (dBFS) a 50 ms block counts as silent. */
const SILENT_BLOCK_DB = -60;
/** A render whose loudest sample is under this (dBFS) is silent outright. */
const SILENT_PEAK_DB = -60;
/** Identical-sample runs this long or longer count as a flat top. */
const FLAT_RUN = 3;
/** Flat tops only count at or above this absolute level... */
const FLAT_MIN_LEVEL = 0.25;
/** ...and within this fraction of the signal's own peak. */
const FLAT_REL_LEVEL = 0.5;
/** Samples this close together count as identical (24-bit LSB is ~1.2e-7). */
const FLAT_EPS = 1e-6;
/** Flat tops from this many runs up fail; fewer only warn. */
const FLAT_FAIL_RUNS = 3;

/* ------------------------------------------------------------- measures */

const toDb = (v: number): number => 20 * Math.log10(v);
const round = (v: number, d = 1): number => Math.round(v * 10 ** d) / 10 ** d;

/** Clipped runs: FLAT_RUN+ identical samples at a high level. */
export function flatTops(audio: Audio): number {
  let peak = 0;
  for (const ch of audio) for (let n = 0; n < ch.length; n++) peak = Math.max(peak, Math.abs(ch[n]!));
  const level = Math.max(FLAT_MIN_LEVEL, peak * FLAT_REL_LEVEL);
  let runs = 0;
  for (const ch of audio) {
    let run = 1;
    for (let n = 1; n <= ch.length; n++) {
      const same =
        n < ch.length && Math.abs(ch[n]! - ch[n - 1]!) <= FLAT_EPS && Math.abs(ch[n]!) >= level;
      if (same) run++;
      else {
        if (run >= FLAT_RUN) runs++;
        run = 1;
      }
    }
  }
  return runs;
}

/** Share of 50 ms blocks of the mono mix under SILENT_BLOCK_DB, and the peak in dBFS. */
export function silence(audio: Audio, sampleRate: number): { share: number; peakDb: number } {
  const frames = audio[0]?.length ?? 0;
  let peak = 0;
  for (const ch of audio) for (let n = 0; n < ch.length; n++) peak = Math.max(peak, Math.abs(ch[n]!));
  const hop = Math.max(1, Math.round(sampleRate / 20));
  let quiet = 0;
  let blocks = 0;
  for (let s = 0; s + hop <= frames; s += hop) {
    let e = 0;
    for (let n = s; n < s + hop; n++) {
      let m = 0;
      for (const ch of audio) m += ch[n]!;
      m /= audio.length;
      e += m * m;
    }
    if (10 * Math.log10(e / hop + 1e-20) < SILENT_BLOCK_DB) quiet++;
    blocks++;
  }
  return { share: blocks ? quiet / blocks : 1, peakDb: peak > 0 ? toDb(peak) : -Infinity };
}

/* -------------------------------------------------------------- verdict */

/**
 * Judge one render.
 *
 * `raw` is what the model handed back; `final` is the same render after the
 * post chain, as it will be written. Pass the same audio twice to judge a file
 * that has no separate raw form (an import, or a file read back from disk).
 * `pausedS` is silence that was asked for, which is not held against it.
 */
export function analyseRender(raw: Audio, final: Audio, sampleRate: number, pausedS = 0): AudioQa {
  const frames = final[0]?.length ?? 0;
  const fail: string[] = [];
  const warn: string[] = [];

  const quiet = silence(raw, sampleRate);
  const empty = (raw[0]?.length ?? 0) === 0 || frames === 0;
  const total = (raw[0]?.length ?? 0) / sampleRate;
  const share = pausedS > 0 && total > pausedS ? Math.max(0, quiet.share * total - pausedS) / (total - pausedS) : quiet.share;
  // Nothing but pauses was asked for.
  const allPaused = pausedS > 0 && total <= pausedS + 0.05;
  if (empty) fail.push("empty render");
  else if (allPaused) { /* as asked */ }
  else if (quiet.peakDb < SILENT_PEAK_DB || share >= 0.99) fail.push("silent");
  else if (share >= 0.6) warn.push(`${Math.round(share * 100)}% silence`);

  let lufs: number | null = null;
  if (frames / sampleRate >= 0.4) {
    try {
      const l = integratedLoudness(final, sampleRate);
      lufs = Number.isFinite(l) ? round(l) : null;
    } catch {
      lufs = null;
    }
  }
  const tp = truePeak(final);
  const truePeakDb = tp > 0 ? round(toDb(tp)) : null;

  let overs = 0;
  let clicks = 0;
  let sum = 0;
  for (const ch of final) {
    for (let n = 0; n < ch.length; n++) {
      const v = ch[n]!;
      sum += v;
      if (Math.abs(v) > 1) overs++;
      if (n > 0 && Math.abs(v - ch[n - 1]!) > 1) clicks++;
    }
  }
  const dcOffset = frames ? sum / (frames * final.length) : 0;
  const flats = Math.max(flatTops(raw), flatTops(final));

  if (truePeakDb !== null && truePeakDb > -0.5) fail.push(`true peak ${truePeakDb} dBTP`);
  else if (truePeakDb !== null && truePeakDb > -1) warn.push(`true peak ${truePeakDb} dBTP`);
  if (overs > 0) fail.push(`${overs} samples over full scale`);
  if (flats >= FLAT_FAIL_RUNS) fail.push(`clipped (${flats} flat tops)`);
  else if (flats > 0) warn.push(`${flats} clipped ${flats === 1 ? "peak" : "peaks"}`);
  if (lufs !== null && lufs > -8) fail.push(`${lufs} LUFS, blown out`);
  else if (lufs !== null && lufs > -12) warn.push(`${lufs} LUFS, hot`);
  if (lufs !== null && lufs < -35 && !fail.includes("silent")) warn.push(`${lufs} LUFS, very quiet`);
  // A coin, a bell or a shutter has a genuinely sharp attack, so clicks only
  // ever warn: "listen to it", not "it is broken".
  if (clicks > 0) warn.push(`${clicks} ${clicks === 1 ? "click" : "clicks"}`);
  if (Math.abs(dcOffset) > 0.01) warn.push(`DC offset ${dcOffset.toFixed(3)}`);

  return {
    verdict: fail.length ? "fail" : warn.length ? "warn" : "pass",
    reasons: [...fail, ...warn],
    lufs,
    true_peak_db: truePeakDb,
    overs,
    flat_tops: flats,
    silence: round(quiet.share, 3),
    dc_offset: round(dcOffset, 4),
    clicks,
    version: QA_VERSION,
  };
}

/** Judge a single buffer that has no separate raw form. */
export function analyseAudio(audio: Audio, sampleRate: number): AudioQa {
  return analyseRender(audio, audio, sampleRate);
}

/**
 * The faults a fresh seed can fix: the model went silent or clipped inside
 * itself. Level faults in the file belong to the post chain, which a second
 * render would only reproduce.
 */
export function modelFaults(raw: Audio, sampleRate: number): string[] {
  const out: string[] = [];
  const quiet = silence(raw, sampleRate);
  if ((raw[0]?.length ?? 0) === 0) out.push("empty render");
  else if (quiet.peakDb < SILENT_PEAK_DB || quiet.share >= 0.99) out.push("silent");
  const flats = flatTops(raw);
  if (flats >= FLAT_FAIL_RUNS) out.push(`clipped (${flats} flat tops)`);
  return out;
}

/**
 * Fold findings from parts of a render (a speak's lines, the speech check)
 * into the whole file's report. Failures go first and turn it into a fail;
 * warnings turn a pass into a warn.
 */
export function withFindings(qa: AudioQa, failures: string[], warnings: string[] = []): AudioQa {
  if (!failures.length && !warnings.length) return qa;
  const reasons = [...failures, ...qa.reasons.filter((r) => !failures.includes(r)), ...warnings];
  const verdict: QaVerdict = failures.length || qa.verdict === "fail" ? "fail" : "warn";
  return { ...qa, verdict, reasons };
}

/**
 * The quality check on a repaired sound. What the first check found by
 * listening to the words, or in one line of a dialogue, still holds: a repair
 * does not touch it and the signal check cannot see it, so it is carried over.
 *
 * The check looks for clipping in the model's own output, which is hotter than
 * the levelled file. At full scale the file stands in for it, so a peak that
 * could not be rebuilt is still reported.
 */
export function recheck(audio: Audio, sampleRate: number, before: AudioQa | null | undefined): AudioQa {
  const kept = (before?.reasons ?? []).filter((r) => /garbled|unclear speech|^line \d+: (silent|empty render)/.test(r));
  const soft = (r: string): boolean => r.includes("unclear speech");
  const report = withFindings(
    analyseRender(peakNormalize(audio, 0), audio, sampleRate),
    kept.filter((r) => !soft(r)),
    kept.filter(soft),
  );
  return before?.speech ? { ...report, speech: before.speech } : report;
}

/* ------------------------------------------------------- speech: WER */

/** A transcript that misses this share of the script's words fails... */
export const WER_FAIL = 0.5;
/** ...and this share warns. A good TTS read scores under 0.05. */
export const WER_WARN = 0.25;
/** Lines shorter than this many words are not judged: one misheard word in a
 *  two-word line is 50%, and says nothing about the read. */
export const WER_MIN_WORDS = 4;

/** Scripts written without spaces between words (Chinese, Japanese, Thai, Lao,
 *  Khmer, Burmese) are compared character by character instead. */
const UNSPACED = /[぀-ヿ㐀-鿿豈-﫿\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff가-힯]/;

/** Marks a writer may leave out: Hebrew points, Arabic short vowels and tatweel. */
const OPTIONAL_MARKS = /[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7\u0610-\u061a\u0640\u064b-\u0655\u0670\u06d6-\u06dc\u06df-\u06e8\u06ea-\u06ed]/g;

/**
 * Words to compare: lower case, punctuation gone, and no tokens a reader
 * says differently from how they are written. Bracketed stage directions
 * ("[laughs]", "<whisper>") are not spoken at all; numbers are spoken as
 * words ("2026" read as "twenty twenty-six"), so a token with a digit is
 * dropped from both sides rather than counted as a miss. Vowel signs (Hindi)
 * are part of the word; spelling that is up to the writer (Arabic short vowels
 * and alef hamzas) is not compared. A bracket is at most
 * 200 characters, so a line full of unclosed "[" stays linear.
 */
export function werTokens(text: string): string[] {
  const clean = text
    .replace(/\[[^\]]{0,200}\]|<[^>]{0,200}>|\{[^}]{0,200}\}/g, " ")
    .toLowerCase()
    .normalize("NFKC")
    // Invisible joiners and emoji selectors sit inside or after a word. A
    // lower-cased Turkish İ leaves its dot behind as a mark.
    .replace(/[’'\p{Cf}\ufe00-\ufe0f]|(?<=i)\u0307/gu, "")
    .replace(OPTIONAL_MARKS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}\p{M}\s]/gu, " ");
  if (UNSPACED.test(clean)) return [...clean.replace(/\s+/g, "")].filter((c) => !/\p{N}/u.test(c));
  return clean.split(/\s+/).filter((w) => w && !/\p{N}/u.test(w));
}

/** Word error rate: edits to turn the script into the transcript, over the script's length. */
export function wordErrorRate(script: string, heard: string): { wer: number; words: number } {
  const ref = werTokens(script);
  const hyp = werTokens(heard);
  if (!ref.length) return { wer: hyp.length ? 1 : 0, words: 0 };
  let prev = Array.from({ length: hyp.length + 1 }, (_, j) => j);
  for (let i = 1; i <= ref.length; i++) {
    const row = [i];
    for (let j = 1; j <= hyp.length; j++) {
      row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (ref[i - 1] === hyp[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return { wer: prev[hyp.length]! / ref.length, words: ref.length };
}

/** What the speech check found for one line, and its verdict. */
export interface SpeechCheck {
  wer: number;
  words: number;
  heard: string;
  /** "garbled (64% of words wrong)" for a failure, or null. */
  fault: string | null;
  /** The softer finding, for a warning, or null. */
  warning: string | null;
}

export function judgeSpeech(script: string, heard: string): SpeechCheck {
  const { wer, words } = wordErrorRate(script, heard);
  const pct = `${Math.round(Math.min(wer, 1) * 100)}% of words wrong`;
  const judged = words >= WER_MIN_WORDS;
  return {
    wer: round(wer, 3),
    words,
    heard,
    fault: judged && wer >= WER_FAIL ? `garbled (${pct})` : null,
    warning: judged && wer >= WER_WARN && wer < WER_FAIL ? `unclear speech (${pct})` : null,
  };
}
