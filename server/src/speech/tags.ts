/**
 * Performance tags: "[pause]", "[laugh]" or "[whisper]" written inside a line.
 *
 * One spelling for every model. A pause is silence Mirli adds itself, so it
 * works everywhere. Any other tag is sent in the model's own form when that
 * model was heard to perform it, and is otherwise taken out of the text: a tag
 * is never read aloud, and what was taken out is reported.
 */

export const SOUND_TAGS = ["laugh", "chuckle", "sigh", "gasp", "cough", "groan", "sniff", "clear throat", "shush"] as const;
export const STYLE_TAGS = ["whisper", "angry", "happy", "sad", "scared", "surprised", "sarcastic"] as const;
export type SoundTag = (typeof SOUND_TAGS)[number];
export type StyleTag = (typeof STYLE_TAGS)[number];
export type PerformanceTag = SoundTag | StyleTag;

export const PAUSE_S = 0.5;
/** Longest single pause, and the most silence one line can ask for. */
export const MAX_PAUSE_S = 10;
export const MAX_TOTAL_PAUSE_S = 60;
/** Each part of a split line is its own run of the model. */
export const MAX_PARTS = 40;

/** What people and other tools write for the same thing. */
const ALIASES: Record<string, PerformanceTag | "normal"> = {
  laughs: "laugh", laughing: "laugh", laughter: "laugh",
  chuckles: "chuckle", chuckling: "chuckle", giggle: "chuckle", giggles: "chuckle",
  sighs: "sigh", sighing: "sigh",
  gasps: "gasp", gasping: "gasp",
  coughs: "cough", coughing: "cough",
  groans: "groan", groaning: "groan",
  sniffs: "sniff", sniffing: "sniff", sniffles: "sniff",
  "clears throat": "clear throat", clear_throat: "clear throat",
  shh: "shush", shushes: "shush",
  whispers: "whisper", whispering: "whisper", whispered: "whisper",
  angrily: "angry", happily: "happy", excited: "happy",
  sadly: "sad", crying: "sad", fearful: "scared", fear: "scared", afraid: "scared",
  surprise: "surprised", sarcastically: "sarcastic",
  normal: "normal", neutral: "normal",
};
for (const t of [...SOUND_TAGS, ...STYLE_TAGS]) ALIASES[t] = t;

interface FamilyTags {
  /** How this model spells a sound, put where the tag was. */
  sounds: Partial<Record<SoundTag, string>>;
  /** What goes in front of the words to be read in a style. */
  styles: Partial<Record<StyleTag, string>>;
}

/**
 * Only what real renders showed: the sound or the style is there and the tag
 * is not spoken. The measurements are in docs/PERFORMANCE-TAGS.md.
 */
const FAMILIES: Record<string, FamilyTags> = {};

/**
 * Tags these families document for themselves. Mirli has not tested them, so
 * it does not offer them, but text already written for such a model keeps
 * working: these spellings are passed on as typed.
 */
const OWN_TAGS: Record<string, RegExp> = {
  // A server Mirli does not run: what it does with a tag is its business.
  endpoint: /./,
  omnivoice: /^\[(?:laughter|sigh)\]$/,
  cosyvoice3: /^\[(?:laughter|sigh|breath|cough)\]$/,
  maya1: /^<(?:laugh|whisper|sigh|gasp)>$/,
  fish_audio: /^\[[^\]]+\]$/,
};

export type Piece =
  | { kind: "text"; text: string }
  | { kind: "pause"; seconds: number }
  | { kind: "tag"; tag: PerformanceTag | "normal"; raw: string };

/**
 * "[name]", "<name>", a pause with a length, or SSML's break. "[word](/wɜːd/)"
 * is how Kokoro takes a pronunciation, so a bracket followed by "(/" is not one.
 */
