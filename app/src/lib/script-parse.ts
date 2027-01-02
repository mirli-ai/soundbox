/**
 * Turning pasted text into script lines, locally and deterministically.
 *
 * Two jobs. `splitIntoLines` cuts prose into lines by sentence, paragraph or
 * chapter, with a ceiling on characters per line so a text-to-speech model
 * never gets a paragraph it will rush. `autoCast` reads a screenplay or a
 * passage with dialogue and works out who says what: a speaker per line
 * where the text names one, and no speaker (the narrator) elsewhere.
 *
 * No model is involved. The rules are the ones a person would apply reading
 * the same page, and when the text has no cues at all the result is simply
 * the sentence split with nobody cast, which is still a script.
 */

import type { Voice } from "@/lib/api";

export type SplitMode = "sentence" | "paragraph" | "chapter";

export interface ParsedLine {
  /** The character's name as written, or null for narration. */
  speaker: string | null;
  text: string;
}

export interface AutoCastResult {
  lines: ParsedLine[];
  /** Distinct speakers, in order of first appearance. */
  characters: string[];
}

/** Characters per line past which a sentence-split line is cut again at a
 *  clause boundary. Long enough for a full sentence, short enough that no
 *  one line becomes a paragraph. */
export const DEFAULT_MAX_CHARS = 280;

const CHAPTER_HEADING = /^\s*(chapter|part|act|scene)\b[^\n]*$/im;
/** 第一章 / 第3幕 雨夜: short, and not a sentence. */
const CJK_HEADING = /^\s*第[\d零〇一二三四五六七八九十百千两]+[章节節幕场場部回卷][^。！？，]{0,24}$/;

/**
 * Chinese and Japanese put no space after a full stop or between words, so
 * the rules for them look at the characters. Text with none of these in it
 * parses exactly as it would without them.
 */
const CJK = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー々";
/** Marks only these scripts use. */
const CJK_MARK = "。！？，、；：「」『』（）【】《》";
/** Marks English uses too, where a space beside them may be meant. */
const SHARED_MARK = "…“”‘’";
/** The space a line break leaves between two characters, at least one of them
 *  Chinese or Japanese. */
const CJK_GAP = new RegExp(
  `(?<=[${CJK}${CJK_MARK}])\\s+(?=[${CJK}${CJK_MARK}${SHARED_MARK}])|(?<=[${SHARED_MARK}])\\s+(?=[${CJK}${CJK_MARK}])`,
  "gu",
);

/** White space down to single spaces, and none where the script has none. */
function tidy(text: string): string {
  return text.replace(CJK_GAP, "").replace(/\s+/g, " ").trim();
}

/** What goes on with the sentence before it: 小明问。 after “你听到了吗？”, and
 *  whatever follows a …… in the middle of a sentence. */
const CJK_SAID = new RegExp(`^[${CJK}]{1,10}?(?:说|說|问|問|道|喊|叫|答)(?:[，。！？：]|$)`, "u");
const CJK_ANY = new RegExp(`[${CJK}]`, "u");
const CJK_START = new RegExp(`^[${CJK}，、；]`, "u");

