/**
 * Translation for dubbing, on the llama.cpp server the prompt assistant uses.
 *
 * The prompt is the one on Hy-MT3's model card, sent one line at a time. Two
 * of the card's other prompts were tried and left out: giving the whole script
 * as background turned commands into infinitives ("Escribir una canción"),
 * and asking for a shorter version made up sentences. See docs/DUBBING.md.
 */

import { ModelError } from "../errors.js";
import { chatCompletion, type FetchFn } from "../llm/client.js";
import { TRANSLATION_MODEL } from "../models/llmCatalog.js";

export const LANGUAGE_NAMES = { en: "English", es: "Spanish" } as const;

export function translationPrompt(text: string, target: string): string {
  return (
    `Translate the following text into ${target}. Note that you should only output the translated ` +
    `result without any additional explanation:\n\n${text}`
  );
}

/** The model's answer as one line, without quotes it put round the whole of it. */
export function cleanTranslation(source: string, raw: string): string {
  let text = raw.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/\s+/g, " ").trim();
  const quoted = /^["“«](.*)["”»]$/.exec(text);
  if (quoted && !/^["“«]/.test(source.trim())) text = quoted[1]!.trim();
  return text;
}

export async function translateWith(
  baseUrl: string,
  texts: readonly string[],
  target: string,
  onLine: (index: number, text: string) => void,
  fetchImpl: FetchFn = fetch,
): Promise<void> {
  for (const [i, source] of texts.entries()) {
    const raw = await chatCompletion(
      {
        baseUrl,
        model: TRANSLATION_MODEL.filename,
        messages: [{ role: "user", content: translationPrompt(source, target) }],
        temperature: 0,
        maxTokens: 512,
      },
      fetchImpl,
    );
    const text = cleanTranslation(source, raw);
    if (!text) throw new ModelError("The translation model returned nothing. Try again.");
    onLine(i, text);
  }
}
