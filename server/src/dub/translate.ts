/**
 * Translation for dubbing, on the llama.cpp server the prompt assistant uses.
 *
 * The prompt is the plain one on Hy-MT3's model card, with a few lines of the
 * script as the text. The card's prompt for background information did worse
 * than none: the model translated the background too. Asking for a shorter
 * version made up sentences. See docs/DUBBING.md.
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

/** One line of a script, into a language by its English name. */
export interface LineTask {
  /** Its place in the script. */
  line: number;
  target: string;
}

/** Lines translated in one go. */
const BLOCK = 5;
/** Lines sent along on either side of them, so that "it" and "the bank" mean what they do there. */
const AROUND = 2;

/** Tasks in order, cut where the language changes or a line is skipped. Holds indexes into `tasks`. */
function blocksOf(tasks: readonly LineTask[]): number[][] {
  const out: number[][] = [];
  tasks.forEach((task, i) => {
    const before = tasks[i - 1];
    const last = out.at(-1);
    if (last && last.length < BLOCK && before!.target === task.target && before!.line + 1 === task.line) last.push(i);
    else out.push([i]);
  });
  return out;
}

/**
 * Translate lines of a script with the lines around them. Hands over each one
 * as it is done; "" when the model had no answer. Skips lines no longer `wanted`.
 */
export async function translateWith(
  baseUrl: string,
  script: readonly string[],
  tasks: readonly LineTask[],
  onLine: (index: number, text: string) => void,
  wanted: (index: number) => boolean = () => true,
  fetchImpl: FetchFn = fetch,
): Promise<void> {
  const lines = script.map((l) => l.replace(/\s+/g, " ").trim());
  const ask = async (text: string, target: string) =>
    await chatCompletion(
      {
        baseUrl,
        model: TRANSLATION_MODEL.filename,
        messages: [{ role: "user", content: translationPrompt(text, target) }],
        temperature: 0,
        maxTokens: 2048,
      },
      fetchImpl,
    );

  /** Lines `from` to `to`, or null when the answer doesn't have a row for each line sent. */
  const inPlace = async (from: number, to: number, target: string): Promise<string[] | null> => {
    const first = Math.max(0, from - AROUND);
    const sent = lines.slice(first, to + 1 + AROUND);
    const raw = await ask(sent.join("\n"), target);
    const rows = raw
      .replace(/<think>[\s\S]*?<\/think>/g, "")
      .split("\n")
      .filter((row) => row.trim());
    if (rows.length !== sent.length) return null;
    return rows.slice(from - first, to + 1 - first).map((row, i) => cleanTranslation(lines[from + i]!, row));
  };

  for (const block of blocksOf(tasks)) {
    const mine = block.filter(wanted);
    if (!mine.length) continue;
    const { target } = tasks[block[0]!]!;
    const from = tasks[block[0]!]!.line;
    const rows = await inPlace(from, from + block.length - 1, target);
    for (const i of mine) {
      const { line } = tasks[i]!;
      const alone = async () => cleanTranslation(lines[line]!, await ask(lines[line]!, target));
      onLine(i, rows?.[line - from] || (block.length > 1 && (await inPlace(line, line, target))?.[0]) || (await alone()));
    }
  }
}