/** Prose into sentences. Abbreviations and decimals are left alone; a
 *  sentence ends at . ! ? or … followed by whitespace and a capital, a
 *  quote, or the end, and at 。！？ wherever they are. */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  const re = /[^.!?…。！？]+(?:[.!?…。！？]+["'”’)\]」』）】》]*|$)/g;
  const normalised = tidy(text);
  const cjk = CJK_ANY.test(normalised);
  if (!normalised) return out;
  let m: RegExpExecArray | null;
  while ((m = re.exec(normalised)) !== null) {
    const s = m[0].trim();
    if (!s) continue;
    // "Dr. Who" and "3.14": glue a piece that ended on an abbreviation or a
    // digit onto the next one. Likewise a quote that closed on ? or ! with
    // the attribution still to come ("Did you hear that?" asked Theo.): a
    // piece starting in lower case belongs to the sentence before it.
    const last = out[out.length - 1];
    if (last && ((/[。！？…][”’」』]+$/.test(last) && CJK_SAID.test(s)) || (/…$/.test(last) && CJK_START.test(s)) || (cjk && /\d\.$/.test(last) && /^\d/.test(s)))) {
      out[out.length - 1] = `${last}${s}`;
    } else if (
      last &&
      (/\b(?:[A-Z][a-z]?|Mr|Mrs|Ms|Dr|St|No|vs|etc)\.$/.test(last) ||
        /\d\.$/.test(last) ||
        (/["”’']$/.test(last) &&
          (/^[a-z]/.test(s) || /^[A-Z][a-z]+(?:\s[A-Z][a-z]+)?\s(?:said|asked|replied|whispered|shouted|muttered|called|answered|cried|added|went on)\b/.test(s))))
    ) {
      out[out.length - 1] = `${last} ${s}`;
    } else {
      out.push(s);
    }
  }
  return out;
}

/** The place nearest `target` between two Chinese or Japanese characters. */
function cjkBreak(line: string, target: number): number {
  const pair = new RegExp(`(?<=[${CJK}])(?=[${CJK}])`, "gu");
  let best = -1;
  for (const m of line.matchAll(pair)) {
    if (best === -1 || Math.abs(m.index - target) < Math.abs(best - target)) best = m.index;
  }
  return best;
}

/** Cut a line longer than `maxChars` at the clause boundary (comma,
 *  semicolon, dash) nearest the middle, repeatedly, so a long sentence
 *  becomes two readable breaths rather than one truncated one. */
export function limitLength(line: string, maxChars: number): string[] {
  if (line.length <= maxChars) return [line];
  const cut = /[,;:—–-]\s|[，；：、。！？]+[”’」』）】》]*/g;
  let best = -1;
  let m: RegExpExecArray | null;
  const target = line.length / 2;
  while ((m = cut.exec(line)) !== null) {
    const at = m.index + (/\s$/.test(m[0]) ? 1 : m[0].length);
    if (at >= line.length) continue;
    if (best === -1 || Math.abs(at - target) < Math.abs(best - target)) best = at;
  }
  if (best <= 0) {
    // No clause boundary: fall back to the space nearest the middle.
    const space = line.lastIndexOf(" ", Math.floor(target));
    best = space > 0 ? space : cjkBreak(line, target);
    if (best <= 0) return [line];
  }
  const head = line.slice(0, best).trim();
  const tail = line.slice(best).trim();
  if (!head || !tail) return [line];
  return [...limitLength(head, maxChars), ...limitLength(tail, maxChars)];
}

/** Prose into lines. Paragraphs are blank-line separated; chapters start at a
 *  "Chapter", "Part", "Act" or "Scene" heading (the heading becomes its own
 *  line, so it can be read or deleted). */
export function splitIntoLines(
  text: string,
  mode: SplitMode,
  maxChars = DEFAULT_MAX_CHARS,
): string[] {
  const cleaned = text.replace(/\r\n?/g, "\n").trim();
  if (!cleaned) return [];
  let units: string[];
  if (mode === "sentence") {
    units = splitSentences(cleaned);
  } else if (mode === "paragraph") {
    units = cleaned
      .split(/\n\s*\n/)
      .map(tidy)
      .filter(Boolean);
  } else {
    units = [];
    let current: string[] = [];
    for (const raw of cleaned.split("\n")) {
      const line = raw.trim();
      if (!line) continue;
      if (CHAPTER_HEADING.test(line) || CJK_HEADING.test(line)) {
        if (current.length) units.push(current.join(" ").replace(CJK_GAP, ""));
        current = [];
        units.push(line);
      } else {
        current.push(line);
      }
    }
    if (current.length) units.push(current.join(" ").replace(CJK_GAP, ""));
  }
  return units.flatMap((u) => limitLength(u, maxChars));
}

/* --------------------------------------------------------------- casting */

/** "MARA:" / "Mara:" / "MARA (whispering):" / "[Mara]" at the start of a
 *  line, with the text on the same line. */
const CUE_INLINE = /^\s*(?:\[([^\]]{1,40})\]|([A-Z][A-Za-z.' -]{0,39}?)(?:\s*\([^)]*\))?\s*:)\s*(.+)$/;
/** A screenplay cue on a line of its own: all caps, short, no sentence
 *  punctuation. The dialogue follows on the next lines. */
const CUE_ALONE = /^\s*([A-Z][A-Z0-9.' -]{1,30})(?:\s*\([^)]*\))?\s*$/;
/** Stage directions and parentheticals are not spoken. */
const DIRECTION = /^\s*(?:[([].*[)\]]|（[^）]*）|【[^】]*】)\s*$/;
/** 小红：… / 小红（低声）：… / 服务员A: … / 【小红】… and, before the full-width
 *  colon only, MARA：… Up to eight characters, so a clause is not a name. */
const CUE_CJK = new RegExp(
  `^\\s*(?:【([^】]{1,20})】|([${CJK}][${CJK}A-Za-z0-9·]{0,7}|[A-Za-z][A-Za-z.' -]{0,39}(?=\\s*(?:[（(][^）)]*[）)])?\\s*：))\\s*(?:[（(][^）)]*[）)])?\\s*[：:])\\s*(.+)$`,
  "u",
);
/** 小红说：“…” names 小红; 他说：“…” names nobody. */
const CJK_VERB = /(?:低声|低聲|小声|小聲|大声|大聲|轻声|輕聲|笑着|笑著)?(?:说道|說道|问道|問道|喊道|笑道|答道|回答|说|說|问|問|喊)$/;
const CJK_PRONOUN = /^(?:我|你|您|他|她|它|谁|誰|大家|有人)们?們?$/;

/** The speaker and words of a Chinese or Japanese cue, or null if `row` has none. */
function cjkCue(row: string): { speaker: string; text: string } | null {
  const m = CUE_CJK.exec(row);
  if (!m) return null;
  const text = m[3] ?? "";
  const written = (m[1] ?? m[2] ?? "").trim();
  // 下午3:30 is a time.
  if (/\d$/.test(written) && /^\d/.test(text)) return null;
  const speaker = written.replace(CJK_VERB, "");
  if (!speaker || CJK_PRONOUN.test(speaker)) return null;
  if (speaker === written) return { speaker: /^[A-Za-z]/.test(written) ? titleCase(written) : written, text };
  // With a verb it is a sentence: only the quoted words are spoken.
  const quoted = /^[“「『"]([^”」』"]+)[”」』"]\s*$/.exec(text);
  return quoted ? { speaker, text: quoted[1]! } : null;
}
/** "…," said Mara. / Mara said, "…" / "…" Mara asked. */
const ATTRIB_AFTER = /^[“"']([^”"']+)[”"'],?\s+(?:said|asked|replied|whispered|shouted|muttered|called|answered|cried|added|went on)\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)[^“"']*$/;
const ATTRIB_BEFORE = /^([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s+(?:said|asked|replied|whispered|shouted|muttered|called|answered|cried|added|went on),?\s*[“"']([^”"']+)[”"']/;
const ATTRIB_AFTER_INVERTED = /^[“"']([^”"']+)[”"'],?\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s+(?:said|asked|replied|whispered|shouted|muttered|called|answered|cried|added|went on)[^“"']*$/;

function titleCase(name: string): string {
  const trimmed = name.trim();
  if (trimmed !== trimmed.toUpperCase()) return trimmed;
  return trimmed
    .toLowerCase()
    .split(/(\s+|-)/)
    .map((w) => (w.length ? w[0]!.toUpperCase() + w.slice(1) : w))
    .join("");
}

/**
 * Who says what. Screenplay cues win where they are present (a name and a
 * colon, or a name alone on its line in capitals); otherwise dialogue in
 * quotes with a "said X" attribution is cast to X and everything else is
 * narration. Long lines are still cut at `maxChars`.
 */
export function autoCast(text: string, maxChars = DEFAULT_MAX_CHARS): AutoCastResult {
  const cleaned = text.replace(/\r\n?/g, "\n").trim();
  const lines: ParsedLine[] = [];
  const characters: string[] = [];
  const note = (speaker: string | null) => {
    if (speaker && !characters.includes(speaker)) characters.push(speaker);
  };
  const push = (speaker: string | null, body: string) => {
    const t = tidy(body);
    if (!t) return;
    note(speaker);
    for (const piece of limitLength(t, maxChars)) lines.push({ speaker, text: piece });
  };

  if (!cleaned) return { lines, characters };

  const rows = cleaned.split("\n");
  let pendingCue: string | null = null;
  let cueLines = 0;
  for (const raw of rows) {
    const row = raw.trim();
    if (!row) {
      pendingCue = null;
      continue;
    }
    if (DIRECTION.test(row)) continue;
    const inline = CUE_INLINE.exec(row);
    if (inline) {
      push(titleCase(inline[1] ?? inline[2] ?? ""), inline[3] ?? "");
      cueLines++;
      pendingCue = null;
      continue;
    }
    const cjk = cjkCue(row);
    if (cjk) {
      push(cjk.speaker, cjk.text);
      cueLines++;
      pendingCue = null;
      continue;
    }
    const alone = CUE_ALONE.exec(row);
    if (alone && row.length <= 32) {
      pendingCue = titleCase(alone[1] ?? "");
      cueLines++;
      continue;
    }
    if (pendingCue) {
      push(pendingCue, row);
      continue;
    }
    // Prose: split into sentences, cast the attributed quotes.
    for (const sentence of splitSentences(row)) {
      const after = ATTRIB_AFTER.exec(sentence) ?? ATTRIB_AFTER_INVERTED.exec(sentence);
      if (after) {
        push(after[2] ?? null, after[1] ?? "");
        continue;
      }
      const before = ATTRIB_BEFORE.exec(sentence);
      if (before) {
        push(before[1] ?? null, before[2] ?? "");
        continue;
      }
      push(null, sentence);
    }
  }

  // A text with cues on nearly every line is a screenplay; one with none is
  // prose. Either way the result stands. `cueLines` is kept for callers that
  // want to say which it was.
  void cueLines;
  return { lines, characters };
}

/**
 * A voice per character. A character whose name matches a voice (case
 * insensitive, on the whole name or its first word) gets that voice; the rest
 * are dealt distinct voices in order, wrapping only when there are more
 * characters than voices. Narration (null) gets no voice: the story's
 * default reads it.
 */
export function castVoices(
  characters: string[],
  voices: Pick<Voice, "id" | "name">[],
): Map<string, string | null> {
  const out = new Map<string, string | null>();
  if (voices.length === 0) {
    for (const c of characters) out.set(c, null);
    return out;
  }
  const taken = new Set<string>();
  const byName = (c: string) =>
    voices.find((v) => v.name.toLowerCase() === c.toLowerCase()) ??
    voices.find((v) => v.name.toLowerCase().split(/\s+/)[0] === c.toLowerCase().split(/\s+/)[0]);
  for (const c of characters) {
    const hit = byName(c);
    if (hit) {
      out.set(c, hit.id);
      taken.add(hit.id);
    }
  }
  let next = 0;
  for (const c of characters) {
    if (out.has(c)) continue;
    const free = voices.filter((v) => !taken.has(v.id));
    const pool = free.length ? free : voices;
    const v = pool[next % pool.length]!;
    next++;
    taken.add(v.id);
    out.set(c, v.id);
  }
  return out;
}

/** A short scene for an empty script: two speakers and a narrator, so the
 *  voice chips, the pause and the read-all flow all have something to do. */
export const SAMPLE_SCRIPT = `Mara: You said the door would be open.
Theo: I said it might be. There is a difference.
(pause)
Mara: Give me the key, then.
Narrator: Somewhere behind them, a lock turned on its own.`;
