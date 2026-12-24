// Has the caller finished, or are they only pausing? Silence alone can't tell:
// "I was thinking we could ... talk about owls" has a 700 ms hole in it. The
// words can: nobody ends a sentence on "could", "and" or "the". When what was
// heard so far ends like that, the worker waits longer before it answers
// (`vad.endpointMaxMs` instead of `vad.endpointMs`).
//
// English only, and deliberately small: a wrong "unfinished" costs under a
// second of extra wait, a wrong "finished" cuts the caller off.

const OPEN_ENDED = new Set([
  // articles and possessives want a noun
  "a", "an", "the", "my", "your", "our", "their",
  // joining words want another clause
  "and", "but", "or", "because", "if", "while", "than", "although", "unless", "whether",
  // prepositions want an object
  "of", "to", "for", "with", "from", "into", "about",
  // helpers want a verb or a complement
  "is", "are", "was", "were", "am", "could", "would", "should", "can", "will",
  "i'm", "it's", "that's", "there's", "let's", "i", "we", "they",
  // thinking out loud
  "um", "uh", "er", "hmm", "like", "well",
]);

/** @param {string} text the transcript so far  @param {string} [language] the speech-to-text language */
export function looksUnfinished(text, language = "en") {
  if (!String(language).toLowerCase().startsWith("en")) return false;
  const raw = String(text ?? "").trim();
  if (!raw) return false;
  if (/(,|;|:|-|–|—|\.\.\.|…)$/.test(raw)) return true;
  const words = raw.toLowerCase().replace(/[^\p{L}\p{N}'’\s]/gu, " ").replace(/’/g, "'").trim().split(/\s+/);
  return OPEN_ENDED.has(words.at(-1) ?? "");
}
