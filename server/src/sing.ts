/**
 * SPIKE (text to vocals): type lyrics and a style, pick a trained voice, hear
 * it sing. Behind `MIRLI_SING=1`; see docs/text-to-vocals-spike.md.
 *
 * The recipe is the one run by hand in `mirli-voice-training/pipeline.sh`,
 * step for step:
 *
 * 1. ACE-Step sings the lyrics with a stand-in singer, in the voice's style.
 *    Several takes, because AI singers mumble: each is separated and
 *    transcribed, and the one whose words best match the lyrics is kept.
 * 2. HTDemucs splits that take into vocals, bass, drums and other (44.1 kHz in).
 * 3. RVC converts the vocal to the chosen voice, shifted by whole octaves from
 *    the stand-in's median pitch to the voice's, so the key (and the backing)
 *    still fit. Retried with moved split points on the padding-crop error.
 * 4. The converted vocal is mixed back over the band and levelled (-14 LUFS,
 *    -2 dBTP; the vocal alone to -18), and the forced aligner times each word.
 *
 * ACE-Step runs in this process through the model manager, like any generate.
 * The rest drive the audio.cpp CLI and ffmpeg directly, exactly as the script
 * does: one job, run on the generation worker, so nothing else touches the
 * GPU while it sings.
 */

import { spawn, type ChildProcessByStdio } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import type { Readable } from "node:stream";

import * as dsp from "./audio/dsp.js";
import { detectPitch } from "./audio/pitch.js";
import { checkArgs, checkExecutable } from "./childProcess.js";
import { envVar } from "./env.js";
import { ModelError } from "./errors.js";
import type { JobHandle } from "./jobs.js";
import { getLogger } from "./logging.js";
import { explainBlocked, type StartFailure } from "./models/appControl.js";
import { backend } from "./models/audiocpp.js";
import { findBinary } from "./models/audiocppBinary.js";

const log = getLogger("sing");

/** A trained RVC voice the page can offer. */
export interface SingVoice {
  id: string;
  name: string;
  /** The site track it was trained from, for its style prompt; null for the user's own. */
  slug: string | null;
  /** Median sung pitch, Hz: what the octave shift aims at. */
  median_hz: number;
  pth: string;
  index: string | null;
}

/** The user's own voice from the coach sessions sang around C3 (NOTES.md: VOICE_HZ=134). */
const OWN_VOICE_HZ = 134;

export function singVoicesDir(): string | null {
  const dir = envVar("MIRLI_SING_VOICES_DIR");
  return dir && existsSync(dir) ? dir : null;
}

