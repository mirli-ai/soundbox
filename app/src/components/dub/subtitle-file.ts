/** Reading a subtitle file the user hands over. */

import type { DubLanguageInfo } from "@/lib/dub-api";

export const SUBTITLE_ACCEPT = ".srt,.vtt";

/** Far over any real one; a wrong file shouldn't be read into memory. Our choice. */
const MAX_BYTES = 5_000_000;

export const isSubtitles = (file: Pick<File, "name">) => /\.(srt|vtt)$/i.test(file.name);

/** What Windows wrote text in before Unicode, by language; windows-1252 for the rest.
 *  From https://learn.microsoft.com/windows/win32/intl/code-page-identifiers */
const OLD_ENCODINGS: Record<string, string> = {
  ar: "windows-1256",
  cs: "windows-1250",
  el: "windows-1253",
  he: "windows-1255",
  ja: "shift_jis",
  ko: "euc-kr",
  pl: "windows-1250",
  ru: "windows-1251",
  th: "windows-874",
  tr: "windows-1254",
  uk: "windows-1251",
  vi: "windows-1258",
  yue: "big5",
  zh: "gbk",
};

/** UTF-8, UTF-16 when it says so, or else the Windows code page old subtitles in `language` are in. */
export function decodeText(bytes: Uint8Array, language = "en"): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder(OLD_ENCODINGS[language] ?? "windows-1252").decode(bytes);
  }
}

export async function readSubtitles(file: File, language: string): Promise<string> {
  if (!isSubtitles(file)) throw new Error("Use an SRT or VTT file.");
  if (file.size > MAX_BYTES) throw new Error("This file is too big for subtitles.");
  return decodeText(new Uint8Array(await file.arrayBuffer()), language);
}

/** The language in a name like "Talk.es.srt", if it is one of `languages`. */
export function languageOfFile(name: string, languages: Pick<DubLanguageInfo, "code" | "iso">[]): string | null {
  const tag = /\.([a-z]{2,3})(?:-[a-z\d]+)*\.(?:srt|vtt)$/i.exec(name)?.[1]?.toLowerCase();
  return languages.find((l) => l.code === tag || l.iso === tag)?.code ?? null;
}
