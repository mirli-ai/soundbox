// Closed vocabulary shared by client and collector. Never use URLs or user strings as dimensions.
export const modelIds = [
  "none", "mirli-stereo", "webgpu-ace-step-1.5-turbo", "webgpu-ace-step-1.5-xl-turbo",
  "webgpu-stable-audio-open-small", "mirli-synth-fx", "browser-phonon-en",
  "browser-kokoro-en", "browser-htdemucs",
] as const;
const kinds = ["music", "sfx", "voice"];
const timings = ["under_1s", "1_5s", "5_30s", "30_120s", "over_120s"];
export const metrics = {
  web_open: ["direct", "example"], capability: ["webgpu", "cpu"],
  page: [...kinds, "library", "projects", "trash", "sound", "stem-splitter"],
  source: ["created", "mirli"], example_reuse: kinds,
  model_terms: ["shown", "accepted", "cancelled"],
  model_select: ["available", "cached", "loaded"],
  model_load: ["first", "resume", "cached"], model_ready: timings,
  model_failed: ["error", "cancelled"], model_unload: ["ok"],
  render_start: ["typed", "example", "edited_example", "split"],
  prompt_length: ["1_40", "41_160", "161_500", "501_2000", "over_2000"],
  render_done: timings, render_failed: ["error", "cancelled"],
  output: ["under_5s", "5_30s", "30_60s", "over_60s"],
  save: ["saved", "quota", "error"], play: ["created", "mirli"],
  favorite: ["added", "removed"], audio_export: ["wav", "mp3", "error"],
  outbound: ["desktop", "cloud", "website", "models"],
} satisfies Record<string, string[]>;
export type Metric = keyof typeof metrics;
export function validMetric(event: string, model: string, detail: string): boolean {
  if (event === "model_terms") {
    return (model === "chitra-tiny" || (model !== "none" && model !== "mirli-stereo" && modelIds.some(id => id === model))) &&
      metrics.model_terms.includes(detail);
  }
  return Object.prototype.hasOwnProperty.call(metrics, event) && modelIds.some(id => id === model) &&
    metrics[event as Metric].includes(detail);
}
