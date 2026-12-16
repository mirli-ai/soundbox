// The reply, token by token, from any OpenAI-compatible chat endpoint:
// the local llama-server by default, or whatever LLM_BASE_URL points at.

import { config } from "./config.mjs";
import { sseJson } from "./tts.mjs";

/** Yields text deltas. `history` is [{role, content}] without the system turn. */
export async function* chat(llm, history, signal, system = config.llm.system) {
  const headers = { "content-type": "application/json" };
  if (llm.apiKey) headers.authorization = `Bearer ${llm.apiKey}`;
  const body = {
    model: llm.model,
    stream: true,
    temperature: 0.6,
    max_tokens: config.llm.maxTokens,
    messages: [{ role: "system", content: system }, ...history],
  };
  // Qwen3 thinks by default, which would put seconds before the first word.
  // llama.cpp reads this; hosted endpoints don't know it, so local only.
  // A remote llama-server (e.g. on a second PC) needs it too: set
  // LLM_NO_THINK=1 with LLM_PROVIDER=openai.
  if (llm.local || process.env.LLM_NO_THINK === "1") body.chat_template_kwargs = { enable_thinking: false };
  const resp = await fetch(`${llm.baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal,
  });
  if (!resp.ok) throw new Error(`LLM HTTP ${resp.status}: ${(await resp.text()).slice(0, 300)}`);
  for await (const msg of sseJson(resp.body)) {
    // A failure after the stream opened (the Claude brain reports its errors this way) is a failed reply, not an empty one.
    if (msg.error) throw new Error(`LLM: ${typeof msg.error === "string" ? msg.error : msg.error.message ?? JSON.stringify(msg.error)}`.slice(0, 400));
    const delta = msg.choices?.[0]?.delta?.content;
    // Emoji can't be spoken, and small models add them anyway.
    const clean = typeof delta === "string" ? delta.replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}️‍]/gu, "") : "";
    if (clean) yield clean;
  }
}

// A line break ends a piece too: a list or a heading has no full stop, and would otherwise reach the voice as one long run.
const SENTENCE_END = /[.!?…]+["')\]]*\s|\n+/g;
// "1." at the start of a line is a list number, not a sentence, when the numbers count up from one. Anything
// else ("4." in answer to a sum) is a sentence, and is said.
const LIST_NUMBER = /^\s*(\d{1,3})[.)]$/;
const CLAUSE_END = /[,;:—–]\s/;

/**
 * Cuts a token stream into speakable pieces: whole sentences, except that the
 * very first piece may stop at a clause boundary so speech starts sooner.
 */
export class SentenceChunker {
  #buf = "";
  #first = true;
  #lineStart = true;
  #listNext = 1;

  /** @returns {string[]} pieces completed by this delta */
  push(delta) {
    this.#buf += delta;
    const out = [];
    for (;;) {
      let m = null;
      let listItem = false; // this piece opens with a list number, which is not where it ends
      SENTENCE_END.lastIndex = 0;
      for (let c; (c = SENTENCE_END.exec(this.#buf)); ) {
        const n = this.#lineStart && !listItem && !c[0].includes("\n") ? LIST_NUMBER.exec(this.#buf.slice(0, c.index + c[0].length).trimEnd()) : null;
        if (n && Number(n[1]) === this.#listNext) { listItem = true; continue; }
        m = c;
        break;
      }
      if (this.#first && config.firstClauseWords > 0) {
        const c = CLAUSE_END.exec(this.#buf);
        if (c && (!m || c.index < m.index)) {
          const words = this.#buf.slice(0, c.index).trim().split(/\s+/).length;
          if (words >= config.firstClauseWords) m = c;
        }
      }
      if (!m) break;
      const end = m.index + m[0].length;
      const piece = this.#buf.slice(0, end).trim();
      this.#buf = this.#buf.slice(end);
      this.#lineStart = m[0].includes("\n");
      if (listItem) this.#listNext++;
      if (piece) {
        out.push(piece);
        this.#first = false;
      }
    }
    return out;
  }

  flush() {
    const rest = this.#buf.trim();
    this.#buf = "";
    return rest ? [rest] : [];
  }
}
