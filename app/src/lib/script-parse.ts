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
import { aroundTags, parseTags } from "../../../server/src/speech/tags";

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
const CJK_ANY = new RegExp(`[${CJK}]`, "u");
const CJK_END = new RegExp(`[${CJK}]$`, "u");
const CJK_START = new RegExp(`^[${CJK}，、；]`, "u");
/** A mark before or after a line break says where the words part. */
const MARK_END = /[。！？，、；：」』）】》]$/;
const MARK_START = /^[。！？，、；：」』）》]/;

/**
 * Rows back into running text where a line was only wrapped. A space is right
 * between English words; between Chinese ones it is not. A short row with no
 * mark at its end is a title or an item of a list, and stays apart.
 */
function joinWraps(text: string): string {
  if (!CJK_ANY.test(text)) return text;
  const rows = text.split("\n").map((r) => r.trim());
  const longest = rows.reduce((most, r) => Math.max(most, r.length), 0);
  let out = rows[0]!;
  for (let i = 1; i < rows.length; i++) {
    const before = rows[i - 1]!;
    const row = rows[i]!;
    const full = before.length >= 12 && before.length >= longest * 0.7;
    const wrapped =
      (MARK_END.test(before) && row !== "") ||
      (before !== "" && MARK_START.test(row)) ||
      (full && CJK_END.test(before) && CJK_START.test(row));
    out += wrapped ? row : `\n${row}`;
  }
  return out;
}

