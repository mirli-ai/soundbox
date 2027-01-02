/**
 * Translation for dubbing, on the llama.cpp server the prompt assistant uses.
 *
 * The prompt is the one on Hy-MT3's model card, sent one line at a time. Two
 * of the card's other prompts were tried and left out: giving the whole script
 * as background turned commands into infinitives ("Escribir una canción"),
 * and asking for a shorter version made up sentences. See docs/DUBBING.md.
 */

import { chatCompletion, type FetchFn } from "../llm/client.js";
import { TRANSLATION_MODEL } from "../models/llmCatalog.js";

/** `target` is the language's English name, as the card lists it. */
export function translationPrompt(text: string, target: string): string {
  return (
    `Translate the following text into ${target}. Note that you should only output the translated ` +
    `result without any additional explanation:\n\n${text}`
  );
}

/** The model's answer as one line, without quotes it put round the whole of it. */
export function cleanTranslation(source: string, raw: string): string {
  let text = raw.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/\s+/g, " ").trim();
  const quoted = /^["“„«「『](.*)["”“»」』]$/.exec(text);
  if (quoted && !/^["“„«「『]/.test(source.trim())) text = quoted[1]!.trim();
  return text;
}

/** Hands over each line as it is done; "" when the model had no answer. Skips lines no longer `wanted`. */
export async function translateWith(
  baseUrl: string,
  tasks: readonly { text: string; target: string }[],
  onLine: (index: number, text: string) => void,
  wanted: (index: number) => boolean = () => true,
  fetchImpl: FetchFn = fetch,
): Promise<void> {
  for (const [i, { text: source, target }] of tasks.entries()) {
    if (!wanted(i)) continue;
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
    onLine(i, cleanTranslation(source, raw));
  }
}
