/**
 * Audiobooks: dialogue-only casting inside a paragraph.
 *
 * A paragraph cast to a character often mixes dialogue with narration:
 *
 *   "The oil delivery was late," she said. "Blame the boat, not me."
 *
 * The character should read only the quoted words; "she said" belongs to the
 * narrator, as it would with a human cast. ElevenLabs Studio does the same
 * thing with a voice per text selection inside one paragraph (see
 * docs/audiobooks/research-elevenlabs.md, "Per-selection voice").
 *
 * `dialogueParts` splits such a paragraph into ordered narration and dialogue
 * pieces. The renderer voices each piece separately and the service joins
 * them into one clip, with a pause chosen by `partGapS`, so the paragraph
 * keeps one clip, one take and one read-along entry.
 *
 * A tag that only says who is talking ("she said", "said Scrooge", "returned
 * the nephew gaily") is left out by default: the character's voice already
 * says who it is, and narrating it in a second voice breaks one speech into
 * three takes ("Bah!" / said Scrooge. / "Humbug!"), each with its own falling
 * end. The quotes either side join into one line read in one take. That is
 * what full-cast, radio-style productions do; multicast audiobooks that keep
 * the tags in the narrator's voice exist too (the American Gods
 * multi-narrator edition), so `keepTags` brings that back. A tag with more
 * in it ("said Tobias from the gallery door") is narration and stays.
 */

import { splitDialogue } from "../llm/characters.js";
import { aroundTags, MASKED } from "../speech/tags.js";

/** One piece of a paragraph, spoken by one voice on one model. */
export interface SpokenPart {
  text: string;
  voice_id: string | null;
  model: string;
}

export interface DialoguePiece {
  text: string;
  /** true = inside quotes (the character's line), false = narration. */
  quote: boolean;
}

