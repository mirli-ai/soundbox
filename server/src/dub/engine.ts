/**
 * The models a dub runs on, behind one interface so the tests can swap in
 * fakes. Only one is in memory at a time: `svc.models.load` unloads whatever
 * was there, and translation borrows the prompt assistant's process
 * (`LlmService.withModel`), which stops again afterwards.
 */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as dsp from "../audio/dsp.js";
import { ModelError } from "../errors.js";
import { CATALOG_EXTRA, findBinary as findAudiocpp, MODELS } from "../models/audiocpp.js";
import { isDownloaded, TRANSLATION_MODEL } from "../models/llmCatalog.js";
import { findBinary as findLlama } from "../models/llamaServerBinary.js";
import type { GenerationModel } from "../models/types.js";
import type { JobHandle } from "../models/audiocpp.js";
import type { MirliService } from "../service.js";
import type { TimedWord } from "./lines.js";
import { inputLanguage, outputLanguage } from "./languages.js";
import { alignable, isSilent } from "./pieces.js";
import { translateWith } from "./translate.js";

export interface Clip {
  audio: dsp.Audio;
  sampleRate: number;
}

/** `handle` is the job it reports for: audio.cpp watches it to stop a cancelled run. */
export type Report = ((fraction: number) => void) & { handle?: JobHandle };

/** `report`, for a step that covers `size` of it from `from`. Still the same job's. */
export function within(report: Report, from: number, size: number): Report {
  return Object.assign((fraction: number) => report(from + fraction * size), { handle: report.handle });
}

/** One thing a dub needs on this machine, and which installer fetches it. */
export interface DubRequirement {
  key: "audiocpp" | "separator" | "transcriber" | "aligner" | "voice" | "llama" | "translator";
  name: string;
  /** The model behind it, its licence and its download size; null for an engine. */
  model: { name: string; license: string; size_bytes: number | null } | null;
  /** What to install: an engine, or a model by its id. */
  install: { kind: "audiocpp_engine" | "llm_engine" } | { kind: "model" | "llm_model"; id: string };
  ready: boolean;
}

export interface TranslationTask {
  /** Its place in the script. */
  line: number;
  /** A language code. */
  target: string;
}

export interface DubEngine {
  requirements(): Promise<DubRequirement[]>;
  /** The speech, and everything else. */
  separate(clip: Clip, report: Report): Promise<{ vocals: Clip; background: Clip }>;
  /** `language` is a code or a name from languages.ts, or null to detect it. */
  transcribe(clip: Clip, language: string | null, report: Report): Promise<{ text: string; language: string | null }>;
  align(clip: Clip, text: string, language: string, report: Report): Promise<TimedWord[]>;
  /** Lines of `script`, each into its own `target`. `text` is "" for one the model had no answer to. */
  translate(script: readonly string[], tasks: readonly TranslationTask[], onLine: (i: number, text: string) => void, wanted: (i: number) => boolean): Promise<void>;
  speak(text: string, voiceRefPath: string, seed: number, report: Report): Promise<Clip>;
}

/** Best first. Mel-Band RoFormer's licence allows more than HTDemucs's does. */
const SEPARATORS = [
  "audiocpp-mel-band-roformer-sep",
  "audiocpp-bs-roformer-sep",
  "audiocpp-htdemucs-sep",
  "audiocpp-htdemucs-6s-sep",
];
const TRANSCRIBER = "audiocpp-qwen3-asr-0-6b";
const ALIGNER = "audiocpp-qwen3-forced-aligner-0-6b";
export const VOICE_MODEL = "audiocpp-voxcpm2";

/** Download sizes of the files the catalogue installs, as Hugging Face lists them. */
const SIZES: Record<string, number> = {
  "audiocpp-mel-band-roformer-sep": 251_748_928,
  [TRANSCRIBER]: 1_151_279_968,
  [ALIGNER]: 1_142_622_368,
  [VOICE_MODEL]: 2_955_007_488,
};

const VOCAL_STEM = /^(vocals?|speech|voice)$/i;

