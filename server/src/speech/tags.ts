/**
 * Performance tags: "[pause]", "[laugh]" or "[whisper]" written inside a line.
 *
 * One spelling for every model. A pause is silence Mirli adds itself, so it
 * works everywhere. Any other tag is sent in the model's own form when that
 * model was heard to perform it, and is otherwise taken out of the text and
 * reported.
 *
 * Books and scripts are full of brackets that are not tags ("I was [happy] to
 * see him"), so only a few words that hardly turn up that way are read as
 * one. Everything else stays as typed, and that is also how a tag only its
 * own model knows, such as Maya1's "<giggle>", reaches the model.
 */

import { ModelError } from "../errors.js";

export const SOUND_TAGS = ["laugh", "chuckle", "sigh", "gasp", "cough", "groan", "sniff", "clear throat", "shush"] as const;
export type SoundTag = (typeof SOUND_TAGS)[number];
export type PerformanceTag = SoundTag | "whisper";

export const PAUSE_S = 0.5;
/** Longest single pause, and the most silence one line can ask for. */
export const MAX_PAUSE_S = 10;
export const MAX_TOTAL_PAUSE_S = 60;
/** The most in a read of many lines. */
export const MAX_READ_PAUSE_S = 600;
/** Each part of a split line is its own run of the model. */
export const MAX_PARTS = 40;

/** What people and other tools write for the same thing. */
const ALIASES: Record<string, PerformanceTag> = {
  laughs: "laugh", laughter: "laugh",
  chuckles: "chuckle", giggle: "chuckle", giggles: "chuckle",
  sighs: "sigh", gasps: "gasp", coughs: "cough", groans: "groan", sniffs: "sniff",
  "clears throat": "clear throat", clear_throat: "clear throat",
  whisper: "whisper", whispers: "whisper", "/whisper": "whisper",
};
for (const t of SOUND_TAGS) ALIASES[t] = t;

/**
 * How a model spells each sound. Only what real renders showed: the sound is
 * there and the tag is not spoken. The measurements are in
 * docs/PERFORMANCE-TAGS.md.
 */
const FAMILIES: Record<string, Partial<Record<PerformanceTag, string>>> = {
  chatterbox_turbo: {
    laugh: "[laugh]", chuckle: "[chuckle]", sigh: "[sigh]", gasp: "[gasp]", cough: "[cough]",
    groan: "[groan]", sniff: "[sniff]", "clear throat": "[clear throat]", shush: "[shush]",
  },
};

/**
 * Spellings above that are also these families' own, from their model cards.
 * Mirli has not tested them, so it does not offer them, but text written for
 * such a model reaches it as typed.
 */
const OWN_TAGS: Record<string, RegExp> = {
  // A server Mirli does not run: what it does with a tag is its business.
  endpoint: /^\[(?!\s*(?:(?:short |long )?pause|silence))/i,
  omnivoice: /^\[(?:laughter|sigh)\]$/,
  cosyvoice3: /^\[(?:laughter|sigh|breath|cough)\]$/,
  // Any words in square brackets, "[pause]" and "[short pause]" among them.
  fish_audio: /^\[[^\]\d]+\]$/,
};

/** Whether a family is sent this tag just as it was written. */
const asTyped = (raw: string, family: string | undefined): boolean =>
  family !== undefined && Object.hasOwn(OWN_TAGS, family) && OWN_TAGS[family]!.test(raw);

export type Piece =
  | { kind: "text"; text: string }
  | { kind: "pause"; seconds: number; raw: string }
  | { kind: "tag"; tag: PerformanceTag; raw: string };

/**
 * A pause with anything after it, "[name]", or SSML's break. Not "[Laugh]ing",
 * and not a bracket followed by "(link)" or "(/wɜːd/)", which is how Kokoro
 * takes a pronunciation.
 */