/** Quote marks the splitter recognises, stripped before speaking. */
const OPEN = /^["“‘]/u;
const CLOSE = /["”’]$/u;
/** Joining punctuation an attribution starts with after a quote (", she said"). */
const LEADING_GLUE = /^[\s,;:—–-]+/u;

/** Verbs a speech tag is built on. */
const TAG_VERB =
  "said|says|asked|replied|returned|answered|whispered|shouted|muttered|murmured|called|cried|exclaimed|added|went on|continued|repeated|insisted|demanded|snapped|retorted|observed|yelled";
/** Who the tag names: a pronoun, a name ("Mara", "Uncle Tom"), a possessive
 *  ("Scrooge's nephew") or a short noun phrase ("the nephew", "his sister"). */
const TAG_WHO =
  "(?:[Hh]e|[Ss]he|[Tt]hey|I|[Ww]e|[Yy]ou|[Ii]t" +
  "|[A-Z][\\p{L}-]+(?:\\s[A-Z][\\p{L}-]+)?(?:[’']s\\s\\p{Ll}+)?" +
  "|(?:the|his|her|their|my|our|its)\\s\\p{Ll}+(?:\\s\\p{Ll}+)?)";
/** A whole narration piece that is only a tag, with an optional -ly adverb:
 *  "said Scrooge.", "she said,", "Mara asked.", "returned the nephew gaily." */
const BARE_TAG = new RegExp(
  `^(?:(?:${TAG_VERB})\\s+${TAG_WHO}|${TAG_WHO}\\s+(?:${TAG_VERB}))(?:\\s+\\p{L}+ly)?\\s*[.,;:!?—–-]*$`,
  "u",
);

/** True when a narration piece only says who is talking. */
export function isBareTag(narration: string): boolean {
  return BARE_TAG.test(narration.replace(LEADING_GLUE, "").trim());
}

/**
 * Join two pieces of one speech once the tag between them is gone. A comma
 * the tag hung on becomes a full stop before a new sentence ("I do," + "Merry
 * Christmas!" → "I do. Merry Christmas!") and goes when the sentence carries
 * on ("I think," + "that we should go." → "I think that we should go.").
 * After a full stop, question or exclamation the next part gets a capital
 * ("Nephew!" + "keep Christmas" → "Nephew! Keep Christmas").
 */
function joinSpeech(a: string, b: string): string {
  if (/[,;:—–-]$/u.test(a)) {
    const head = a.replace(/[\s,;:—–-]+$/u, "");
    return /^\p{Lu}/u.test(b) ? `${head}. ${b}` : `${head} ${b}`;
  }
  // A quote that ended a sentence before the tag ("Nephew!" returned the
  // uncle, "keep Christmas…") leaves the next one starting in lowercase.
  if (/[.!?…]["”’)]*$/u.test(a)) return `${a} ${b.replace(/^\p{Ll}/u, (c) => c.toUpperCase())}`;
  return `${a} ${b}`;
}

/**
 * Split a paragraph into narration and dialogue pieces, or null when there is
 * nothing to split (no quotes, or no narration around them). Quote marks are
 * removed from the dialogue, and the comma or dash that glues an attribution
 * to its quote is removed from the narration, so neither voice reads stray
 * punctuation. Bare speech tags are dropped and the quotes either side joined
 * unless `keepTags` is set; a paragraph that was only quotes and tags comes
 * back as quote pieces alone, so the character never reads "said X".
 *
 * A performance tag with no words of its own goes with the piece after it:
 * `[whisper] "Come in," she said.` is a whispered quote.
 */
export function dialogueParts(text: string, opts: { keepTags?: boolean } = {}): DialoguePiece[] | null {
  const parts = aroundTags(text, (masked) => partsOf(masked, opts) ?? [], (p) => p.text, (p, t) => ({ ...p, text: t }));
  return parts.length ? parts : null;
}

/** `text` with each performance tag as `aroundTags` masks it. */
function partsOf(text: string, opts: { keepTags?: boolean }): DialoguePiece[] | null {
  const raw = splitDialogue(text);
  if (!raw.some((p) => p.quote) || !raw.some((p) => !p.quote)) return null;
  const out: DialoguePiece[] = [];
  let dropped = false;
  let joinNext = false;
  /** Performance tags waiting for words to go with. */
  let held = "";
  for (const p of raw) {
    let t = p.quote ? p.text.replace(OPEN, "").replace(CLOSE, "").trim() : p.text.replace(LEADING_GLUE, "").trim();
    // A narration piece of punctuation only (a lone "." after a quote) adds nothing to read.
    const marks = (t.match(MASKED) ?? []).join(" ");
    if (!/[\p{L}\p{N}]/u.test(t)) {
      if (marks) held = `${held}${marks} `;
      continue;
    }
    if (!p.quote && !opts.keepTags && isBareTag(marks ? t.replace(MASKED, "").replace(/\s+/g, " ") : t)) {
      if (marks) held = `${held}${marks} `;
      dropped = true;
      joinNext = true;
      continue;
    }
    t = held + t;
    held = "";
    const prev = out[out.length - 1];
    // The quotes either side of a dropped tag are one speech: one piece, one take.
    if (p.quote && joinNext && prev?.quote) prev.text = joinSpeech(prev.text, t);
    else out.push({ text: t, quote: p.quote });
    joinNext = false;
  }
  if (held && out.length) out[out.length - 1]!.text += ` ${held.trim()}`;
  if (!out.some((p) => p.quote)) return null;
  // Only quotes left: nothing to split, unless a tag was taken out of them.
  if (!out.some((p) => !p.quote)) return dropped ? out : null;
  return out;
}

/**
 * Pause after a piece, by how it ends. A comma or dash is a breath inside a
 * sentence; a full stop, question or exclamation ends one. The figures are
 * our own choice for gapless joins, not from a published standard.
 */
export function partGapS(prev: string): number {
  const end = prev.trim().replace(/["”’)\]]+$/u, "");
  if (/[.!?…]$/u.test(end)) return 0.32;
  if (/[,;:—–-]$/u.test(end)) return 0.14;
  return 0.18;
}