/** The vocal stem, and the rest added together. Exported for tests. */
export function splitStems(stems: { stemName: string; audio: Clip }[], original: Clip): { vocals: Clip; background: Clip } {
  const vocals = stems.find((s) => VOCAL_STEM.test(s.stemName))?.audio;
  if (!vocals) throw new ModelError("The separation model returned no speech track.");
  const rest = stems.filter((s) => !VOCAL_STEM.test(s.stemName)).map((s) => s.audio);
  const rate = vocals.sampleRate;
  const frames = dsp.frameCount(vocals.audio);
  const sum = (parts: { audio: dsp.Audio; gain: number }[]): dsp.Audio => {
    const channels = Math.max(...parts.map((p) => p.audio.length));
    return Array.from({ length: channels }, (_, c) => {
      const out = new Float32Array(frames);
      for (const { audio, gain } of parts) {
        const ch = audio[Math.min(c, audio.length - 1)]!;
        for (let i = 0, n = Math.min(frames, ch.length); i < n; i++) out[i]! += ch[i]! * gain;
      }
      return out;
    });
  };
  const background = rest.length
    ? sum(rest.map((r) => ({ audio: r.audio, gain: 1 })))
    : // A model that returns only the voice: what is left is the original without it.
      sum([
        { audio: dsp.resampleAudio(original.audio, original.sampleRate, rate), gain: 1 },
        { audio: vocals.audio, gain: -1 },
      ]);
  return { vocals, background: { audio: background, sampleRate: rate } };
}

export class LocalDubEngine implements DubEngine {
  constructor(private readonly svc: MirliService) {}

  async requirements(): Promise<DubRequirement[]> {
    const models = await this.svc.listModels();
    const installed = new Set(
      models.filter((m) => m.status === "installed" || m.status === "loaded").map((m) => m.id),
    );
    const catalogue = new Map([...MODELS, ...CATALOG_EXTRA].map((m) => [m.id, m]));
    const separator = SEPARATORS.find((id) => installed.has(id)) ?? SEPARATORS[0]!;
    const transcriber =
      models.find((m) => m.task === "asr" && installed.has(m.id))?.id ?? TRANSCRIBER;
    const model = (key: DubRequirement["key"], name: string, id: string): DubRequirement => ({
      key,
      name,
      model: {
        name: catalogue.get(id)?.name.replace(" (audio.cpp)", "") ?? id,
        license: catalogue.get(id)?.license.name ?? "",
        size_bytes: SIZES[id] ?? null,
      },
      install: { kind: "model", id },
      ready: installed.has(id),
    });
    return [
      {
        key: "audiocpp",
        name: "Audio engine",
        model: null,
        install: { kind: "audiocpp_engine" },
        ready: (await findAudiocpp()) !== null,
      },
      model("separator", "Voice and music splitter", separator),
      model("transcriber", "Transcription", transcriber),
      model("aligner", "Word timing", ALIGNER),
      model("voice", "Voice", VOICE_MODEL),
      {
        key: "llama",
        name: "Text engine",
        model: null,
        install: { kind: "llm_engine" },
        ready: (await findLlama()) !== null,
      },
      {
        key: "translator",
        name: "Translation",
        model: {
          name: TRANSLATION_MODEL.name,
          license: TRANSLATION_MODEL.license,
          size_bytes: TRANSLATION_MODEL.size_bytes,
        },
        install: { kind: "llm_model", id: TRANSLATION_MODEL.id },
        ready: await isDownloaded(this.svc.config.paths.models, TRANSLATION_MODEL),
      },
    ];
  }

  private async modelFor(key: DubRequirement["key"]): Promise<{ id: string; model: GenerationModel }> {
    const need = (await this.requirements()).find((r) => r.key === key)!;
    if (!need.ready) throw new ModelError(`${need.name} isn't installed yet.`);
    const id = (need.install as { id: string }).id;
    return { id, model: this.svc.models.get(id) };
  }

  private async load(id: string, report: Report): Promise<void> {
    if (!this.svc.models.get(id).loaded) await this.svc.models.load(id, within(report, 0, 0.3));
    this.svc.models.touch();
  }

