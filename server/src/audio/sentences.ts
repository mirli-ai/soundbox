/**
 * Cut text that arrives in pieces into sentences to speak.
 *
 * For text a language model is still writing: each sentence can be read as
 * soon as it is complete. `splitSentences` (audiobook/import/text.ts) does the
 * same for text that is all there.
 *
 * It is one pass over the characters with no regular expression over the whole
 * buffer, because the text comes straight from a client.
 */

const ENDERS = new Set([".", "!", "?", "…", "।", "॥", "؟", "۔"]);
/** These end a sentence with no space after them. */
const CJK_ENDERS = new Set(["。", "！", "？"]);
const CLOSERS = new Set(['"', "'", "”", "’", ")", "]", "」", "』", "）"]);
const CLAUSE = new Set([",", ";", ":", "，", "、", "；", "：", "—", "،", "؛"]);
const ABBREVIATION = /(?:^|[\s("'“‘])(?:\p{Lu}|Mr|Mrs|Ms|Dr|St|Prof|Gen|Col|Capt|Lt|Sgt|Rev|Jr|Sr|vs|etc|e\.g|i\.e)\.$/u;
/** A list marker such as "1." on its own. */
const LIST_MARKER = /^\s*\d{1,3}\.$/;
const DIGIT = /\p{Nd}/u;
const SPEAKABLE = /[\p{L}\p{N}]/u;

/** A sentence longer than this is cut at a clause mark or a space. */
export const MAX_SENTENCE_CHARS = 600;
/** The longest tag worth keeping whole. */
const MAX_TAG_CHARS = 120;

const isSpace = (c: string): boolean => c === " " || c === "\n" || c === "\t" || c === "\r" || c === "\u00a0" || c === "\u3000";

export class SentenceBuffer {
  private text = "";
  /** Where the next push goes on from, so no character is read twice. */
  private at = 0;

  constructor(private readonly maxChars = MAX_SENTENCE_CHARS) {}

  /** Characters held back because their sentence is not finished. */
  get pending(): number {
    return this.text.length;
  }

  /** Add text; returns the sentences it completed. */
  push(text: string): string[] {
    const out: string[] = [];
    if (!text) return out;
    this.text += text;
    let start = 0;
    let i = this.at;
    while (i < this.text.length) {
      const end = this.boundary(start, i);
      if (end === "wait") break;
      if (end !== null && SPEAKABLE.test(this.text.slice(start, end))) {
        out.push(this.text.slice(start, end).trim());
        start = i = end;
      } else if ((end ?? i + 1) - start >= this.maxChars) {
        const cut = this.cut(start);
        const piece = this.text.slice(start, cut).trim();
        if (SPEAKABLE.test(piece)) out.push(piece);
        start = i = cut;
      } else {
        // Nothing to say yet ("..."): it stays with what follows.
        i = end ?? i + 1;
      }
    }
    this.text = this.text.slice(start);
    this.at = i - start;
    return out;
  }

  /** Everything still held, finished or not. */
  flush(): string | null {
    const rest = this.text.trim();
    this.text = "";
    this.at = 0;
    return SPEAKABLE.test(rest) ? rest : null;
  }

  /** Where the sentence ends if the character at `i` ends one, null if it
   *  does not, "wait" if only the next piece of text can tell. */
  private boundary(start: number, i: number): number | "wait" | null {
    const t = this.text;
    const c = t[i]!;
    if (c === "\n") return i + 1;
    const cjk = CJK_ENDERS.has(c);
    if (!cjk && !ENDERS.has(c)) return null;
    let end = i + 1;
    while (end < t.length && end - start < this.maxChars && (ENDERS.has(t[end]!) || CJK_ENDERS.has(t[end]!))) end++;
    while (end < t.length && end - start < this.maxChars && CLOSERS.has(t[end]!)) end++;
    // Marks up to the limit: it ends here, whatever follows.
    if (end - start >= this.maxChars) return end;
    // The next character may be another mark or a closing quote.
    if (end >= t.length) return "wait";
    if (cjk) return end;
    if (!isSpace(t[end]!)) return null;
    if (c === "." && end === i + 1) {
      const tail = t.slice(Math.max(start, i - 8), end);
      if (ABBREVIATION.test(tail) || LIST_MARKER.test(t.slice(start, Math.min(end, start + 12)))) return null;
    }
    return end + 1;
  }

  /** Whether the character at `i` is a comma or colon inside a number, as in
   *  1,000,000 or 10:30. */
  private inNumber(i: number): boolean {
    return DIGIT.test(this.text[i - 1] ?? "") && DIGIT.test(this.text[i + 1] ?? "");
  }

  /** Where to cut a sentence that has run past the limit: not inside a
   *  "[tag]" or a "<tag>", finished or not. */
  private cut(start: number): number {
    const at = this.roughCut(start);
    for (let i = at - 1; i > start && at - i < MAX_TAG_CHARS; i--) {
      const c = this.text[i]!;
      if (c === "]" || c === ">") break;
      if (c === "[" || c === "<") return i;
    }
    return at;
  }

  private roughCut(start: number): number {
    const limit = start + this.maxChars;
    // The character after the limit may not have arrived, so a mark that is
    // last and follows a digit is not trusted.
    const clause = (c: string, i: number) =>
      CLAUSE.has(c) && !this.inNumber(i) && !(i === this.text.length - 1 && DIGIT.test(this.text[i - 1] ?? ""));
    for (const wanted of [clause, isSpace]) {
      for (let i = limit - 1; i > start + this.maxChars / 2; i--) {
        if (wanted(this.text[i]!, i)) return i + 1;
      }
    }
    // Never between the halves of a surrogate pair.
    const code = this.text.charCodeAt(limit - 1);
    return code >= 0xd800 && code <= 0xdbff ? limit - 1 : limit;
  }
}
