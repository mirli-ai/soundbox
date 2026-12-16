// A whole call without a person: asks the Mirli server for a call the way the
// app does, streams spoken "mic" audio to the worker in real time, pretends to
// play the reply, and prints what happened turn by turn. The caller's speech is
// made with the worker's own TTS engine, before the call starts.
//
//   node bench/scripted-call.mjs scenario.json
//
// Needs the worker (npm start) and a Mirli server with MIRLI_CALLS=1. Options, all from the environment:
//   MIRLI_API   the Mirli server's API base (default http://127.0.0.1:17494/api)
//   CALLER_TTS  the audio.cpp TTS engine that speaks the caller's lines (default http://127.0.0.1:17651)
//
// A scenario is a JSON list of steps:
//   { "say": "Tell me about owls." }              speak, then wait for the reply to finish playing
//   { "say": "I was thinking | about owls.", "gapMs": 700 }   "|" is a silent pause of gapMs inside one turn
//   { "say": "Stop.", "after": "speaking", "delayMs": 1500 }  speak over the reply (barge-in), 1.5 s into it
//   { "text": "A typed turn." }
//   { "waitMs": 2000 }
// Any step may carry "expect": a regular expression the reply must match, or "expectTurns": how many turns it should make.

import { readFileSync } from "node:fs";

import WebSocket from "ws";

const API = (process.env.MIRLI_API ?? "http://127.0.0.1:17494/api").replace(/\/$/, "");
const TTS = (process.env.CALLER_TTS ?? "http://127.0.0.1:17651").replace(/\/$/, "");
const FRAME = 512; // 32 ms at 16 kHz
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = performance.now();
const at = () => `${((performance.now() - t0) / 1000).toFixed(2).padStart(7)}s`;

/** 16 kHz mono s16 of `text`, spoken by the TTS engine (48 kHz, box-filtered down by its rate / 16000). */
async function speech(text) {
  const r = await fetch(`${TTS}/v1/audio/speech`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: "voxcpm2-stream", input: text, response_format: "wav", seed: 11, options: { retry_badcase: "false" } }),
  });
  if (!r.ok) throw new Error(`caller TTS HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const wav = Buffer.from(await r.arrayBuffer());
  const fmt = wav.indexOf("fmt ");
  const rate = wav.readUInt32LE(fmt + 12);
  const data = wav.indexOf("data") + 8;
  const src = new Int16Array(wav.buffer.slice(wav.byteOffset + data, wav.byteOffset + data + Math.floor((wav.length - data) / 2) * 2));
  const k = rate / 16000;
  const out = new Int16Array(Math.floor(src.length / k));
  for (let i = 0; i < out.length; i++) {
    let s = 0, n = 0;
    for (let j = Math.floor(i * k); j < Math.floor((i + 1) * k); j++) { s += src[j]; n++; }
    out[i] = n ? s / n : 0;
  }
  return out;
}

/** The step's audio: its "|"-separated parts with `gapMs` of silence between them. */
async function stepAudio(step) {
  const parts = [];
  for (const [i, piece] of step.say.split("|").map((s) => s.trim()).filter(Boolean).entries()) {
    if (i) parts.push(new Int16Array(Math.round(((step.gapMs ?? 700) / 1000) * 16000)));
    parts.push(await speech(piece));
  }
  const out = new Int16Array(parts.reduce((n, p) => n + p.length, 0));
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}

async function api(method, path, body) {
  const headers = { Accept: "application/json", "X-Soundbox": "1" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const r = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path}: HTTP ${r.status} ${JSON.stringify(data)}`);
  return data;
}

const steps = JSON.parse(readFileSync(process.argv[2], "utf8"));
for (const s of steps) if (s.say) s.pcm = await stepAudio(s);
console.log(`${at()} caller lines ready`);

const grant = await api("POST", "/calls", { character: process.env.CALL_CHARACTER ?? null });
console.log(`${at()} call ${grant.call_id} with ${grant.name}`);
const ws = new WebSocket(grant.ws_url, ["mirli.v1", `bearer.${grant.token}`]);
const beat = setInterval(() => api("POST", `/calls/${grant.call_id}/heartbeat`, {}).catch((e) => console.log(`${at()} heartbeat failed: ${e.message}`)), grant.heartbeat_s * 1000);

let state = "connecting";
let rate = 48000;
let playUntil = 0; // when the pretend speaker runs dry
let playing = false;
let reply = "";
let failed = 0;
const turns = [];
const waiters = [];
const errors = [];
const queue = []; // mic frames waiting to go out
const settle = () => { for (const w of waiters.splice(0)) w(); };
const setPlaying = (p) => { if (p !== playing) { playing = p; ws.send(JSON.stringify({ type: "playback", playing })); settle(); } };