function titleCase(slug: string): string {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * The voices under the training folder: `voices/<slug>/voice.pth` (trained from
 * a site track, with `info.json` holding its median pitch) and the user's own
 * under `model/`. A `model/voice-<slug>.pth` copy of a `voices/<slug>` voice is
 * skipped, as are numbered checkpoints such as `myvoice-emo100.pth`.
 */
export function listSingVoices(dir: string | null = singVoicesDir()): SingVoice[] {
  if (!dir) return [];
  const out: SingVoice[] = [];
  const voicesDir = join(dir, "voices");
  const slugs = existsSync(voicesDir) ? readdirSync(voicesDir) : [];
  for (const slug of slugs) {
    const pth = join(voicesDir, slug, "voice.pth");
    if (!existsSync(pth)) continue;
    let median = 0;
    try {
      median = JSON.parse(readFileSync(join(voicesDir, slug, "info.json"), "utf8")).median_hz ?? 0;
    } catch {
      continue;
    }
    const index = join(voicesDir, slug, "voice.index");
    out.push({
      id: `voices/${slug}`,
      name: titleCase(slug),
      slug,
      median_hz: median,
      pth,
      index: existsSync(index) ? index : null,
    });
  }
  const modelDir = join(dir, "model");
  for (const file of existsSync(modelDir) ? readdirSync(modelDir) : []) {
    if (!file.endsWith(".pth")) continue;
    const name = basename(file, ".pth");
    if (/\d+$/.test(name)) continue;
    const fromSlug = name.startsWith("voice-") ? name.slice("voice-".length) : null;
    if (fromSlug && out.some((v) => v.slug === fromSlug)) continue;
    const index = join(modelDir, `${name}.index`);
    const own = name.startsWith("myvoice");
    out.push({
      id: `model/${name}`,
      name: own ? `My voice${name === "myvoice" ? "" : ` (${name.slice("myvoice-".length)})`}` : titleCase(fromSlug ?? name),
      slug: fromSlug,
      median_hz: own ? OWN_VOICE_HZ : 0,
      pth: join(modelDir, file),
      index: existsSync(index) ? index : null,
    });
  }
  // A voice with no measured pitch cannot pick its octave; leave it out.
  return out.filter((v) => v.median_hz > 0).sort((a, b) => a.name.localeCompare(b.name));
}

export interface SingRequest {
  /** "A minor", "F# major": ACE-Step's keyscale. Null leaves the key to the model. */
  key?: string | null;
  lyrics: string;
  style: string;
  voice_id: string;
  duration_s: number;
  takes: number;
  seed: number | null;
}

/** What the runner needs from the service, kept narrow so this file does not import it. */
export interface SingDeps {
  aceModelId: string;
  /** Load the model and render one take; returns the audio. */
  generate: (
    prompt: string,
    durationS: number,
    lyrics: string,
    seed: number | null,
    progress: (fraction: number, message?: string) => void,
    requestOptions?: Record<string, string>,
  ) => Promise<{ audio: dsp.Audio; sampleRate: number }>;
  /** Free the GPU before the CLI steps. */
  unload: () => Promise<void>;
  weights: (modelId: string) => Promise<string | null>;
  importSound: (path: string, name: string) => { id: string };
  /** A voice by id from the app's trained voices; the folder is the fallback. */
  resolveVoice?: (id: string) => SingVoice | null;
}

/* ------------------------------------------------------------------ helpers */

/**
 * Run a program to the end and keep all of its output.
 *
 * `file` is always a fixed name or the binary findBinary() resolved, never
 * request text; the lyrics and paths a job carries go in `args`, one literal
 * argument each, and no shell sees them. Exported for tests.
 */
export function run(file: string, args: readonly string[], timeoutS = 900): Promise<{ code: number; out: string }> {
  let program: string;
  let argv: string[];
  try {
    program = checkExecutable(file);
    argv = checkArgs(args);
  } catch (exc) {
    return Promise.reject(new ModelError((exc as Error).message));
  }
  const name = basename(program);
  /** An error when Windows refused to run audio.cpp, else null. */
  const blockedError = async (why: StartFailure): Promise<ModelError | null> => {
    const blocked = /^audiocpp/i.test(name) ? await explainBlocked(name, why) : null;
    return blocked === null ? null : new ModelError(why.error ? `${blocked}\n\n${why.error}` : blocked);
  };
  return new Promise((resolve, reject) => {
    let child: ChildProcessByStdio<null, Readable, Readable>;
    try {
      child = spawn(program, argv, { shell: false, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    } catch (exc) {
      void blockedError({ error: exc }).then((blocked) => reject(blocked ?? exc));
      return;
    }
    let out = "";
    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (out += d.toString()));
    const timer = setTimeout(() => child.kill(), timeoutS * 1000);
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      void blockedError({ code }).then((blocked) => (blocked ? reject(blocked) : resolve({ code: code ?? 1, out })));
    });
  });
}

async function ffmpeg(...args: string[]): Promise<void> {
  const { code, out } = await run("ffmpeg", ["-v", "error", "-y", ...args]);
  if (code !== 0) throw new ModelError(`ffmpeg failed: ${out.slice(-600)}`);
}

function lineValue(out: string, key: string): string | null {
  const line = out.split(/\r?\n/).find((l) => l.startsWith(`${key}=`));
  return line ? line.slice(key.length + 1).trim() : null;
}

