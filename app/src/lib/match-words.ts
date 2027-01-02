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
  return [...new Set(splitWords(fold(query)))];
}

function splitWords(folded: string): string[] {
  return folded.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
}

const hasOther = (own: string[], word: string) => otherNumber(word).some((o) => own.includes(o));

/** The other number of an English word, as it might be spelled: "knives" gives
 *  "knife" and "leaf" gives "leaves". A regular plural already has the word in
 *  it, so "door" gives nothing. Wrong guesses are no words, and find nothing. */
const otherForms = new Map<string, string[]>([["news", []], ["new", []]]);
/** The words that change f to v. Listed, or "caves" would find Cafe. */
const F_TO_V = /^(?:cal|hal|dwar|el|hoo|kni|lea|li|loa|scar|sel|shea|shel|thie|wi|whar|wol)(?:fe?|ves)$/;
function otherNumber(word: string): string[] {
  let forms = otherForms.get(word);
  if (!forms) {
    forms = [];
    if (/^[a-z]{2,}[^s\W\d_]s$/.test(word)) forms.push(word.slice(0, -1));
    if (/^[a-z]+(?:s|x|z|ch|sh|[a-z]{2}o)es$/.test(word)) forms.push(word.slice(0, -2));
    if (/^[a-z]{2,}ies$/.test(word)) forms.push(`${word.slice(0, -3)}y`);
    if (F_TO_V.test(word) && word.endsWith("ves")) forms.push(`${word.slice(0, -3)}f`, `${word.slice(0, -3)}fe`);
    if (/^[a-z]+[^aeiou\W\d_]y$/.test(word)) forms.push(`${word.slice(0, -1)}ies`);
    if (F_TO_V.test(word) && !word.endsWith("ves")) forms.push(word.replace(/fe?$/, "ves"));
    otherForms.set(word, forms);
  }
  return forms;
}

/** One word or its plural: "door" and "doors", "knife" and "knives". */
export function sameWord(a: string, b: string): boolean {
  return a === b || otherNumber(a).includes(b) || otherNumber(b).includes(a);
}

/** Whether the text has every word, or its other number as a whole word:
 *  "boxes" finds Box, but "cars" does not find Cartoon. No words match everything. */
export function matchesWords(text: string, words: string[]): boolean {
  if (!words.length) return true;
  const t = fold(text);
  return words.every((w) => t.includes(w) || (otherNumber(w).some((o) => t.includes(o)) && hasOther(splitWords(t), w)));
}

/** Whether the text has every word as it was typed, whole or in part. */
export function hasTyped(text: string, words: string[]): boolean {
  const t = fold(text);
  return words.every((w) => t.includes(w));
}

/** Whether every word starts a word of the text, so "rain" ranks "Rain on
 *  tin" above "Train passing". Its other number counts as a whole word. */
export function startsWords(text: string, words: string[]): boolean {
  const own = splitWords(fold(text));
  return words.every((w) => own.some((o) => o.startsWith(w)) || hasOther(own, w));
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
  const inSample = (row: T) => row.texts.slice(1).some((text) => startsWords(text, words));
  const named = rows.filter((row) =>
    startsWords(row.texts[0], words) || (words.some((w) => startsWords(row.texts[0], [w])) && inSample(row)));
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
