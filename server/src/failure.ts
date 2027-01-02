/**
 * One failure taxonomy for everything that can go wrong on the way to a
 * sound: a generation, a model load, a download, a runtime that will not
 * start.
 *
 * `classify()` turns the text of an error into a stable topic, and
 * `buildFailure()` turns an error into the structured `Failure` the UI
 * renders as a card: a title that says what happened, a hint that says why,
 * what to do and what is kept, up to two fixes that link into the app, and
 * the raw text under Details. Rules are ordered most-specific first, and
 * each matches on the message rather than the exception type, because the
 * same cause reaches us as a `ModelError`, a `DownloadError`, a Node errno
 * or an audio.cpp stderr tail depending on where it surfaced.
 *
 * The hints are written for a person, with the wrong diagnosis ruled out
 * where it is common ("this is VRAM, not system RAM"), and never promise
 * more than the server knows.
 */

import type { Failure, FailureFix, FailureTopic } from "./schemas.js";

export type { Failure, FailureFix, FailureTopic };

/** Fixes reused by several topics. The `to` is an app route. */
const FIX = {
  models: { label: "Open Models", to: "/models" },
  settings: { label: "Open Settings", to: "/settings" },
  smallerModel: { label: "Pick a smaller model", to: "/models" },
  processor: { label: "Use the processor", to: "/settings?s=device" },
  downloadModel: { label: "Download it in Models", to: "/models" },
  installRuntime: { label: "Install the runtime in Models", to: "/models" },
  updateRuntime: { label: "Update the runtime in Models", to: "/models" },
  storage: { label: "Check storage in Settings", to: "/settings" },
  hfToken: { label: "Add a Hugging Face token in Settings", to: "/settings" },
  mirror: { label: "Set a download mirror in Settings", to: "/settings" },
  activity: { label: "See the server log", to: "/activity" },
} satisfies Record<string, FailureFix>;

interface Rule {
  topic: FailureTopic;
  /** Every pattern must match (an AND), so a rule can require both "out of
   *  memory" and a GPU word without one swallowing the host-memory case. */
  all: RegExp[];
  title: string;
  hint: string;
  fixes: FailureFix[];
  /** A retry with nothing changed would fail the same way. */
  terminal: boolean;
}

/** ggml and audio.cpp word a failed allocation in many ways: "cudaMalloc
 *  failed: out of memory", "failed to allocate CUDA0 buffer of size …",
 *  "Mimi transformer graph allocation failed". */
const NO_MEMORY =
  /out of memory|OutOfMemory|cudaMalloc|CUDA_ERROR_OUT_OF_MEMORY|OutOfDeviceMemory|alloc_buffer|failed to allocate|allocation failed|insufficient memory/i;

const HOST_MEMORY = {
  title: "The machine ran out of system memory",
  hint:
    "This is RAM, not the GPU. Close other programs or pick a smaller model; on " +
    "Windows a larger paging file also helps. The request itself was fine.",
  fixes: [FIX.smallerModel],
  terminal: false,
};

