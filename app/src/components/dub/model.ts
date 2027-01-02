/** What the dub page works out from a dub: states, marks and work left. */

import type { ComboboxOption } from "@/components/ui/combobox";
import { linesToSpeak, type Dub, type DubLanguage, type DubLanguageInfo, type DubLine, type DubOutputLanguage, type DubSetup, type DubText } from "@/lib/dub-api";
import { languageName } from "@/lib/format";

/** Most a take is sped up to fit; the server's own limit. */
const MAX_SPEED = 1.2;
/** How far over its slot an estimate must be to count: it is only rough. Our choice. */
const CLEARLY = 1.1;

/** Finds a running export of a dub, so nothing changes under it. */
export const exportKey = (dubId: string) => ["dubs", "export", dubId];

export const lineCount = (n: number) => `${n} ${n === 1 ? "line" : "lines"}`;

/* ------------------------------------------------------------ languages */

export type LanguageInfo = Pick<DubLanguageInfo, "code" | "name" | "iso" | "rtl">;

/** A language by its code. Before the setup has loaded, as much as the browser knows. */
export function languageInfo(setup: DubSetup | undefined, code: string): LanguageInfo {
  return (
    setup?.outputs.find((l) => l.code === code) ??
    setup?.inputs.find((l) => l.code === code) ??
    setup?.text_languages.find((l) => l.code === code) ?? { code, name: languageName(code), iso: "und" }
  );
}

/** The `lang` of text in a language: Chinese here is always Simplified. */
export const langTag = (code: string) => (code === "zh" ? "zh-Hans" : code);

const CHECKS: Record<DubOutputLanguage["check"], string | null> = {
  passed: null,
  weak: "Often unclear",
  unchecked: "Not checked",
};

/** A language as a picker lists it. */
export function languageOption(language: DubLanguageInfo & { check?: DubOutputLanguage["check"] }): ComboboxOption {
  const native = language.native === language.name ? null : language.native;
  const check = language.check ? CHECKS[language.check] : null;
  return {
    value: language.code,
    label: language.name,
    hint: [native, check].filter(Boolean).join(" · ") || undefined,
    keywords: `${language.native} ${language.code}`,
  };
}

/* ----------------------------------------------------------------- work */

export const linesToTranslate = (language: DubLanguage): DubText[] => language.lines.filter((l) => l.translation_stale);

const isUnclear = (t: DubText) => Boolean(t.take?.problem) && !t.take_stale;

/** Where a language has got to: "3/8", "2 unclear", or done. */
export function languageState(language: DubLanguage): { label: string | null; done: boolean } {
  const wanted = language.lines.filter((l) => l.translation_stale || l.text.trim());
  if (!wanted.length) return { label: null, done: false };
  const spoken = wanted.filter((l) => !l.translation_stale && l.take && !l.take_stale).length;
  if (spoken < wanted.length) return { label: `${spoken}/${wanted.length}`, done: false };
  const unclear = wanted.filter(isUnclear).length;
  return unclear ? { label: `${unclear} unclear`, done: false } : { label: null, done: true };
}

export interface Work {
  kind: "translate" | "speak";
  codes: string[];
  texts: DubText[];
}

function workIn(languages: DubLanguage[], kind: Work["kind"]): Work | null {
  const left = kind === "translate" ? linesToTranslate : linesToSpeak;
  const having = languages.filter((l) => left(l).length > 0);
  return having.length ? { kind, codes: having.map((l) => l.code), texts: having.flatMap(left) } : null;
}

/** Translating comes before speaking. */
export const nextWork = (languages: DubLanguage[]) => workIn(languages, "translate") ?? workIn(languages, "speak");

/** The next step for every language, and for the shown one where that is something else. */
export function workLeft(dub: Dub, shown: DubLanguage | null): { all: Work | null; one: Work | null } {
  const all = nextWork(dub.languages);
  const one = shown && nextWork([shown]);
  const same = all && one && all.kind === one.kind && all.codes.length === 1;
  return { all, one: same ? null : one };
}

/** Speakers who can't be spoken yet: their own voice isn't permitted, or there is no video to copy it from. */
export function voiceless(dub: Dub): Set<string> {
  if (dub.video && dub.consent_at) return new Set();
  return new Set(dub.speakers.filter((s) => s.voice_id === null).map((s) => s.id));
}

/** Whether these lines can't be spoken before a voice is chosen or permitted. */
export function needsVoice(dub: Dub, lineIds: Iterable<string>): boolean {
  const without = voiceless(dub);
  const wanted = new Set(lineIds);
  return dub.lines.some((l) => wanted.has(l.id) && without.has(l.speaker));
}

/** What a running job has left: "about 12 min left". Null while the server can't tell. */
export function timeLeft(etaS: number | null | undefined): string | null {
  if (etaS === null || etaS === undefined) return null;
  return etaS < 60 ? "less than a minute left" : `about ${Math.ceil(etaS / 60)} min left`;
}

/* ---------------------------------------------------------------- marks */

export type Mark = "unclear" | "changed" | "long" | "maybe_long";

export const MARKS: Record<Mark, string> = {
  unclear: "Unclear",
  changed: "Changed",
  long: "Too long",
  maybe_long: "May be too long",
};

/** `slotS` is the time from the line's start to the next one's, or to the end of the video. */
export function marksOf(text: DubText, slotS: number): Mark[] {
  const marks: Mark[] = [];
  if (isUnclear(text)) marks.push("unclear");
  if (text.take && text.take_stale) marks.push("changed");
  if (text.place?.long && !text.take_stale) marks.push("long");
  if (text.estimate_s !== null && text.estimate_s / MAX_SPEED > slotS * CLEARLY) marks.push("maybe_long");
  return marks;
}

export interface Row {
  line: DubLine;
  /** The line in the shown language; null when there is none. */
  text: DubText | null;
  marks: Mark[];
}

export function rowsOf(dub: Dub, shown: DubLanguage | null): Row[] {
  const texts = new Map(shown?.lines.map((t) => [t.line_id, t]));
  return dub.lines.map((line, i) => {
    const text = texts.get(line.id) ?? null;
    const slotS = (dub.lines[i + 1]?.start_s ?? dub.duration_s) - line.start_s;
    return { line, text, marks: text ? marksOf(text, slotS) : [] };
  });
}
