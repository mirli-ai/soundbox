// The whole loop (lib/conversation.mjs) against stand-in engines: one local HTTP server plays speech-to-text, the
// LLM and the voice, and a fake VAD calls a frame speech when it isn't silence. No GPU, no models. Frames go in
// in real time, because the loop measures silence with the clock.
process.env.VAD_ENDPOINT_MS = "250";
process.env.VAD_ENDPOINT_MAX_MS = "900";
process.env.VAD_SPECULATE_MS = "96";
process.env.STT_PARTIAL_MS = "0";
process.env.LLM_PROVIDER = "openai";
process.env.LLM_BASE_URL = "http://127.0.0.1:9";
process.env.LLM_MODEL = "fake";
process.env.LLM_CONTEXT = "400";

import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";

const { Conversation } = await import("../lib/conversation.mjs");
const { approxTokens } = await import("../lib/history.mjs");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FRAME = 512;
const loud = new Int16Array(FRAME).fill(8000);
const quiet = new Int16Array(FRAME);

/** What the stand-ins do next; each test sets these. */
const fake = { heard: "", reply: () => "Okay.", spoken: [], prompts: [], llmStatus: null };
let server, base;

before(async () => {
  server = createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d));
    req.on("end", () => {
      const sse = (events) => { res.writeHead(200, { "content-type": "text/event-stream" }); for (const e of events) res.write(`data: ${JSON.stringify(e)}\n\n`); res.end("data: [DONE]\n\n"); };
      if (req.url === "/v1/audio/transcriptions") return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ text: fake.heard }));
      if (req.url === "/v1/audio/speech") {
        fake.spoken.push(JSON.parse(raw).input);
        return sse([{ type: "speech.audio.delta", audio: Buffer.alloc(960).toString("base64") }, { type: "speech.audio.done" }]);
      }
      if (req.url === "/chat/completions") {
        const body = JSON.parse(raw);
        fake.prompts.push(body.messages);
        const status = fake.llmStatus?.(body.messages);
        if (status) return res.writeHead(status.code, { "content-type": "application/json" }).end(JSON.stringify(status.body));
        return sse(fake.reply(body.messages).split(/(?<= )/).map((t) => ({ choices: [{ delta: { content: t } }] })));
      }
      res.writeHead(404).end();
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function call() {
  const events = [];
  const engine = { baseUrl: base, model: "fake", apiKey: "", local: false };
  const c = new Conversation(
    { stt: engine, tts: engine, llm: engine, gpu: { takePeak: () => 0 }, tap: { start() {}, pcm() {}, end() {}, flush() {} }, log() {}, voices: async () => [], vad: { process: async (f) => (f[0] ? 1 : 0) } },
    (m) => events.push(m),
    () => events.push({ type: "pcm" }),
  );
  await c.init();
  const feed = async (frame, ms) => { for (let t = 0; t < ms; t += 32) { c.onMic(Buffer.from(frame.buffer)); await sleep(32); } };
  const turns = () => events.filter((e) => e.type === "turn");
  const until = async (cond, ms = 4000) => { for (const end = Date.now() + ms; Date.now() < end; ) { if (cond()) return true; c.onMic(Buffer.from(quiet.buffer)); await sleep(32); } return false; };
  Object.assign(fake, { heard: "", reply: () => "Okay.", spoken: [], prompts: [], llmStatus: null });
  return { c, events, feed, turns, until, say: (text) => c.onControl({ type: "text", text }) };
}

test("a pause after words that can't end a sentence does not end the turn", async () => {
  const { c, feed, turns, until } = await call();
  fake.heard = "I was thinking we could";
  await feed(loud, 320);
  await feed(quiet, 500); // twice the endpoint: the old loop answered here
  assert.equal(turns().length, 0, "the turn ended in the pause");
  fake.heard = "I was thinking we could talk about owls today.";
  await feed(loud, 320);
  assert.ok(await until(() => turns().length === 1));
  await feed(quiet, 400);
  assert.equal(turns().length, 1);
  assert.equal(turns()[0].user, "I was thinking we could talk about owls today.");
  assert.equal(turns()[0].held_for_more, true);
  c.close();
});

