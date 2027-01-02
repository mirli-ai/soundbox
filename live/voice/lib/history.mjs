// The part of a conversation that still fits the LLM. A call's history only
// grows, and the local model's window is small (4096 tokens): once the prompt
// is past it, llama-server refuses every request, so the call hears you and
// never answers again. The oldest turns are dropped instead.

/** A deliberately high guess (English is nearer 4 characters a token), so the real count stays under the budget. */
export const approxTokens = (text) => Math.ceil(String(text ?? "").length / 3) + 4;

/**
 * The newest messages that fit `budget` tokens, starting on a user turn. The last
 * message always stays; alone and still too long, it keeps its end.
 * @param {{role: string, content: string}[]} history  @param {number} budget
 */
export function fitHistory(history, budget) {
  if (!Number.isFinite(budget) || !history.length) return history;
  const out = [];
  let used = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const cost = approxTokens(history[i].content);
    if (out.length && used + cost > budget) break;
    out.unshift(history[i]);
    used += cost;
  }
  while (out.length > 1 && out[0].role !== "user") out.shift();
  if (out.length === 1 && used > budget) {
    const keep = Math.max(200, (Math.max(0, budget) - 4) * 3);
    return [{ ...out[0], content: out[0].content.slice(-keep) }];
  }
  return out;
}

/** An LLM's way of saying "that prompt is too long", whichever server it is. */
export const isContextOverflow = (e) =>
  /exceed_context_size|context (size|length|window)|maximum context|too many tokens|prompt is too long|reduce the length/i.test(String(e?.message ?? e));
