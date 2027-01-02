/**
 * Search by words: "door slam" finds "Wooden door, hard slam". Every word has
 * to be in the text, in any order, and part of a word is enough.
 */

/** The words of a query, lower case. Punctuation separates words, so
 *  "sci-fi" is found by "sci fi" too. */
export function queryWords(query: string): string[] {
  return [...new Set(query.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean))];
}

/** Whether the text has every word. No words match everything. */
export function matchesWords(text: string, words: string[]): boolean {
  if (!words.length) return true;
  const t = text.toLowerCase();
  return words.every((w) => t.includes(w));
}

/** Whether every word starts a word of the text, so "rain" ranks "Rain on
 *  tin" above "Train passing". */
export function startsWords(text: string, words: string[]): boolean {
  const starts = text.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u);
  return words.every((w) => starts.some((s) => s.startsWith(w)));
}