const RULES: Rule[] = [
  {
    // First: the text around it also says "exited with code" or "could not
    // run", which other rules read as a broken or missing runtime.
    topic: "app_control_blocked",
    all: [/Smart App Control blocked|app control policy blocked/i],
    title: "Windows blocked the audio.cpp runtime",
    hint:
      "Smart App Control, or a policy set by your organization, blocks programs that " +
      "aren't signed, and audio.cpp isn't signed yet. Installing it again won't help. " +
      "Your sounds and settings are not affected.",
    fixes: [],
    terminal: true,
  },
  {
    topic: "paging_file",
    all: [/(?:error|winerror|os error)\s*1455|paging file/i],
    title: "Windows could not map the model into memory",
    hint:
      "Windows error 1455: the paging file is too small to map a model this size, " +
      "even with RAM to spare. Let Windows manage the paging file size, or set it " +
      "to a few GB more than the model, then try again. Nothing on disk changed.",
    fixes: [FIX.smallerModel],
    terminal: true,
  },
  {
    // Before the GPU rule: ggml's names are in the processor's lines too. A
    // "CPU buffer" line alone says nothing: a GPU load prints one as well.
    topic: "host_memory",
    all: [/Running on the processor\.|ggml_aligned_malloc|cpu_buffer_type_alloc_buffer|failed to allocate CPU/, NO_MEMORY],
    ...HOST_MEMORY,
  },
  {
    topic: "gpu_oom",
    all: [
      NO_MEMORY,
      /cuda|gpu|vram|vk::|vulkan|device|ggml/i,
    ],
    title: "The GPU ran out of memory",
    hint:
      "This is video memory, not system RAM. A shorter duration, fewer steps or " +
      "variations, or a smaller model fits; closing other programs that use the GPU " +
      "frees some. Everything already in the library is kept.",
    fixes: [FIX.smallerModel, FIX.processor],
    terminal: false,
  },
  {
    topic: "host_memory",
    all: [
      // SIGKILL: what Linux sends a program when the computer has no memory left.
      /bad_alloc|ERR_MEMORY_ALLOCATION_FAILED|Cannot allocate memory|ENOMEM|not enough memory|WinError 8\b|out of memory|signal SIGKILL/i,
    ],
    ...HOST_MEMORY,
  },
  {
    // Before the Hugging Face rules, which would read its "ECONNRESET" as a
    // failed download.
    topic: "no_audio",
    all: [/audio\.cpp (exited with|stopped answering)[^\n]* while it was working/i],
    title: "audio.cpp stopped before it finished",
    hint:
      "The end of its output is under Details. Running out of memory can look like " +
      "this, so if it happens again, try a shorter duration or a smaller model.",
    fixes: [FIX.smallerModel, FIX.activity],
    terminal: false,
  },
  {
    topic: "backend_mismatch",
    all: [/insufficient driver|cudaErrorInsufficientDriver|no CUDA-capable device|driver version is insufficient/i],
    title: "The CUDA runtime cannot use this GPU driver",
    hint:
      "The CUDA build of audio.cpp needs a newer NVIDIA driver than the one installed. " +
      "Update the driver, or install the CPU or Vulkan runtime instead. Models and " +
      "sounds are untouched.",
    fixes: [FIX.installRuntime],
    terminal: true,
  },
  {
    // Before runtime_missing: "unsupported model family" is a runtime that
    // runs fine and is simply older than the model.
    topic: "runtime_outdated",
    all: [/needs audio\.cpp \S+ or newer|unsupported model family/i],
    title: "This model needs a newer audio.cpp",
    hint:
      "The audio.cpp runtime on this machine is older than this model. Update the " +
      "runtime from Models: the current version keeps working until the new one is " +
      "installed. Your sounds and settings are not affected.",
    fixes: [FIX.updateRuntime],
    terminal: true,
  },
  {
    // An update that won't start leaves the version in use alone, so this is
    // not a missing runtime.
    topic: "runtime_outdated",
    all: [/did not start on this machine/i, /Mirli keeps using/i],
    title: "The audio.cpp update did not start",
    hint: "Mirli keeps using the version it had, and models that run on it still work. The cause is under Details.",
    fixes: [FIX.activity],
    terminal: true,
  },
  {
    topic: "runtime_missing",
    all: [/engine (\([^)]*\) )?isn'?t installed/i],
    title: "The engine for this isn't installed",
    hint: "Install the artwork engine from Settings, or the prompt assistant's engine from Models, then try again.",
    fixes: [FIX.settings, FIX.models],
    terminal: true,
  },
  {
    topic: "runtime_missing",
    all: [
      /audiocpp_cli (disappeared|not found|is missing)|Could not run audio\.cpp|spawn .*ENOENT|runtime (is )?(missing|not installed)|no audio\.cpp runtime|did not start on this machine/i,
    ],
    title: "The audio.cpp runtime is missing or cannot start",
    hint:
      "Every model runs through audio.cpp, and this server has no working copy of it. " +
      "Install it from Models (it is a one-off download). Your sounds and settings " +
      "are not affected.",
    fixes: [FIX.installRuntime],
    terminal: true,
  },
  {
    topic: "disk_full",
    all: [/ENOSPC|no space left|not enough space on the disk|not enough disk space|WinError 112\b|disk (is )?full/i],
    title: "There is not enough disk space",
    hint:
      "There is not enough room for the file on the drive it is written to. Free " +
      "space there, or move the models folder to another drive, then try again. " +
      "The sizes involved are under Details.",
    fixes: [FIX.storage],
    terminal: true,
  },
  {
    // Before the Hugging Face rules, which also match "Could not reach" and
    // "fetch failed".
    topic: "assistant_unreachable",
    all: [/prompt-assistant endpoint at \S+ did not respond/i],
    title: "The prompt assistant took too long",
    hint:
      "No full answer came within a minute. A model running on the CPU can need longer than " +
      "that, and a smaller one is faster. If it keeps happening, restart Mirli, or the server " +
      "the assistant runs on.",
    fixes: [FIX.settings],
    terminal: false,
  },
  {
    topic: "assistant_unreachable",
    all: [/Could not reach the prompt-assistant endpoint/i],
    title: "The prompt assistant did not answer",
    hint:
      "If Mirli's own assistant stopped, it starts again when you retry. If you use another " +
      "server, such as Ollama or LM Studio, check that it is running and that its address in " +
      "Settings is right.",
    fixes: [FIX.settings],
    terminal: false,
  },
  {
    topic: "assistant_refused",
    all: [/Prompt-assistant endpoint \S+ returned HTTP 401\b/i],
    title: "The prompt assistant refused the request",
    hint: "The server wants a valid API key. Check the key for it in Settings.",
    fixes: [FIX.settings],
    terminal: true,
  },
  {
    topic: "assistant_refused",
    all: [/Prompt-assistant endpoint \S+ returned HTTP 403\b/i],
    title: "The prompt assistant refused the request",
    hint:
      "The server did not allow it. That can be the API key, the model or this computer's " +
      "address. Its reply is under Details.",
    fixes: [FIX.settings],
    terminal: true,
  },
  {
    // Whatever the server wrote is quoted in the text, so without this its
    // "ECONNREFUSED" or "SSL" reads as a failed download below.
    topic: "assistant_error",
    all: [/Prompt-assistant endpoint \S+ returned HTTP \d+/i],
    title: "The prompt assistant returned an error",
    hint: "The server answered, but with an error. Its reply is under Details. Check its address and model in Settings.",
    fixes: [FIX.settings],
    terminal: false,
  },
  {
    topic: "hf_gated",
    all: [/download mirror at \S+ answered HTTP 40[13]\b/i],
    title: "The download mirror refused the file",
    hint:
      "Mirli sends your Hugging Face token to huggingface.co only, so a gated model " +
      "can't come from a mirror. To download it from Hugging Face, set Download " +
      "mirror in Settings to https://huggingface.co. Nothing was written.",
    fixes: [FIX.mirror, FIX.models],
    terminal: true,
  },
  {
    topic: "hf_gated",
    all: [/gated|awaiting a review|\b40[13]\b/i, /hugging ?face|hf_repo|huggingface\.co|licence|license|token/i],
    title: "Hugging Face refused the download",
    hint:
      "This model is gated, or the request carried no token for it. Accept the " +
      "licence on the model's Hugging Face page with your account, add an access token " +
      "in Settings, then download again. Nothing was written.",
    fixes: [FIX.hfToken, FIX.models],
    terminal: true,
  },
  {
    topic: "download_stalled",
    all: [/\bstalled|no data for \d+s/i],
    title: "The download stopped receiving data",
    hint:
      "The connection went quiet for too long, more than once. What arrived is " +
      "kept, so a retry continues from there. Check the network, a VPN or a proxy " +
      "first.",
    fixes: [FIX.models],
    terminal: false,
  },
  {
    topic: "download_truncated",
    all: [/ended early|cut short|bytes, expected|got \d+ of \d+ bytes|download is incomplete/i],
    title: "The download ended before the whole file arrived",
    hint:
      "Fewer bytes came back than the server declared, or the size did not match. " +
      "A retry continues from what arrived where it can; if it keeps happening the " +
      "file upstream may have changed and the catalog entry needs a look.",
    fixes: [FIX.models],
    terminal: false,
  },
  {
    topic: "hf_unreachable",
    all: [/Could not reach .*used by the download mirror/i],
    title: "The server could not reach the download mirror",
    hint: "Check the address of the download mirror, then try again. Models already on disk keep working offline.",
    fixes: [FIX.mirror, FIX.models],
    terminal: false,
  },
  {
    topic: "hf_unreachable",
    all: [/Could not reach|fetch failed|ENOTFOUND|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|certificate|TLS|SSL/i],
    title: "The server could not reach huggingface.co",
    hint:
      "No bytes were downloaded. Check the network, a VPN or a proxy, then try " +
      "again. If this network blocks Hugging Face, set a download mirror in " +
      "Settings. Models already on disk keep working offline.",
    fixes: [FIX.mirror, FIX.models],
    terminal: false,
  },
  {
    topic: "model_not_installed",
    all: [/not downloaded|isn'?t installed|Download the weights first|no file matching|has no weights/i],
    title: "The model's weights are not on this machine",
    hint:
      "The request was fine, but there is nothing to run it with yet. Download the " +
      "model from Models and try again.",
    fixes: [FIX.downloadModel],
    terminal: true,
  },
  {
    topic: "model_file_corrupt",
    all: [/gguf|model file|tensor|magic|header/i, /invalid|corrupt|bad|failed to (read|load|open)|unexpected end|truncated/i],
    title: "The model file could not be read",
    hint:
      "audio.cpp opened the weights and could not make sense of them, which usually " +
      "means the download was cut short. Delete the model in Models and download it " +
      "again; sounds made with it before are kept.",
    fixes: [FIX.models],
    terminal: true,
  },
  {
    topic: "timeout",
    all: [/did not finish within|timed out/i],
    title: "audio.cpp did not finish in time",
    hint:
      "A long duration, many steps or rendering on the CPU can take longer than the " +
      "limit. Try a shorter duration or fewer steps, or a lighter model.",
    fixes: [FIX.smallerModel],
    terminal: false,
  },
  {
    topic: "no_audio",
    all: [/wrote no audio|produced no stems|wrote no stems|exited with (?:code|signal)/i],
    title: "audio.cpp ran but produced nothing",
    hint:
      "The runtime exited without writing a file. The tail of its output is under " +
      "Details and usually names the cause: a prompt this model cannot take, a " +
      "weights file that did not finish downloading, or a runtime built for other " +
      "hardware.",
    fixes: [FIX.activity, FIX.models],
    terminal: false,
  },
  {
    topic: "queue_full",
    all: [/queue is full|too many jobs/i],
    title: "The queue is full",
    hint: "Nothing was wrong with the request; there is no room for it this second. Wait for a job to finish and try again.",
    fixes: [FIX.activity],
    terminal: false,
  },
];

// eslint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;]*[A-Za-z]/g;

/** The text of anything thrown, with terminal colour codes removed. */
export function failureText(exc: unknown): string {
  const raw =
    exc instanceof Error
      ? exc.message
      : typeof exc === "string"
        ? exc
        : exc === undefined || exc === null
          ? ""
          : String(exc);
  return raw.replace(ANSI, "").trim();
}

/** The topic for an error or its text, or null when nothing matches. */
export function classify(exc: unknown): FailureTopic | null {
  return matchRule(failureText(exc))?.topic ?? null;
}

/** The first rule that matches. Several can share a topic, so a card comes
 *  from the rule itself, never from a lookup by topic. */
function matchRule(text: string): Rule | null {
  if (!text) return null;
  return RULES.find((rule) => rule.all.every((re) => re.test(text))) ?? null;
}

/** The structured failure for anything thrown. Unclassified errors still get
 *  a card: the first line of the message as the title, no hint, and the whole
 *  text under Details, so nothing is ever less than it was. */
export function buildFailure(exc: unknown, opts: { stage?: string | null } = {}): Failure {
  const detail = failureText(exc) || (exc instanceof Error ? exc.name : "Unknown error");
  const rule = matchRule(detail);
  return {
    topic: rule?.topic ?? null,
    title: rule ? rule.title : firstLine(detail),
    hint: rule ? rule.hint : null,
    fixes: rule ? rule.fixes.slice(0, 2) : [],
    terminal: rule ? rule.terminal : false,
    stage: opts.stage ?? null,
    detail,
  };
}

function firstLine(text: string): string {
  const line = text.split(/\r?\n/, 1)[0]?.trim() ?? "";
  return line.length > 160 ? `${line.slice(0, 157)}…` : line || "Something went wrong";
}
