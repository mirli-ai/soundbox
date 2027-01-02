/**
 * Background noise out of a speech recording: RNNoise, run by audio.cpp on
 * the CPU, at about a tenth of the recording's length.
 *
 * Its weights are one 11 MB file in audio.cpp's own repository, fetched the
 * first time someone removes noise. RNNoise is BSD-3-Clause:
 * https://github.com/xiph/rnnoise
 */

import { existsSync, statSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";

import { downloadToFile } from "../download.js";
import { CancelledJob, ModelError } from "../errors.js";
import { type ProgressFn, programArgs, runChild } from "../models/audiocpp.js";
import { findBinary, runtimeVersion } from "../models/audiocppBinary.js";
import { describeVersion, meetsMinimum } from "../models/audiocppVersion.js";

const WEIGHTS = {
  url: "https://raw.githubusercontent.com/0xShug0/audio.cpp/38156353396fae68d10388c960b900a8fda8373f/assets/framework/audio_utilities/rnnoise/rnnoise10Gb_15.safetensors",
  sha256: "60dc1bf25427fad2a4ba84482fc1ebc6ceddb53b58c8a0ea605a1e1dfc7cd87d",
  bytes: 11_540_996,
};

/** The first release with the `builtin_audio_utils` family. */
const MIN_RUNTIME = "0.8.0";

export interface NoiseRemoverStatus {
  /** The weights are here, so nothing will be downloaded. */
  installed: boolean;
  size_bytes: number;
}

export type NoiseRuntime = "ready" | "missing" | "outdated";

export class NoiseRemover {
  /** A function, not a path: the models directory can move with settings. */
  constructor(
    private readonly modelsDir: () => string,
    private readonly deps = { findBinary, runtimeVersion, downloadToFile, runChild },
  ) {}

  private get weights(): string {
    return join(this.modelsDir(), "rnnoise", "rnnoise10Gb_15.safetensors");
  }

  status(): NoiseRemoverStatus {
    return {
      installed: existsSync(this.weights) && statSync(this.weights).size === WEIGHTS.bytes,
      size_bytes: WEIGHTS.bytes,
    };
  }

  /** What the clean-up window needs: the weights, and whether audio.cpp can run them. */
  async info(): Promise<NoiseRemoverStatus & { runtime: NoiseRuntime }> {
    const binary = await this.deps.findBinary();
    const old = binary !== null && meetsMinimum(await this.deps.runtimeVersion(binary), MIN_RUNTIME) === false;
    return { ...this.status(), runtime: binary === null ? "missing" : old ? "outdated" : "ready" };
  }

  /** The program to run, or a reason it can't. Asked before anything is downloaded. */
  async runtime(): Promise<string> {
    const binary = await this.deps.findBinary();
    if (binary === null) throw new ModelError("Removing noise needs audio.cpp. Install it from the Models page.");
    const known = await this.deps.runtimeVersion(binary);
    if (meetsMinimum(known, MIN_RUNTIME) === false) {
      throw new ModelError(
        `Removing noise needs audio.cpp ${MIN_RUNTIME} or newer, and this computer has ${describeVersion(known) ?? "an older version"}. ` +
          "Update it from the Models page.",
      );
    }
    return binary;
  }

  /** Each 48 kHz mono file in `inputs`, with the noise out, beside it. */
  async run(inputs: readonly string[], signal: AbortSignal, progress: ProgressFn): Promise<{ sent: string; got: string }[]> {
    const binary = await this.runtime();
    if (!this.status().installed) {
      await mkdir(dirname(this.weights), { recursive: true });
      await this.deps.downloadToFile(WEIGHTS.url, this.weights, {
        expectedBytes: WEIGHTS.bytes,
        expectedSha256: WEIGHTS.sha256,
        signal,
        onProgress: (got) => progress((got / WEIGHTS.bytes) * 0.3, "Downloading the noise remover"),
      }).catch((exc: unknown) => {
        // A fetch that was stopped says "aborted", which is not a failure.
        throw signal.aborted ? new CancelledJob() : exc;
      });
    }
    const out: { sent: string; got: string }[] = [];
    // The model hears one channel, so a stereo recording goes through twice.
    for (const [c, sent] of inputs.entries()) {
      const got = `${sent}.clean.wav`;
      const step = Object.assign((f: number) => progress(0.3 + (0.7 * (c + f)) / inputs.length, "Removing noise"), {
        handle: progress.handle,
      });
      step(0);
      const args = [
        binary,
        "--task", "s2s",
        "--family", "builtin_audio_utils",
        "--model", this.weights,
        "--load-option", "utility=rnnoise",
        "--backend", "cpu",
        "--audio", sent,
        "--out", got,
      ];
      const tail = await this.deps.runChild(binary, programArgs(binary, args), step);
      if (!existsSync(got)) throw new ModelError(`audio.cpp finished but wrote no audio.\n\n${tail}`);
      out.push({ sent, got });
    }
    return out;
  }
}