/** The performance tags a text opens with, and what comes after them. */
function leadingTags(text: string): [tags: string, rest: string] {
  if (!/^\s*[[<]/.test(text)) return ["", text];
  let at = 0;
  let end = 0;
  for (const p of parseTags(text)) {
    if (p.kind === "text" && p.text.trim()) break;
    at += p.kind === "text" ? p.text.length : p.raw.length;
    if (p.kind !== "text") end = at;
  }
  return [text.slice(0, end).trim(), text.slice(end).trim()];
}

/** 【laugh】, as a Chinese keyboard types it, is the tag "[laugh]". Before a
 *  colon it is a name. */
function plainTags(text: string): string {
  return text.replace(/【([^【】]{1,40})】(?!\s*[：:])/g, (raw, name: string) => {
    const [tag, rest] = leadingTags(`[${name}]`);
    return tag && !rest ? tag : raw;
  });
}

/** White space down to single spaces, and none where a Chinese line wrapped. */
function tidy(text: string): string {
  return joinWraps(text).replace(/\s+/g, " ").trim();
}

/** What goes on with the sentence before it: 小明问。 after “你听到了吗？”, and
 *  whatever follows a …… in the middle of a sentence. */
const CJK_SAID = new RegExp(`^[${CJK}]{1,10}?(?:说|說|问|問|道|喊|叫|答)(?:[，。！？]|$)`, "u");

/** Prose into sentences. Abbreviations and decimals are left alone; a
 *  sentence ends at . ! ? or … followed by whitespace and a capital, a
 *  quote, or the end, and at 。！？ wherever they are. */
export function splitSentences(text: string): string[] {
  return aroundTags(text, sentences, (s) => s, (_, s) => s);
}

/** `splitSentences`, with each performance tag ("[pause 1.5s]") as one word. */
function sentences(text: string): string[] {
  const out: string[] = [];
  const normalised = tidy(text);
  const cjk = CJK_ANY.test(normalised);
  // ……你走吧。 opens with its pause, which is kept.
  const re = cjk
    ? /[.!?…。！？]*[^.!?…。！？]+(?:[.!?…。！？]+["'”’)\]」』）】》]*|$)/g
    : /[^.!?…。！？]+(?:[.!?…。！？]+["'”’)\]」』）】》]*|$)/g;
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
  return aroundTags(line, (l) => cutLong(l, maxChars), (s) => s, (_, s) => s);
}

function cutLong(line: string, maxChars: number): string[] {
  if (line.length <= maxChars) return [line];
  const cut = /[,;:—–-]\s|[，；：、。！？]+[”’」』）】》]*/g;
  let best = -1;
  let m: RegExpExecArray | null;
  const target = line.length / 2;
  while ((m = cut.exec(line)) !== null) {
    const at = m.index + (/\s$/.test(m[0]) ? 1 : m[0].length);
    if (at >= line.length) continue;
    // 10：30 and 1，000 are one thing.
    if (!/\s$/.test(m[0]) && /\p{Nd}/u.test(line[m.index - 1] ?? "") && /\p{Nd}/u.test(line[at] ?? "")) continue;
    if (best === -1 || Math.abs(at - target) < Math.abs(best - target)) best = at;
  }
  if (best <= 0) {
    // No clause boundary: fall back to the space nearest the middle, or to a
    // place between two Chinese characters when that is nearer.
    const space = line.lastIndexOf(" ", Math.floor(target));
    const between = cjkBreak(line, target);
    best = space > 0 && (between <= 0 || target - space <= Math.abs(between - target)) ? space : between;
    if (best <= 0) return [line];
  }
  const head = line.slice(0, best).trim();
  const tail = line.slice(best).trim();
  if (!head || !tail) return [line];
  return [...cutLong(head, maxChars), ...cutLong(tail, maxChars)];
}

/** Prose into lines. Paragraphs are blank-line separated; chapters start at a
 *  "Chapter", "Part", "Act" or "Scene" heading (the heading becomes its own
 *  line, so it can be read or deleted). */
export function splitIntoLines(
  text: string,
  mode: SplitMode,
  maxChars = DEFAULT_MAX_CHARS,
): string[] {
  const cleaned = plainTags(text.replace(/\r\n?/g, "\n").trim());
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
        if (current.length) units.push(joinWraps(current.join("\n")).replace(/\n/g, " "));
        current = [];
        units.push(line);
      } else {
        current.push(line);
      }
    }
    if (current.length) units.push(joinWraps(current.join("\n")).replace(/\n/g, " "));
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
const DIRECTION = /^\s*(?:[([].*[)\]]|（[^）]*）)\s*$/;
/** Directions and nothing else, in a row with tags. */
const ONLY_DIRECTIONS = /^(?:\[[^[\]]*\]|\([^()]*\)|（[^（）]*）|\s)*$/;
/** 【第一章】 on its own may be a heading, so it is read rather than dropped. */
const BRACKETED = /^\s*【[^】]*】\s*$/;
/** 小红：… / 小红（低声）：… / 服务员A: … / 【小红】… and, before the full-width
 *  colon only, MARA：… Up to eight characters, so a clause is not a name. */
const CUE_CJK = new RegExp(
  `^\\s*(?:【([^】]{1,20})】(?:\\s*[：:])?|([${CJK}]{1,10}(?:[·・][${CJK}]{1,10}){1,3}|[${CJK}][${CJK}A-Za-z0-9·]{0,7}|[A-Za-z][A-Za-z.' -]{0,39}(?=\\s*(?:[（(][^）)]*[）)])?\\s*：))\\s*(?:[（(][^）)]*[）)])?\\s*[：:])\\s*(.+)$`,
  "u",
);
/** 小红说：“…” names 小红. The manner (轻声) goes with the verb. A lone 道 is
 *  not here: it ends names as well (王明道). */
const CJK_VERB =
  /(?:(?:[低小大轻輕高柔沉厉厲颤顫齐齊][声聲]|[笑哭][着著]|皱眉|皺眉|点头|點頭|摇头|搖頭|[冷微苦大]笑|[叹嘆][气氣])(?:[说說问問喊叫答]?道|[说說问問喊叫答])|(?:回答|解释|解釋|补充|補充)道|[说說问問喊笑答叫写寫]道|回答|心想|大喊|大叫|[说說问問喊叫答])$/;
/** These end names too: 叶问. */
const VERB_IN_NAME = /(?:[问問喊叫答]|大喊|大叫)$/;
/** Words that make it a clause (他对我说, 原因很简单), wherever they stand. */
const CLAUSE_WORD =
  /[他她它我你您咱谁誰的是了着著很这這那哪只们們]|大家|有人|然后|然後|接着|于是|於是|突然|忽然|连忙|連忙|急忙|立刻|马上|馬上|继续|繼續|终于|終於|后来|後來|最后|最後/;
/** These are in names too (李有才, 向阳), so only a longer one is a clause. */
const CLAUSE_WORD_LONG = /[有在对對向把被给給让讓跟不没沒就都也还還又再过過得地个個想]/;
/** 小明又说: one of these before the verb is no part of a name. */
const ADVERB_END = /(?:[又也都就还還再才便忙急怒冷]|(.)\1)$/;
/** Labels that are not people. */
const LABEL =
  /^(?:注|注意|提示|备注|備註|说明|說明|例如|比如|譬如|原因|结果|結果|答案|结论|結論|总之|總之|问题|問題|时间|時間|地点|地點|日期|地址|电话|電話|来源|來源|作者|译者|譯者|人物|场景|場景|标题|標題|[请請].+|.*如下|.*提示|第.+[章节節幕场場部回卷].*)$/;
/** 我妈 and 张三的妈妈 are people, whatever the words in them. */
const KIN =
  /^(?:我|\p{Script=Han}{2,3}的)(?:[妈媽爸哥姐弟妹]|妈妈|媽媽|爸爸|爷爷|爺爺|奶奶|哥哥|姐姐|弟弟|妹妹|老公|老婆|丈夫|妻子|儿子|兒子|女儿|女兒)$/u;
/** 彼は: a Japanese particle after a noun. */
const PARTICLE = /[\p{Script=Han}\p{Script=Katakana}ー][はがをにで]/u;

/** Whether `name` can only be a name. A line wrongly left as narration is
 *  still read whole; one wrongly cast loses the words before the colon. */
function isCjkName(name: string): boolean {
  if (KIN.test(name)) return true;
  // 阿尔伯特·爱因斯坦: a dot is only ever in a name.
  if (/[·・]/.test(name)) return true;
  return (
    name !== "" &&
    !LABEL.test(name) &&
    !CLAUSE_WORD.test(name) &&
    !(name.length > 3 && CLAUSE_WORD_LONG.test(name)) &&
    !(name.length > 2 && /想$/.test(name)) &&
    !PARTICLE.test(name)
  );
}

/** The speaker and words of a Chinese or Japanese cue, or null if `row` has none. */
function cjkCue(row: string): { speaker: string; text: string } | null {
  const m = CUE_CJK.exec(row);
  if (!m) return null;
  const text = m[3] ?? "";
  const written = (m[1] ?? m[2] ?? "").trim();
  // 下午3:30 is a time.
  if (/\p{Nd}$/u.test(written) && /^\p{Nd}/u.test(text)) return null;
  // A name in Latin letters, or one the writer put in brackets.
  if (/^[A-Za-z]/.test(written)) return { speaker: titleCase(written), text };
  if (m[1]) return LABEL.test(written) ? null : { speaker: written, text };
  const quote = /^[“「『"]/.test(leadingTags(text)[1]);
  let speaker = written.replace(CJK_VERB, "");
  // 叶问 is a name; 叶 with a verb after it is not.
  if (speaker.length < 2 && VERB_IN_NAME.test(written)) speaker = written;
  if (!isCjkName(speaker)) return null;
  if (speaker === written) {
    // 小红道：“…” may be 小红 speaking or a name, so nobody is cast.
    return quote && written.length > 2 && /道$/.test(written) ? null : { speaker, text };
  }
  // With a verb it is a sentence: only the quoted words are spoken. Past three
  // characters there is likely more than a name before the verb.
  if (speaker.length < 2 || speaker.length > 3 || (speaker.length > 2 && ADVERB_END.test(speaker))) return null;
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
  const cleaned = plainTags(text.replace(/\r\n?/g, "\n").trim());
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
    // "[whisper] Come in" and "[pause 2s]" are performed, not a cue or a
    // direction. Behind the tags there may be either.
    const [tags, rest] = leadingTags(row);
    const pieces = /[[<]/.test(row) ? parseTags(row) : [];
    const performed = pieces.flatMap((p) => (p.kind === "text" ? [] : [p.raw]));
    const words = pieces.flatMap((p) => (p.kind === "text" ? [p.text] : []));
    if (performed.length ? ONLY_DIRECTIONS.test(words.join(" ")) : DIRECTION.test(row)) {
      push(pendingCue, performed.join(" "));
      continue;
    }
    if (BRACKETED.test(row)) {
      push(null, row);
      pendingCue = null;
      continue;
    }
    const inline = CUE_INLINE.exec(rest);
    if (inline) {
      push(titleCase(inline[1] ?? inline[2] ?? ""), `${tags} ${inline[3] ?? ""}`);
      cueLines++;
      pendingCue = null;
      continue;
    }
    const cjk = cjkCue(rest);
    if (cjk) {
      push(cjk.speaker, `${tags} ${cjk.text}`);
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
