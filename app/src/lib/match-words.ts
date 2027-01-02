/**
 * Search by words: "door slam" finds "Wooden door, hard slam". Every word has
 * to be in the text, in any order, and part of a word is enough.
 */

/** Lower case without accents, so "cafe" and "café" find the same sounds. */
function fold(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase();
}

/** The words of a query, lower case. Punctuation separates words, so
 *  "sci-fi" is found by "sci fi" too. */
export function queryWords(query: string): string[] {
  return [...new Set(fold(query).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean))];
}

/** Whether the text has every word. No words match everything. */
export function matchesWords(text: string, words: string[]): boolean {
  if (!words.length) return true;
  const t = fold(text);
  return words.every((w) => t.includes(w));
}

/** Whether every word starts a word of the text, so "rain" ranks "Rain on
 *  tin" above "Train passing". */
export function startsWords(text: string, words: string[]): boolean {
  const starts = fold(text).split(/[^\p{L}\p{M}\p{N}]+/u);
  return words.every((w) => starts.some((s) => s.startsWith(w)));
}

/** The words left once a section's name is taken out: "ambience rain" looks for
 *  "rain" under Ambience, and "one shot" keeps everything under One-shots. A
 *  name still being typed counts from its start, so "amb" keeps Ambience but
 *  "shot" does not keep every one-shot there is. */
export function withoutLabel(words: string[], label: string): string[] {
  const same = (n: string, w: string) => n === w || n === `${w}s`;
  const name = queryWords(label);
  if (name.length && name.every((n) => words.some((w) => same(n, w)))) {
    return words.filter((w) => !name.some((n) => same(n, w)));
  }
  for (let k = Math.min(name.length, words.length); k > 0; k--) {
    const typed = words.slice(-k);
    if (typed.every((w, i) => (i === k - 1 ? name[i].startsWith(w) : same(name[i], w)))) return words.slice(0, -k);
  }
  return words;
}