const TAG =
  /\[\s{0,3}((?:short |long )?pause|silence)(?![a-z])([^[\]]{0,40})\](?!\(\/|\([^\s()]{1,300}\))|\[\s{0,3}(\/?[a-z][a-z_ ]{1,20}?)\s{0,3}\](?!\(\/|\([^\s()]{1,300}\)|(?:s|ed|er|ing|ter)(?![a-z]))|<break(?![a-z])([^<>]{0,100})>(?:<\/break>)?/gi;

const PAUSES: Record<string, number> = { pause: PAUSE_S, "short pause": 0.25, "long pause": 1 };
/** "1.5s", ".5", "1,5 s", "300 ms", "1 minute". Seconds when it does not say. */
const LENGTH = /(\d{0,9}[.,]?\d{1,9})\s{0,3}(ms|msecs?|milliseconds?|m|mins?|minutes?|h|hrs?|hours?)?(?![a-z\d])/i;
/** All a pause can have after its name: a length, or "for effect". Anything
 *  else is writing, as in "[silence in the court]". */
const AFTER_PAUSE =
  /^\s{0,3}[:=,-]?\s{0,3}(?:for effect|(?:(?:for|of)\s{1,3})?\d{0,9}[.,]?\d{1,9}\s{0,3}(?:s|secs?|seconds?|ms|msecs?|milliseconds?|m|mins?|minutes?|h|hrs?|hours?)?\.?)?\s{0,3}$/i;
/** SSML's break strengths. */
const STRENGTHS: Record<string, number> = { none: 0, "x-weak": 0.1, weak: 0.25, medium: 0.5, strong: 0.75, "x-strong": 1 };

const pause = (n: number, raw: string): Piece => ({ kind: "pause", seconds: Math.min(MAX_PAUSE_S, n), raw });

/** The length written in a pause, or null when there is none to read. */
function seconds(written: string): number | null {
  const m = LENGTH.exec(written.replace(/(\d)\s{0,3}s(?:ec(?:ond)?s?)?\b/gi, "$1"));
  if (!m) return null;
  const unit = m[2]?.toLowerCase() ?? "";
  return Number(m[1]!.replace(",", ".")) * (!unit ? 1 : unit.startsWith("ms") || unit.startsWith("mil") ? 0.001 : unit.startsWith("h") ? 3600 : 60);
}

function readTag(m: RegExpMatchArray): Piece | null {
  const [raw, rest, amount, bracket, ssml] = m;
  if (rest !== undefined) {
    if (!AFTER_PAUSE.test(amount!)) return null;
    // "[silence]" is a caption in many scripts: a length makes it a pause.
    if (/^silence$/i.test(rest) && !/\d\s{0,3}[a-z]/i.test(amount!)) return null;
    if (/-\d/.test(amount!)) return pause(0, raw);
    return pause(seconds(amount!) ?? PAUSES[rest.toLowerCase()]!, raw);
  }
  if (ssml !== undefined) {
    if (!/=|\/\s*$/.test(ssml)) return null;
    const time = /\btime\s?=\s?["']?([^"'>]{1,30})/i.exec(ssml);
    const length = time && seconds(time[1]!);
    if (length !== null) return pause(length, raw);
    const strength = /\bstrength\s?=\s?["']?([a-z-]{1,10})/i.exec(ssml)?.[1]?.toLowerCase() ?? "";
    return pause(Object.hasOwn(STRENGTHS, strength) ? STRENGTHS[strength]! : PAUSE_S, raw);
  }
  const name = bracket!.toLowerCase().replace(/\s+/g, " ").trim();
  return Object.hasOwn(ALIASES, name) ? { kind: "tag", tag: ALIASES[name]!, raw } : null;
}

/** A line as words, pauses and tags, in order. Anything unknown stays words,
 *  and so does what `family` has as its own. */
export function parseTags(text: string, family?: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  for (const m of text.matchAll(TAG)) {
    const piece = asTyped(m[0], family) ? null : readTag(m);
    if (!piece) continue;
    if (m.index > at) out.push({ kind: "text", text: text.slice(at, m.index) });
    out.push(piece);
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ kind: "text", text: text.slice(at) });
  return out;
}

const WORDS = /[\p{L}\p{N}]/u;

/** Join what was either side of a tag that is gone: one space, and none before
 *  a full stop. */
function join(a: string, b: string): string {
  if (!a.trim()) return b.replace(/^[ \t]*[,.;:!?]*[ \t]*/, "");
  if (/^[ \t]*[,.;:!?…]/.test(b)) {
    const left = a.trimEnd();
    return left + (/[,.;:!?…]$/.test(left) ? b.replace(/^[ \t]*[,.;:!?…]+/, "") : b.trimStart());
  }
  if (/\s$/.test(a)) return a + b.replace(/^[ \t]+/, "");
  return /[\p{L}\p{N}]$/u.test(a) && /^[\p{L}\p{N}]/u.test(b) ? `${a} ${b}` : a + b;
}

/**
 * Cut or split text without cutting a tag in two: `split` gets each tag as
 * one unbroken run of the same length, and its pieces get the tags back. It
 * has to keep every character of the runs, in order.
 */
export function aroundTags<T>(text: string, split: (masked: string) => T[], read: (piece: T) => string, write: (piece: T, text: string) => T): T[] {
  const raws: string[] = [];
  const masked = /[[<]/.test(text) && !/[\uE000\uE001]/.test(text)
    ? text.replace(TAG, (...m) => {
        const raw = m[0] as string;
        if (!readTag(m.slice(0, 5) as unknown as RegExpMatchArray)) return raw;
        raws.push(raw);
        return `\uE000${"\uE001".repeat(raw.length - 1)}`;
      })
    : text;
  const pieces = split(masked);
  if (!raws.length) return pieces;
  let next = 0;
  return pieces.map((p) => write(p, read(p).replace(MASKED, () => raws[next++] ?? "")));
}

/** One tag while `aroundTags` is splitting. */
export const MASKED = /\uE000\uE001*/g;

/** The words alone, for captions and for telling the language. */
export function stripTags(text: string): string {
  const pieces = parseTags(text);
  if (pieces.every((p) => p.kind === "text")) return text;
  return pieces.reduce((s, p) => (p.kind === "text" ? join(s, p.text) : s), "").trim();
}

/** How much silence a text asks for. */
export function pauseSeconds(text: string): number {
  return Math.min(MAX_TOTAL_PAUSE_S, parseTags(text).reduce((s, p) => s + (p.kind === "pause" ? p.seconds : 0), 0));
}

export type SpokenPiece = { text: string } | { pause_s: number };

export interface SpeechPlan {
  /** What to run, in order. One text and nothing else is an ordinary read. */
  pieces: SpokenPiece[];
  /** Tags this model cannot perform, each once: taken out of the text. */
  left_out: PerformanceTag[];
}

/** The tags a family performs, in menu order. Pause is not listed: it always works. */
export function tagsFor(family: string): PerformanceTag[] {
  const own = Object.hasOwn(FAMILIES, family) ? FAMILIES[family]! : {};
  return SOUND_TAGS.filter((t) => own[t]);
}

/** Turn a line into what its model should be given. A line of pauses has no
 *  words in its plan, and one of tags the model cannot do has nothing. */
export function planSpeech(text: string, family: string): SpeechPlan {
  const parsed = parseTags(text, family);
  if (parsed.every((p) => p.kind === "text")) return { pieces: [{ text }], left_out: [] };

  const spelling = Object.hasOwn(FAMILIES, family) ? FAMILIES[family]! : {};
  const left = new Set<PerformanceTag>();
  const pieces: SpokenPiece[] = [];
  let words = "";
  let silence = 0;

  const flush = () => {
    if (WORDS.test(words)) pieces.push({ text: words.trim() });
    words = "";
  };

  for (const [i, p] of parsed.entries()) {
    if (p.kind === "text") {
      // "Ha [laugh]there": the model's own spelling ends in a bracket.
      const gap = parsed[i - 1]?.kind === "tag" && /[^\s\p{L}\p{N}]$/u.test(words) && /^[\p{L}\p{N}]/u.test(p.text) ? " " : "";
      words = words ? join(words, gap + p.text) : i ? join("", p.text) : p.text;
    } else if (p.kind === "pause") {
      const s = Math.min(p.seconds, MAX_TOTAL_PAUSE_S - silence);
      if (s <= 0) continue;
      flush();
      silence += s;
      pieces.push({ pause_s: s });
    } else {
      const native = spelling[p.tag];
      if (native) words = `${words}${!words || /\s$/.test(words) ? "" : " "}${native}`;
      else left.add(p.tag);
    }
  }
  flush();

  const spoken = pieces.filter((p) => "text" in p).length;
  if (spoken > MAX_PARTS) throw new ModelError(`Too many pauses in one line: it splits into ${spoken} parts, and ${MAX_PARTS} is the most.`);
  return { pieces, left_out: [...left] };
}

/** The text with each tag as a run of the same length that is in no word, so a
 *  place in it is the same place in the text. */
export const maskTags = (text: string): string => aroundTags(text, (m) => [m], () => "", (p) => p)[0]!;

export const hasWords = (plan: SpeechPlan): boolean => plan.pieces.some((p) => "text" in p);

/** Why a plan with no words cannot be read. */
export function noWords(plan: SpeechPlan): string {
  return plan.left_out.length
    ? `Nothing left to read: this model can't do ${plan.left_out.map((t) => `[${t}]`).join(", ")}.`
    : "This line has no words to read.";
}

/** The tags in a text that a family cannot perform, each once. */
export function leftOut(text: string, family: string): PerformanceTag[] {
  const can = tagsFor(family);
  return [...new Set(parseTags(text, family).flatMap((p) => (p.kind === "tag" && !can.includes(p.tag) ? [p.tag] : [])))];
}

/** Any length of silence, as tags. */
function pauseText(seconds: number): string {
  let text = "";
  for (let s = seconds; s > 0; s -= MAX_PAUSE_S) text += `[pause ${Number(Math.min(MAX_PAUSE_S, s).toFixed(3))}s] `;
  return text;
}

/** For text read a sentence at a time: a pause with no words of its own waits
 *  for the sentence after it. */
export class TagCarry {
  private held_s = 0;

  /** The sentence to read on a model of `family`, or null when there is
   *  nothing in it to read yet. */
  next(sentence: string, family: string): string | null {
    const plan = planSpeech(sentence, family);
    if (hasWords(plan)) return pauseText(this.take()) + sentence;
    this.held_s = Math.min(MAX_TOTAL_PAUSE_S, plan.pieces.reduce((s, p) => s + ("pause_s" in p ? p.pause_s : 0), this.held_s));
    return null;
  }

  /** Seconds still held, for when no sentence follows. */
  take(): number {
    const s = this.held_s;
    this.held_s = 0;
    return s;
  }

  /** The same as a line to read, or null when there is none. */
  end(): string | null {
    return pauseText(this.take()).trim() || null;
  }
}