test("a finished sentence is answered at the short endpoint, and a held turn still ends", async () => {
  const { c, feed, turns, until, events } = await call();
  fake.heard = "What is your name?";
  await feed(loud, 320);
  const t0 = Date.now();
  assert.ok(await until(() => events.some((e) => e.type === "pcm")));
  assert.ok(Date.now() - t0 < 600, `first audio after ${Date.now() - t0} ms`);
  assert.ok(await until(() => turns().length === 1));
  assert.equal(turns()[0].held_for_more, false);
  // "So I went to the" and then nothing: answered anyway, after the longer wait.
  fake.heard = "So I went to the";
  await feed(loud, 320);
  const t1 = Date.now();
  assert.ok(await until(() => turns().length === 2));
  assert.ok(Date.now() - t1 >= 800, `ended after only ${Date.now() - t1} ms`);
  c.close();
});

test("markdown in a reply is not spoken or captioned", async () => {
  const { c, say, turns, until, events } = await call();
  fake.reply = () => "## Owl facts\n\n1. **Owls can see in the dark**\n2. They eat `mice`\n\nSee [the guide](https://example.com/owls).";
  say("Give me a list.");
  assert.ok(await until(() => turns().length === 1));
  assert.deepEqual(fake.spoken, ["Owl facts.", "Owls can see in the dark.", "They eat mice.", "See the guide."]);
  assert.equal(turns()[0].spoken, "Owl facts. Owls can see in the dark. They eat mice. See the guide.");
  assert.equal(events.filter((e) => e.type === "reply_delta").map((e) => e.text).join(""), turns()[0].spoken);
  assert.match(turns()[0].reply, /\*\*Owls/); // the transcript keeps what the model wrote
  c.close();
});

test("a long call keeps fitting the model's window", async () => {
  const { c, say, turns, until, events } = await call();
  const window = 400 - 160 - 64; // LLM_CONTEXT less the reply and the margin; the persona comes off too
  fake.llmStatus = (messages) => (approxTokens(messages.map((m) => m.content).join("")) > 400 ? { code: 400, body: { error: { type: "exceed_context_size_error", message: "request exceeds the available context size" } } } : null);
  for (let i = 1; i <= 8; i++) {
    say(`Turn ${i}. ${"Some background about a lighthouse keeper. ".repeat(3)}`);
    assert.ok(await until(() => turns().length === i), `turn ${i} was never answered`);
  }
  assert.equal(events.filter((e) => e.type === "error").length, 0);
  assert.ok(turns().every((t) => t.reply === "Okay."));
  const last = fake.prompts.at(-1);
  assert.ok(last.length < 2 * 8, "nothing was dropped");
  assert.equal(last.at(-1).content.startsWith("Turn 8."), true);
  assert.ok(approxTokens(last.slice(1).map((m) => m.content).join("")) <= window);
  c.close();
});

test("an endpoint with a smaller window than expected: the older half goes and the turn is asked again", async () => {
  const { c, say, turns, until, events } = await call();
  let limit = Infinity;
  fake.llmStatus = (messages) => (messages.length > limit ? { code: 400, body: { error: { message: "This model's maximum context length is 512 tokens" } } } : null);
  for (let i = 1; i <= 3; i++) { say(`Short turn ${i}.`); assert.ok(await until(() => turns().length === i)); }
  limit = 4; // system + 3 more
  say("Short turn 4.");
  assert.ok(await until(() => turns().length === 4));
  assert.equal(turns()[3].reply, "Okay.");
  assert.equal(events.filter((e) => e.type === "error").length, 0);
  c.close();
});

test("a reply that fails says so, ends the turn, and the next one is answered", async () => {
  const { c, feed, turns, until, events } = await call();
  fake.heard = "Can you still hear me?";
  fake.llmStatus = () => ({ code: 500, body: { error: "the model fell over" } });
  await feed(loud, 320);
  assert.ok(await until(() => turns().length === 1), "the failed turn never ended");
  assert.equal(turns()[0].discarded, "the reply failed");
  assert.equal(events.filter((e) => e.type === "error").length, 1);
  assert.equal(events.at(-1).state, "idle");
  fake.llmStatus = null;
  fake.heard = "What is two plus two?";
  await feed(loud, 320);
  assert.ok(await until(() => turns().length === 2));
  assert.equal(turns()[1].reply, "Okay.");
  // The failed turn left nothing behind in the prompt.
  assert.deepEqual(fake.prompts.at(-1).slice(1).map((m) => m.content), ["What is two plus two?"]);
  c.close();
});
