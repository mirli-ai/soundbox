#!/usr/bin/env tsx
// Renders the spoken clips on /voices and the voice samples on /voices/languages.
//
// Reads the clips straight from app/src/content/voices/, so the page
// and the audio cannot drift. Each line is read through a running Mirli:
//
// - Most lines go through the OpenAI-compatible route, POST /v1/audio/speech,
//   with a model and a voice name: the same call any OpenAI client makes.
// - A line with delivery settings (Chatterbox's exaggeration) goes through
//   POST /api/speak instead, because the OpenAI route has no field for them.
//
// Lines are joined with a short gap, loudness-matched and encoded to MP3 with
// ffmpeg, then written to site/public/voices/<slug>.mp3 with the duration in
// manifest.json beside them.
//
// The clone voices (NF Wren and NF Otis) are saved voices on the
// machine that rendered the page, each cloned from a GLOBE_V2 reference clip
// (CC0-1.0). To re-render them elsewhere, save clones under the same names.
//
// Usage: npx tsx scripts/gen-voice-clips.ts [slug ...] [--new-only]

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import {
  agentBySlug,
  VOICE_CLIPS,
  type ClipLine,
  type VoiceClip,
  type VoiceModelId,
} from "../app/src/content/voices/clips";
import { KOKORO_CLIPS } from "../app/src/content/voices/kokoro";

const run = promisify(execFile);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const API = process.env.SOUNDBOX_API ?? "http://127.0.0.1:17494";
const OUT = join(root, "site", "public", "voices");
const GAP_S = 0.35;
const CLIPS: VoiceClip[] = [...VOICE_CLIPS, ...KOKORO_CLIPS];

interface Resolved {
  model: VoiceModelId;
  voice: string;
  delivery?: Record<string, string>;
}

function resolve(line: ClipLine, clip: VoiceClip): Resolved {
  if (line.voice) return { model: line.voice.model, voice: line.voice.voice };
  const agent = line.agent ? agentBySlug(line.agent) : undefined;
  if (!agent) throw new Error(`${clip.slug}: a line has neither an agent nor a voice`);
  const delivery = clip.delivery ?? agent.delivery;
  return { model: agent.model, voice: agent.voice, delivery };
}

let savedVoices: { id: string; name: string }[] | null = null;
async function savedVoiceId(name: string): Promise<string> {
  savedVoices ??= await (await fetch(`${API}/api/voices`)).json();
  const hit = savedVoices!.find((v) => v.name.toLowerCase() === name.toLowerCase());
  if (!hit) throw new Error(`no saved voice called "${name}" on this server`);
  return hit.id;
}

async function viaOpenAI(r: Resolved, text: string): Promise<Buffer> {
  const res = await fetch(`${API}/v1/audio/speech`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: r.model, voice: r.voice, input: text, response_format: "wav" }),
  });
  if (!res.ok) throw new Error(`/v1/audio/speech ${res.status}: ${await res.text()}`);
  const used = res.headers.get("x-soundbox-model");
  if (used && used !== r.model) throw new Error(`asked for ${r.model}, server read it on ${used}`);
  return Buffer.from(await res.arrayBuffer());
}

async function viaSpeak(r: Resolved, text: string): Promise<Buffer> {
  const res = await fetch(`${API}/api/speak`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-soundbox": "1" },
    body: JSON.stringify({
      model: r.model,
      lines: [{ text, voice_id: await savedVoiceId(r.voice) }],
      request_options: r.delivery ?? {},
      name: "voices page render",
    }),
  });
  if (!res.ok) throw new Error(`/api/speak ${res.status}: ${await res.text()}`);
  const { job_id } = (await res.json()) as { job_id: string };
  for (;;) {
    await new Promise((ok) => setTimeout(ok, 1500));
    const job = await (await fetch(`${API}/api/jobs/${job_id}`)).json();
    if (job.status === "done") {
      const soundId: string = job.result.sounds[0];
      const info = await (await fetch(`${API}/api/sounds/${soundId}`)).json();
      const wav = Buffer.from(await (await fetch(`${API}${info.file}`)).arrayBuffer());
      // The render was only a means to the MP3; keep the library tidy.
      await fetch(`${API}/api/sounds/${soundId}`, { method: "DELETE", headers: { "x-soundbox": "1" } }).catch(() => {});
      return wav;
    }
    if (job.status === "error" || job.status === "cancelled") {
      throw new Error(`speak job ${job.status}: ${job.error ?? "unknown"}`);
    }
  }
}

