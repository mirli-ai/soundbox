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
import { LlmRuntime } from "../llm/runtime.js";
import { isDownloaded, TRANSLATION_MODEL, weightsPath } from "../models/llmCatalog.js";
import * as llamaBinary from "../models/llamaServerBinary.js";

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

/** Start the translation model, translate, and stop it: the GPU is needed for the voice next. */
export async function translateLocally(
  modelsDir: string,
  texts: readonly string[],
  target: string,
  onLine: (index: number, text: string) => void,
): Promise<void> {
  const binary = await llamaBinary.findBinary();
  if (!binary) throw new ModelError("The llama.cpp engine isn't installed.");
  if (!(await isDownloaded(modelsDir, TRANSLATION_MODEL))) {
    throw new ModelError(`${TRANSLATION_MODEL.name} isn't downloaded yet.`);
  }
  const runtime = new LlmRuntime();
  try {
    const { baseUrl } = await runtime.ensureRunning(binary, weightsPath(modelsDir, TRANSLATION_MODEL));
    await translateWith(baseUrl, texts, target, onLine);
  } finally {
    await runtime.stop();
  }
}
