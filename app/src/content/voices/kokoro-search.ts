/**
 * Search and filters over the Kokoro voices on `/voices/languages`. Pure;
 * tested from server/test/siteVoices.test.ts.
 */

import { kokoroAttributes, matchesFacets, voiceSearchText } from "../../lib/voice-attributes";
import type { AttributeFilter, AttributeKey, Tagged } from "../../lib/voice-attributes";
import { KOKORO_LANGUAGES } from "./kokoro";

/** The attributes a Kokoro voice has, which are also the query string's keys. */
export const KOKORO_FILTER_KEYS = ["gender", "accent", "language"] as const satisfies readonly AttributeKey[];

interface SearchableVoice extends Tagged {
  id: string;
  /** Everything the search box matches, lower case. */
  words: string[];
}

/** Besides the reader's own word for it, so a shared search link works in any browser. */
const english = new Intl.DisplayNames(["en"], { type: "language" });

const VOICES: SearchableVoice[] = KOKORO_LANGUAGES.flatMap((language) =>
  language.voices.map(({ id }) => {
    const attributes = kokoroAttributes(id);
    return {
      id,
      attributes,
      words: [id, ...`${id.replace("_", " ")} ${language.name} ${attributes?.language ? english.of(attributes.language) : ""} ${voiceSearchText({ attributes })}`.toLowerCase().split(" ")],
    };
  }),
);

/**
 * Each typed word has to start one of the voice's words, in any order. A plain
 * substring search would find "male" in every "female".
 */
export function searchKokoro(query: string, filter: AttributeFilter): { found: Tagged[]; ids: Set<string> } {
  const typed = query.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const found = VOICES.filter((v) => typed.every((t) => v.words.some((w) => w.startsWith(t))));
  return {
    // What the filter menus count. With no match at all they keep every value.
    found: found.length ? found : VOICES,
    ids: new Set(found.filter((v) => matchesFacets(v, filter)).map((v) => v.id)),
  };
}