const TAG =
  /\[\s{0,3}(\/?[a-z][a-z_ ]{1,20}?)(?:[\s:]{1,3}(\d{1,5}(?:\.\d{1,3})?)\s?(ms|s|sec|seconds?)?)?\s{0,3}\](?!\(\/)|<break\b([^<>]{0,100})>(?:<\/break>)?|<(\/?[a-z][a-z_]{2,20})\s?\/?>/gi;

const PAUSES: Record<string, number> = { pause: PAUSE_S, "short pause": 0.25, "long pause": 1, silence: PAUSE_S };
/** SSML's break strengths. */
const STRENGTHS: Record<string, number> = { none: 0, "x-weak": 0.1, weak: 0.25, medium: 0.5, strong: 0.75, "x-strong": 1 };

const pause = (n: number): Piece => ({ kind: "pause", seconds: Math.min(MAX_PAUSE_S, n) });

function readTag(m: RegExpMatchArray): Piece | null {
  const [raw, bracket, amount, unit, ssml, angle] = m;
  if (ssml !== undefined) {
    const time = /\btime\s?=\s?["']?(\d{0,5}(?:\.\d{1,3})?)(ms|s)\b/i.exec(ssml);
    if (time?.[1]) return pause(Number(time[1]) / (time[2]!.toLowerCase() === "ms" ? 1000 : 1));
    const strength = /\bstrength\s?=\s?["']?([a-z-]{1,10})/i.exec(ssml)?.[1]?.toLowerCase() ?? "";
    return pause(Object.hasOwn(STRENGTHS, strength) ? STRENGTHS[strength]! : PAUSE_S);
  }
  const name = (bracket ?? angle)!.toLowerCase().replace(/\s+/g, " ").trim();
  if (Object.hasOwn(PAUSES, name) && bracket !== undefined) {
    return pause(amount === undefined ? PAUSES[name]! : Number(amount) / (unit?.toLowerCase() === "ms" ? 1000 : 1));
  }
  if (amount !== undefined) return null;
  // "[/whisper]" goes back to the plain read.
  const closes = name.startsWith("/");
  const known = closes ? name.slice(1) : name;
  if (!Object.hasOwn(ALIASES, known)) return null;
  return { kind: "tag", tag: closes ? "normal" : ALIASES[known]!, raw };
}

/** A line as words, pauses and tags, in order. Anything unknown stays words. */
export function parseTags(text: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  for (const m of text.matchAll(TAG)) {
    const piece = readTag(m);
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
  const f = Object.hasOwn(FAMILIES, family) ? FAMILIES[family] : undefined;
  if (!f) return [];
  return [...SOUND_TAGS.filter((t) => f.sounds[t]), ...STYLE_TAGS.filter((t) => f.styles[t])];
}

export class TagError extends Error {}

/** Turn a line into what its model should be given. The plan can be empty of
 *  words, when the line was only tags: `hasWords` says. */
export function planSpeech(text: string, family: string): SpeechPlan {
  const parsed = parseTags(text);
  if (parsed.every((p) => p.kind === "text")) return { pieces: [{ text }], left_out: [] };

  const own = Object.hasOwn(OWN_TAGS, family) ? OWN_TAGS[family] : undefined;
  const f: FamilyTags = (Object.hasOwn(FAMILIES, family) ? FAMILIES[family] : undefined) ?? { sounds: {}, styles: {} };
  const left = new Set<PerformanceTag>();
  const pieces: SpokenPiece[] = [];
  let words = "";
  let sounds = false;
  let style = "";
  let silence = 0;

  const flush = () => {
    if (WORDS.test(stripTags(words)) || sounds) pieces.push({ text: style + words.trim() });
    words = "";
    sounds = false;
  };

  for (const p of parsed) {
    if (p.kind === "text") {
      words = words ? join(words, p.text) : pieces.length || style ? join("", p.text) : p.text;
    } else if (p.kind === "pause") {
      flush();
      const s = Math.min(p.seconds, MAX_TOTAL_PAUSE_S - silence);
      silence += s;
      if (s > 0) pieces.push({ pause_s: s });
    } else if (own?.test(p.raw)) {
      words += p.raw;
      sounds = true;
    } else if (p.tag === "normal") {
      if (style) flush();
      style = "";
    } else if ((STYLE_TAGS as readonly string[]).includes(p.tag)) {
      const prefix = f.styles[p.tag as StyleTag];
      if (!prefix) {
        left.add(p.tag);
        continue;
      }
      if (prefix !== style) flush();
      style = prefix;
    } else {
      const native = f.sounds[p.tag as SoundTag];
      if (!native) {
        left.add(p.tag);
        continue;
      }
      words = `${words}${!words || /\s$/.test(words) ? "" : " "}${native}`;
      sounds = true;
    }
  }
  flush();

  const spoken = pieces.filter((p) => "text" in p).length;
  if (spoken > MAX_PARTS) throw new TagError(`Too many pauses and styles in one line: it splits into ${spoken} parts, and ${MAX_PARTS} is the most.`);
  return { pieces, left_out: [...left] };
}

export const hasWords = (plan: SpeechPlan): boolean => plan.pieces.some((p) => "text" in p);

/** Why a plan with no words cannot be read. */
export function noWords(plan: SpeechPlan): string {
  return plan.left_out.length
    ? `Nothing left to read: this model can't do ${plan.left_out.map((t) => `[${t}]`).join(", ")}.`
    : "This line has no words to read.";
}

/** The tags in a text that a family cannot perform, each once. */
export function leftOut(text: string, family: string): PerformanceTag[] {
  const own = Object.hasOwn(OWN_TAGS, family) ? OWN_TAGS[family] : undefined;
  const can = new Set<string>(["normal", ...tagsFor(family)]);
  const out = new Set<PerformanceTag>();
  for (const p of parseTags(text)) if (p.kind === "tag" && !can.has(p.tag) && !own?.test(p.raw)) out.add(p.tag as PerformanceTag);
  return [...out];
}

/**
 * For text read a sentence at a time: a style goes on until another one, so
 * each sentence after it has to be given it again. A pause with no words of
 * its own waits for the sentence after it.
 */
export class TagCarry {
  private style: StyleTag | null = null;
  private held = "";

  /** The sentence to read, or null when there is nothing in it to read yet. */
  next(sentence: string): string | null {
    const pieces = parseTags(sentence);
    const text = `${this.held}${this.style ? `[${this.style}] ` : ""}${sentence}`;
    for (const p of pieces) {
      if (p.kind !== "tag") continue;
      if (p.tag === "normal") this.style = null;
      else if ((STYLE_TAGS as readonly string[]).includes(p.tag)) this.style = p.tag as StyleTag;
    }
    const sound = pieces.some((p) => p.kind === "tag" && (SOUND_TAGS as readonly string[]).includes(p.tag));
    if (sound || WORDS.test(stripTags(sentence))) {
      this.held = "";
      return text;
    }
    // The style is added again in front of the next one.
    const silent = pieces.reduce((s, p) => s + (p.kind === "pause" ? p.seconds : 0), 0);
    if (silent) this.held = `${this.held}[pause ${Math.min(MAX_PAUSE_S, silent)}s] `.slice(-200);
    return null;
  }
}
