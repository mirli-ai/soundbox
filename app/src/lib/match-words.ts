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

/** `startsWords`, where a plural also finds the one word: "doors" finds Door.
 *  The singular has to be the whole word, or "cars" would find Cartoon. */
function namesWords(text: string, words: string[]): boolean {
  const own = new Set(queryWords(text));
  return words.every((w) =>
    startsWords(text, [w]) || (w.endsWith("s") && own.has(w.slice(0, -1))) || (w.endsWith("es") && own.has(w.slice(0, -2))));
}

/**
 * The collections a search is about. `texts` is the collection's own names,
 * then one text per sample that starts with those names.
 *
 * The name has to start with one of the words, and the rest have to be there
 * too: "heavy rain" finds Rain, but "door slam" does not find Wind for having
 * a gust that slams a door. The end of a name is enough when nothing starts
 * that way, so "steps" finds Footsteps, but "cat" does not find Notification.
 * Scripts that do not put spaces between words match anywhere. With `anySample`, for when the sound list
 * has no real match, a sample with every word is enough.
 */
export function matchCollections<T extends { texts: string[] }>(rows: T[], words: string[], anySample: boolean): T[] {
  const inSample = (row: T) => row.texts.slice(1).some((text) => namesWords(text, words));
  const named = rows.filter((row) =>
    namesWords(row.texts[0], words) || (words.some((w) => namesWords(row.texts[0], [w])) && inSample(row)));
  if (named.length) return named;
  const partly = rows.filter((row) => {
    const own = queryWords(row.texts[0]);
    return words.every((w) => own.some((o) => (/^[a-z0-9]+$/.test(w) ? o.endsWith(w) || o.endsWith(`${w}s`) : o.includes(w))));
  });
  if (partly.length || !anySample) return partly;
  const close = rows.filter(inSample);
  return close.length ? close : rows.filter((row) => row.texts.some((text) => matchesWords(text, words)));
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
