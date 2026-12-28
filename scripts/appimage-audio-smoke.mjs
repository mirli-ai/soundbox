#!/usr/bin/env node
// Does the Linux AppImage play sound? Run after the release build:
//
//   xvfb-run -a node scripts/appimage-audio-smoke.mjs path/to/Mirli.AppImage
//
// An AppImage sees only the GStreamer plugins packed inside it, and WebKit
// dies on the first play() without them, freezing the window (#369). Nothing
// else in the build notices.
//
// The desktop shell adopts a server already answering on its port, so this
// stands in for ours and serves one page that plays a tone the ways the app
// does: an <audio> element for WAV and MP3, and Web Audio for the studio.
// The page reports back over HTTP. With SMOKE_MONITOR set to a PulseAudio
// source (a sink's `.monitor`), the output itself must also be non-silent.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import http from "node:http";
import { resolve } from "node:path";

const appImage = process.argv[2];
if (!appImage) {
  console.error("usage: appimage-audio-smoke.mjs <AppImage> [mp3]");
  process.exit(2);
}
const mp3 = process.argv[3] ? readFileSync(process.argv[3]) : null;
const PORT = 17494;
const TIMEOUT_MS = 120_000;

/** One second of a 440 Hz tone, 16-bit mono WAV. */
function tone() {
  const rate = 44_100;
  const wav = Buffer.alloc(44 + rate * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + rate * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(rate * 2, 40);
  for (let i = 0; i < rate; i++) {
    wav.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 12_000), 44 + i * 2);
  }
  return wav;
}

const page = `<!doctype html><title>Audio smoke test</title><script type="module">
const say = (event) => fetch("/report?" + encodeURIComponent(event));
const played = (src) => new Promise((ok, fail) => {
  const el = new Audio(src);
  el.onended = () => el.currentTime > 0.5 ? ok() : fail(new Error("ended at " + el.currentTime));
  el.onerror = () => fail(new Error(el.error?.message || "media error " + el.error?.code));
  el.play().catch(fail);
});
try {
  await say("step page loaded");
  await played("/tone.wav");
  await say("step wav played");
  ${mp3 ? 'await played("/tone.mp3"); await say("step mp3 played");' : ""}
  const ctx = new AudioContext();
  const buffer = await ctx.decodeAudioData(await (await fetch("/tone.wav")).arrayBuffer());
  const node = new AudioBufferSourceNode(ctx, { buffer });
  node.connect(ctx.destination);
  await ctx.resume();
  await new Promise((ok) => { node.onended = ok; node.start(); });
  await say("step web audio played");
  await say("done");
} catch (e) { await say("fail " + e.message); }
</script>`;

const server = http.createServer((req, res) => {
  const send = (type, body) => {
    res.writeHead(200, { "content-type": type, "content-length": Buffer.byteLength(body) });
    res.end(body);
  };
  const { pathname, search } = new URL(req.url, "http://127.0.0.1");
  if (pathname === "/") return send("text/html", page);
  if (pathname === "/tone.wav") return send("audio/wav", tone());
  if (pathname === "/tone.mp3" && mp3) return send("audio/mpeg", mp3);
  // "enabled": false keeps the shell from looking for an update.
  if (pathname === "/api/health" || pathname === "/api/update") {
    return send("application/json", '{"status":"ok","enabled":false}');
  }
  if (pathname === "/report") {
    const event = decodeURIComponent(search.slice(1));
    console.log(`[page] ${event}`);
    send("text/plain", "ok");
    if (event === "done") finish(null);
    if (event.startsWith("fail")) finish(event);
    return;
  }
  res.writeHead(404).end();
});

let app;
let recorder;
let peak = 0;
let finished = false;

function finish(problem) {
  if (finished) return;
  finished = true;
  const monitor = process.env.SMOKE_MONITOR;
  if (!problem && monitor && peak < 1000) {
    problem = `the page says it played, but ${monitor} heard nothing (peak ${peak})`;
  }
  recorder?.kill();
  try {
    process.kill(-app.pid, "SIGKILL");
  } catch {}
  if (monitor) console.log(`peak at ${monitor}: ${peak}`);
  console.log(problem ? `FAIL: ${problem}` : "PASS: the AppImage plays sound");
  process.exit(problem ? 1 : 0);
}

server.listen(PORT, "127.0.0.1", () => {
  if (process.env.SMOKE_MONITOR) {
    recorder = spawn("parec", ["-d", process.env.SMOKE_MONITOR, "--format=s16le"], {
      stdio: ["ignore", "pipe", "inherit"],
    });
    recorder.on("error", (e) => finish(`could not record the output: ${e.message}`));
    let odd = Buffer.alloc(0);
    recorder.stdout.on("data", (chunk) => {
      const data = Buffer.concat([odd, chunk]);
      const even = data.length & ~1;
      for (let i = 0; i < even; i += 2) peak = Math.max(peak, Math.abs(data.readInt16LE(i)));
      odd = data.subarray(even);
    });
  }
  app = spawn(resolve(appImage), [], {
    detached: true,
    stdio: "inherit",
    // CI has no FUSE to mount the image with.
    env: { ...process.env, APPIMAGE_EXTRACT_AND_RUN: "1" },
  });
  app.on("error", (e) => finish(`could not start: ${e.message}`));
  app.on("exit", (code, signal) => finish(`the app exited early (${signal ?? code})`));
});
setTimeout(() => finish(`no answer from the page in ${TIMEOUT_MS / 1000} s`), TIMEOUT_MS);