  /** Hand a clip to a model as a file at the rate it wants. */
  private async asFile<T>(clip: Clip, rate: number, mono: boolean, run: (path: string) => Promise<T>): Promise<T> {
    const tmp = await mkdtemp(join(tmpdir(), "mirli-dub-"));
    try {
      const path = join(tmp, "clip.wav");
      const audio = mono ? [dsp.mixToMono(clip.audio)] : clip.audio;
      dsp.writeWav(path, dsp.resampleAudio(audio, clip.sampleRate, rate), rate);
      return await run(path);
    } finally {
      await rm(tmp, { recursive: true, force: true }).catch(() => {});
    }
  }

  async separate(clip: Clip, report: Report) {
    const { id, model } = await this.modelFor("separator");
    await this.load(id, report);
    const stems = await this.asFile(clip, model.describe().sample_rate, false, (path) =>
      model.separate(path, { progress: within(report, 0.3, 0.7) }),
    );
    return splitStems(stems, clip);
  }

  async transcribe(clip: Clip, language: string | null, report: Report) {
    const { id, model } = await this.modelFor("transcriber");
    await this.load(id, report);
    const out = await this.asFile(clip, 16_000, true, (path) =>
      model.transcribe!(path, { language, progress: within(report, 0.3, 0.7) }),
    );
    return { text: out.text.trim(), language: out.language };
  }

  /**
   * The words of `clip` with their times. A long clip is listened to again in
   * pieces the aligner has the memory for: what it times is what each piece
   * says, which can differ a little from `text` (`timeText` matches the two).
   */
  async align(clip: Clip, text: string, language: string, report: Report): Promise<TimedWord[]> {
    const { audio, sampleRate } = clip;
    const spans = alignable(audio, sampleRate);
    const pieces: { start_s: number; clip: Clip; text: string }[] = [];
    for (const [i, { start_s, end_s }] of spans.entries()) {
      if (spans.length === 1) {
        pieces.push({ start_s, clip, text });
        break;
      }
      const part = audio.map((ch) => ch.slice(Math.round(start_s * sampleRate), Math.round(end_s * sampleRate)));
      if (isSilent(part, sampleRate)) continue;
      const piece = { audio: part, sampleRate };
      const said = await this.transcribe(piece, language, within(report, (0.5 * i) / spans.length, 0.5 / spans.length));
      if (/[\p{L}\p{N}]/u.test(said.text)) pieces.push({ start_s, clip: piece, text: said.text });
    }
    if (!pieces.length) throw new ModelError("The words couldn't be timed.");
    const { model } = await this.modelFor("aligner");
    // It runs as its own process, so free the GPU for it first.
    await this.svc.models.unload();
    const words: TimedWord[] = [];
    for (const [i, piece] of pieces.entries()) {
      const timed = await this.asFile(piece.clip, 16_000, true, (path) =>
        model.align!(path, piece.text, inputLanguage(language)!.name, within(report, 0.5 + (0.5 * i) / pieces.length, 0.5 / pieces.length)),
      );
      words.push(...timed.map((w) => ({ ...w, start_s: piece.start_s + w.start_s, end_s: piece.start_s + w.end_s })));
    }
    return words;
  }

  async translate(script: readonly string[], tasks: readonly TranslationTask[], onLine: (i: number, text: string) => void, wanted: (i: number) => boolean) {
    await this.svc.models.unload();
    await this.svc.llm.withModel(TRANSLATION_MODEL, (baseUrl) =>
      translateWith(
        baseUrl,
        script,
        tasks.map(({ line, target }) => {
          const { name, translate } = outputLanguage(target)!;
          return { line, target: translate ?? name };
        }),
        onLine,
        wanted,
      ),
    );
  }

  async speak(text: string, voiceRefPath: string, seed: number, report: Report): Promise<Clip> {
    const { id, model } = await this.modelFor("voice");
    await this.load(id, report);
    return await model.speak(text, { voiceRefPath, seed, progress: within(report, 0.3, 0.7) });
  }
}
