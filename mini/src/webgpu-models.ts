/** Translate the Mirli.js catalogue into the shared app's Model shape. */
import { models } from "mirli.js/audio";
import type { Model } from "@/lib/api";

export {
  KOKORO, kokoroVoices, cancelWebGpuLoad, deleteWebGpuModel, hasWebGpu, isWebGpuModel,
  loadWebGpuModel, refreshWebGpuCache, renderBrowserAudio, selfTestWebGpuModel,
  unloadWebGpuModel, webGpuState, type WebGpuTake,
} from "mirli.js/audio";

export const WEBGPU_SPECS = models.map(spec => ({
  ...spec,
  model: {
    ...spec.model,
    description: spec.id === "mirli-synth-fx"
      ? "Synthesizes one of nine effects: laser, chime, click, impact, boom, wind, whoosh, rise or alert."
      : spec.id === "webgpu-stable-audio-open-small"
        ? "Generates stereo audio from a text prompt with WebGPU. Experimental. Powered by Stability AI."
        : spec.model.description,
    license: spec.id === "webgpu-stable-audio-open-small"
      ? { ...spec.model.license, url: import.meta.env.BASE_URL + "stability-license.txt" }
      : spec.id === "webgpu-ace-step-1.5-turbo"
        ? { ...spec.model.license, commercial: "conditional" as const }
        : spec.model.license,
    browser_bytes: spec.downloadBytes, hf_repo: spec.repo, gated: false, params: [], extras: [],
    provider: "local", metered: false, downloadable: true, installed_deps: true, avg_duration_s: null,
  } satisfies Omit<Model, "status" | "active_job_id">,
}));

/** A take's name from its prompt, the way the server names a render. */
export function takeName(prompt: string, trackName?: string | null): string {
  if (trackName?.trim()) return trackName.trim();
  const words = prompt.trim().split(/\s+/).filter(Boolean);
  let name = words.slice(0, 6).join(" ").replace(/[\s,;.]+$/, "");
  if (words.length > 6) name += "…";
  return name ? name[0].toUpperCase() + name.slice(1) : "Untitled";
}