ws.on("message", (data, isBinary) => {
  if (isBinary) {
    const now = performance.now();
    playUntil = Math.max(now, playUntil) + (data.length / 2 / rate) * 1000;
    setPlaying(true);
    return;
  }
  const m = JSON.parse(data.toString());
  if (m.type === "hello") { rate = m.tts.sample_rate; console.log(`${at()} hello: endpoint ${m.vad.endpointMs} ms`); ws.send(JSON.stringify({ type: "persona", text: grant.persona })); if (grant.voice_id) ws.send(JSON.stringify({ type: "voice", id: grant.voice_id })); state = "idle"; }
  else if (m.type === "state") state = m.state;
  else if (m.type === "final") { reply = ""; console.log(`${at()} heard:  ${JSON.stringify(m.text)}`); }
  else if (m.type === "reply_delta") reply += m.text;
  else if (m.type === "flush") { playUntil = performance.now(); setPlaying(false); console.log(`${at()} (reply cut off)`); }
  else if (m.type === "turn") { turns.push(m); console.log(`${at()} reply:  ${JSON.stringify(m.reply)}${m.spoken && m.spoken !== m.reply ? `\n${" ".repeat(9)}spoken: ${JSON.stringify(m.spoken)}` : ""}\n${" ".repeat(9)}first audio ${m.eos_to_first_audio_ms ?? "-"} ms after end of speech${m.barged_in ? ", barged in" : ""}${m.discarded ? `, discarded: ${m.discarded}` : ""}`); }
  else if (m.type === "error") { errors.push(m.message); console.log(`${at()} ERROR:  ${m.message}`); }
  settle();
});
ws.on("close", (code, why) => { state = "closed"; console.log(`${at()} socket closed ${code} ${why}`); settle(); });
ws.on("unexpected-response", (_req, res) => { console.log(`${at()} worker refused the socket: HTTP ${res.statusCode}`); process.exit(1); });
ws.on("error", (e) => console.log(`${at()} socket error: ${e.message}`));

// The mic never stops: a frame every 32 ms, silence when there is nothing to say.
const silence = Buffer.alloc(FRAME * 2);
let sent = 0;
const micStart = performance.now();
const mic = setInterval(() => {
  if (ws.readyState !== 1) return;
  while (sent < (performance.now() - micStart) / 32) {
    ws.send(queue.shift() ?? silence);
    sent++;
  }
  if (playing && performance.now() >= playUntil) setPlaying(false);
}, 8);

const until = async (cond, ms, what) => {
  const end = performance.now() + ms;
  while (!cond()) {
    if (state === "closed") throw new Error(`the call closed while waiting for ${what}`);
    if (performance.now() > end) return false;
    await Promise.race([new Promise((r) => waiters.push(r)), sleep(100)]);
  }
  return true;
};
// Nothing being said, heard, thought about or played.
const quiet = () => state === "idle" && !playing && !queue.length;
/** Quiet, and still quiet a moment later: a turn that was split in two starts its second half within that moment. */
const settled = async (ms, what, hold = 1200) => {
  for (;;) {
    if (!(await until(quiet, ms, what))) return false;
    await sleep(hold);
    if (quiet()) return true;
  }
};

await until(() => state !== "connecting", 15000, "hello");
await sleep(500);
for (const [i, step] of steps.entries()) {
  const interrupted = steps[i + 1]?.after === "speaking"; // the next step talks over this one's reply
  if (step.waitMs) { await sleep(step.waitMs); continue; }
  if (step.after === "speaking") {
    if (!(await until(() => playing, 30000, "the reply to start"))) console.log(`${at()} FAIL: no reply to speak over`), failed++;
    await sleep(step.delayMs ?? 1500);
  } else if (!(await settled(step.timeoutMs ?? 90000, "quiet", 300))) { console.log(`${at()} FAIL: the line never went quiet`); failed++; }
  const before = turns.length;
  console.log(`${at()} caller: ${JSON.stringify(step.say ?? step.text)}`);
  if (step.text) ws.send(JSON.stringify({ type: "text", text: step.text }));
  else for (let o = 0; o + FRAME <= step.pcm.length; o += FRAME) queue.push(Buffer.from(step.pcm.buffer, step.pcm.byteOffset + o * 2, FRAME * 2));
  // Answered = a turn that was not thrown away, and nothing left to play.
  const want = step.expectTurns ?? 1;
  const real = () => turns.slice(before).filter((t) => !t.discarded).length;
  if (interrupted) { await until(() => !queue.length, 30000, "the line to be said"); continue; }
  const ok = (await until(() => !queue.length && real() >= want, step.timeoutMs ?? 90000, "an answer")) && (await settled(step.timeoutMs ?? 90000, "the reply to finish"));
  const made = turns.slice(before);
  const said = made.map((t) => t.spoken ?? t.reply).join(" ");
  if (!ok) { console.log(`${at()} FAIL: no answer to ${JSON.stringify(step.say ?? step.text)}`); failed++; }
  else if (step.expectTurns != null && made.length !== step.expectTurns) { console.log(`${at()} FAIL: ${made.length} turns, expected ${step.expectTurns}`); failed++; }
  else if (step.expect && !new RegExp(step.expect, "i").test(said)) { console.log(`${at()} FAIL: reply does not match /${step.expect}/`); failed++; }
  if (step.reject && new RegExp(step.reject).test(said)) { console.log(`${at()} FAIL: spoken text matches /${step.reject}/`); failed++; }
}
await settled(60000, "the last reply", 300);

clearInterval(mic);
clearInterval(beat);
ws.close(1000);
// Hang up as the app does. X-Soundbox: a DELETE has no body, so no Content-Type, and the Mirli server refuses a
// mutating /api request that carries neither (its cross-site request rule).
const end = await fetch(`${API}/calls/${grant.call_id}`, { method: "DELETE", headers: { "X-Soundbox": "1" } });
console.log(`${at()} hang up: HTTP ${end.status} ${JSON.stringify(await end.json().catch(() => ({})))}`);
if (!end.ok) failed++;
// The line must be free again at once, not after the heartbeat lapses.
const again = await fetch(`${API}/calls/status`).then((r) => r.json());
if (again.active_calls) { console.log(`${at()} FAIL: the call is still open on the server`); failed++; }
const first = turns.map((t) => t.eos_to_first_audio_ms).filter((v) => v != null).sort((a, b) => a - b);
console.log(`\n${turns.length} turns, ${errors.length} errors, median first audio ${first[Math.floor(first.length / 2)] ?? "-"} ms, ${failed} failed checks`);
process.exit(failed || errors.length ? 1 : 0);