async function renderClip(clip: VoiceClip, work: string): Promise<{ mp3: Buffer; durationS: number }> {
  const parts: string[] = [];
  for (const [i, line] of clip.lines.entries()) {
    const r = resolve(line, clip);
    const wav = r.delivery ? await viaSpeak(r, line.text) : await viaOpenAI(r, line.text);
    const path = join(work, `${clip.slug}-${i}.wav`);
    await writeFile(path, wav);
    parts.push(path);
  }

  // Models differ in rate and level: bring every line to 24 kHz mono, put a
  // gap between turns, and match loudness so the page plays at one volume.
  const inputs = parts.flatMap((p) => ["-i", p]);
  const chains = parts.map((_, i) => `[${i}:a]aformat=sample_fmts=fltp:sample_rates=24000:channel_layouts=mono,apad=pad_dur=${i < parts.length - 1 ? GAP_S : 0}[a${i}]`);
  const concat = `${parts.map((_, i) => `[a${i}]`).join("")}concat=n=${parts.length}:v=0:a=1,loudnorm=I=-18:TP=-1.5:LRA=11,aresample=24000[out]`;
  const out = join(work, `${clip.slug}.mp3`);
  await run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", [...chains, concat].join(";"), "-map", "[out]", "-c:a", "libmp3lame", "-q:a", "3", out]);
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]);
  return { mp3: await readFile(out), durationS: Math.round(Number(stdout.trim()) * 10) / 10 };
}

async function main() {
  const args = process.argv.slice(2);
  const newOnly = args.includes("--new-only");
  const only = args.filter((a) => !a.startsWith("--"));
  await mkdir(OUT, { recursive: true });

  const manifestPath = join(OUT, "manifest.json");
  const manifest: Record<string, { durationS: number }> = existsSync(manifestPath)
    ? JSON.parse(await readFile(manifestPath, "utf8"))
    : {};

  let queue = only.length ? CLIPS.filter((c) => only.includes(c.slug)) : CLIPS;
  if (newOnly) queue = queue.filter((c) => !(c.slug in manifest) || !existsSync(join(OUT, `${c.slug}.mp3`)));

  const work = await mkdtemp(join(tmpdir(), "voices-"));
  const failed: string[] = [];
  console.log(`=== /voices: ${queue.length}/${CLIPS.length} clips ===`);
  for (const clip of queue) {
    process.stdout.write(`-> ${clip.slug} `);
    try {
      const { mp3, durationS } = await renderClip(clip, work);
      await writeFile(join(OUT, `${clip.slug}.mp3`), mp3);
      manifest[clip.slug] = { durationS };
      // After every clip: a failure halfway should not cost the ones before it.
      await writeFile(manifestPath, JSON.stringify(manifest, null, 1) + "\n");
      console.log(`${durationS}s`);
    } catch (err) {
      failed.push(clip.slug);
      console.log(`FAILED: ${(err as Error).message}`);
    }
  }
  await rm(work, { recursive: true, force: true });

  const missing = VOICE_CLIPS.filter((c) => !(c.slug in manifest)).map((c) => c.slug);
  if (failed.length) console.log(`failed this run: ${failed.join(", ")}`);
  console.log(missing.length ? `still missing: ${missing.join(", ")}` : `all ${CLIPS.length} clips have audio.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