/** The words of a lyrics box, without [section] tags, lower case, no punctuation. */
export function lyricWords(text: string): string[] {
  return text
    .split("\n")
    .filter((l) => !/^\s*\[.*\]\s*$/.test(l))
    .join(" ")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Word error rate: edits to turn what was heard into what was written, over the written length. */
export function wordErrorRate(expected: string[], heard: string[]): number {
  if (expected.length === 0) return heard.length ? 1 : 0;
  let prev = Array.from({ length: heard.length + 1 }, (_, j) => j);
  for (let i = 1; i <= expected.length; i++) {
    const row = [i];
    for (let j = 1; j <= heard.length; j++) {
      row[j] = Math.min(
        prev[j]! + 1,
        row[j - 1]! + 1,
        prev[j - 1]! + (expected[i - 1] === heard[j - 1] ? 0 : 1),
      );
    }
    prev = row;
  }
  return prev[heard.length]! / expected.length;
}

/** Median sung pitch of a mono 16 kHz file, Hz; frames as pYIN in the script (1024, hop 160). */
function medianPitch(path: string): number | null {
  const { audio, sampleRate } = dsp.readWav(path);
  const mono = audio[0]!;
  const found: number[] = [];
  for (let at = 0; at + 1024 <= mono.length; at += 160) {
    const hz = detectPitch(mono.subarray(at, at + 1024), sampleRate);
    if (hz !== null && hz >= 60 && hz <= 1000) found.push(hz);
  }
  if (found.length < 20) return null;
  found.sort((a, b) => a - b);
  return found[Math.floor(found.length / 2)]!;
}

/**
 * The octave shift, in semitones, toward `toHz`. Only when the stand-in is
 * clearly an octave away (9 semitones or more): a near-tie, such as a C4
 * stand-in for an F#4 voice, stays at pitch, because rounding it up pushes
 * the voice a fifth above where it sings and that is where RVC voices strain.
 */
export function octaveShift(fromHz: number, toHz: number): number {
  const semitones = 12 * Math.log2(toHz / fromHz);
  return Math.abs(semitones) < 9 ? 0 : 12 * Math.round(semitones / 12);
}

/**
 * How much VRAM is free, in MB, or null when nvidia-smi is not there. ACE-Step
 * XL next to a training run has crashed the training with out-of-memory, so
 * the job refuses to start rather than take the card from it.
 */
async function freeVramMb(): Promise<number | null> {
  try {
    const { code, out } = await run(
      "nvidia-smi",
      ["--query-gpu=memory.free", "--format=csv,noheader,nounits"],
      10,
    );
    if (code !== 0) return null;
    const mb = Number(out.trim().split(/\r?\n/)[0]);
    return Number.isFinite(mb) ? mb : null;
  } catch {
    return null;
  }
}
const NEEDS_VRAM_MB = 9000;

/* ------------------------------------------------------------------- runner */

export async function runSing(
  handle: JobHandle,
  req: SingRequest,
  deps: SingDeps,
): Promise<Record<string, unknown>> {
  const voice = deps.resolveVoice?.(req.voice_id) ?? listSingVoices().find((v) => v.id === req.voice_id);
  if (!voice) throw new ModelError(`No trained voice '${req.voice_id}'.`);
  const words = lyricWords(req.lyrics);
  if (words.length === 0) throw new ModelError("Type some lyrics to sing.");

  const free = backend() === "cpu" ? null : await freeVramMb();
  if (free !== null && free < NEEDS_VRAM_MB) {
    throw new ModelError(
      `The GPU has ${(free / 1024).toFixed(1)} GB free and singing needs about ${NEEDS_VRAM_MB / 1000} GB. ` +
        "Close what else is using it, or set Compute device to CPU in Settings.",
    );
  }

  const bin = await findBinary();
  if (!bin) throw new ModelError("audio.cpp is not installed.");
  const sepW = await deps.weights("audiocpp-htdemucs-sep");
  const asrW = await deps.weights("audiocpp-qwen3-asr-0-6b");
  const rvcW = await deps.weights("audiocpp-rvc");
  if (!sepW || !asrW || !rvcW) {
    throw new ModelError("Singing needs HTDemucs, Qwen3-ASR 0.6B and RVC downloaded.");
  }
  const alignW = join(
    dirname(dirname(asrW)),
    "Qwen3-ForcedAligner-0.6B-GGUF",
    "qwen3-forced-aligner-0.6b-q8_0.gguf",
  );
  const be = backend();
  const cli = (...args: string[]) => run(bin, [...args, "--backend", be]);

  const tmp = await mkdtemp(join(tmpdir(), "mirli-sing-"));
  try {
    /* 1. ACE-Step takes, each separated and transcribed. */
    const takes: { n: number; seed: number | null; heard: string; wer: number; sep: string }[] = [];
    const span = 0.55 / req.takes;
    for (let n = 1; n <= req.takes; n++) {
      const base = (n - 1) * span;
      const seed = req.seed !== null ? req.seed + n - 1 : null;
      handle.phase("generating", `Writing the song, take ${n} of ${req.takes}`);
      const take = await deps.generate(
        req.key ? `${req.style}, in ${req.key}` : req.style,
        req.duration_s,
        req.lyrics,
        seed,
        (f, m) => handle.progress(base + f * span * 0.75, m || `Writing the song, take ${n} of ${req.takes}`, "generating"),
        req.key ? { keyscale: req.key } : {},
      );
      const raw = join(tmp, `take${n}.wav`);
      dsp.writeWav(raw, take.audio, take.sampleRate);
      handle.checkCancelled();

      // Separation and ASR run on the CLI; the ACE-Step weights stay loaded
      // between takes, and are freed before the conversion.
      handle.progress(base + span * 0.8, `Checking the words, take ${n}`, "checking");
      const wav441 = join(tmp, `take${n}-44k.wav`);
      await ffmpeg("-i", raw, "-ar", "44100", "-ac", "2", wav441);
      const sep = join(tmp, `sep${n}`);
      const s = await cli("--task", "sep", "--family", "htdemucs", "--model", sepW, "--audio", wav441, "--out-dir", sep);
      if (!existsSync(join(sep, "vocals.wav"))) throw new ModelError(`Separation failed.\n${s.out.slice(-600)}`);
      const v16 = join(tmp, `take${n}-v16.wav`);
      await ffmpeg("-i", join(sep, "vocals.wav"), "-ac", "1", "-ar", "16000", v16);
      const a = await cli("--task", "asr", "--family", "qwen3_asr", "--model", asrW, "--audio", v16);
      const heard = lineValue(a.out, "text_output") ?? "";
      const wer = wordErrorRate(words, lyricWords(heard));
      log.info(`sing take ${n}: wer ${wer.toFixed(2)} heard "${heard.slice(0, 120)}"`);
      takes.push({ n, seed, heard, wer, sep });
      handle.checkCancelled();
    }
    await deps.unload();
    const best = takes.reduce((a, b) => (b.wer < a.wer ? b : a));

    /* 2-3. Octave shift, then RVC. */
    handle.phase("converting", `Singing it as ${voice.name}`);
    handle.progress(0.6, `Singing it as ${voice.name}`, "converting");
    const vin = join(tmp, "vin.wav");
    await ffmpeg("-i", join(best.sep, "vocals.wav"), "-ac", "1", vin);
    const v16 = join(tmp, `take${best.n}-v16.wav`);
    const standIn = medianPitch(v16);
    const shift = standIn ? octaveShift(standIn, voice.median_hz) : 0;
    const converted = join(tmp, "converted.wav");
    let lastOut = "";
    for (const extra of [[], ["--request-option", "split_center_sec=24"], ["--request-option", "split_center_sec=20"]]) {
      const r = await cli(
        "--task", "vc", "--family", "rvc", "--model", rvcW, "--audio", vin,
        "--request-option", `voice_model_path=${voice.pth}`,
        ...(voice.index
          ? ["--request-option", `retrieval_index_path=${voice.index}`, "--request-option", "retrieval_blend=0.5"]
          : []),
        "--request-option", `semitone_shift=${shift}`,
        // Follow the input's loudness and leave consonants to the model. On a
        // line of Hattie Lane's, the defaults (0.25 / 0.33) put 39.5% of the
        // energy between sung notes into 4-10 kHz hiss against the stand-in's
        // 9.6%; these settings cut it to 15.0% and scored closer to her
        // (0.903 vs 0.887). mirli-voice-training/ab-hattie.
        "--request-option", "rms_mix_rate=1.0",
        "--request-option", "unvoiced_protection=0.5",
        ...extra,
        "--out", converted,
      );
      lastOut = r.out;
      if (r.code === 0 && existsSync(converted)) break;
      log.warning(`sing: rvc attempt failed (${extra.join(" ") || "default split"})`);
    }
    if (!existsSync(converted)) throw new ModelError(`Voice conversion failed.\n${lastOut.slice(-600)}`);
    handle.checkCancelled();

    /* 4. Remix and level; time the words. */
    handle.phase("mixing", "Mixing");
    handle.progress(0.8, "Mixing", "mixing");
    const b = (stem: string) => join(best.sep, `${stem}.wav`);
    const mixRaw = join(tmp, "mix-raw.wav");
    await ffmpeg(
      "-i", b("bass"), "-i", b("drums"), "-i", b("other"), "-i", converted,
      "-filter_complex",
      "[0][1][2]amix=inputs=3:normalize=0[inst];[3]aresample=44100,pan=stereo|c0=c0|c1=c0[v];[inst][v]amix=inputs=2:normalize=0[out]",
      "-map", "[out]", "-ar", "44100", mixRaw,
    );
    const mix = join(tmp, "mix.wav");
    await ffmpeg("-i", mixRaw, "-af", "loudnorm=I=-14:TP=-2:LRA=11", "-ar", "44100", mix);
    const vocal = join(tmp, "vocal.wav");
    await ffmpeg("-i", converted, "-af", "loudnorm=I=-18:TP=-2:LRA=11", "-ar", "44100", vocal);
    const backingRaw = join(tmp, "backing-raw.wav");
    await ffmpeg("-i", b("bass"), "-i", b("drums"), "-i", b("other"), "-filter_complex", "amix=inputs=3:normalize=0", backingRaw);
    const backing = join(tmp, "backing.wav");
    await ffmpeg("-i", backingRaw, "-af", "loudnorm=I=-16:TP=-2:LRA=11", "-ar", "44100", backing);

    handle.progress(0.9, "Timing the words", "mixing");
    let timed: { word: string; start_s: number; end_s: number }[] = [];
    if (existsSync(alignW)) {
      const c16 = join(tmp, "converted-16k.wav");
      await ffmpeg("-i", converted, "-ac", "1", "-ar", "16000", c16);
      // The written words, not what ASR heard: the singer should see the real lyrics.
      const al = await cli(
        "--task", "align", "--family", "qwen3_forced_aligner", "--model", alignW,
        "--audio", c16, "--text", words.join(" "), "--language", "English",
      );
      try {
        const list = JSON.parse(lineValue(al.out, "word_timestamps") ?? "[]") as {
          word: string;
          start_sample: number;
          end_sample: number;
        }[];
        timed = list.map((w) => ({
          word: w.word,
          start_s: Math.round((w.start_sample / 16000) * 100) / 100,
          end_s: Math.round((w.end_sample / 16000) * 100) / 100,
        }));
      } catch {
        log.warning("sing: aligner output unreadable; no word timings");
      }
    }

    const label = `${voice.name}: ${words.slice(0, 5).join(" ")}`;
    const mixSound = deps.importSound(mix, `${label} (mix)`);
    const vocalSound = deps.importSound(vocal, `${label} (vocal)`);
    const backingSound = deps.importSound(backing, `${label} (backing)`);
    return {
      sounds: [mixSound.id, vocalSound.id, backingSound.id],
      mix_sound_id: mixSound.id,
      vocal_sound_id: vocalSound.id,
      backing_sound_id: backingSound.id,
      voice: { id: voice.id, name: voice.name },
      semitone_shift: shift,
      stand_in_hz: standIn,
      chosen_take: best.n,
      takes: takes.map((t) => ({ n: t.n, seed: t.seed, heard: t.heard, wer: Math.round(t.wer * 100) / 100 })),
      words: timed,
    };
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => {});
  }
}
