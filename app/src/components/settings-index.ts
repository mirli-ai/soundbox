/**
 * Every setting on the Settings page, grouped by what a person is trying to
 * do rather than by which service stores it.
 *
 * This list is the search index and the section nav. Labels and descriptions
 * are in `i18n/en/app/settings.ts`, by id, for both the rows and the search,
 * so the words you search for are the words you see, and
 * `#/settings?s=<id>` deep-links to one.
 */

import { settingsText } from "@/i18n/en/app/settings";
import type { Capabilities, CapabilityKey } from "@/lib/api";

/** The words for each id live there; this file holds no text to translate. */
export type SettingsText = typeof settingsText.en;

export interface SettingsGroupMeta {
  id: keyof SettingsText["groups"];
  /** Dangerous or one-way actions: rendered last, with confirmation. */
  danger?: boolean;
}

export interface SettingMeta {
  id: keyof SettingsText["settings"];
  group: SettingsGroupMeta["id"];
  /** Extra words people search with that are not in the label. */
  keywords?: string[];
}

export const SETTINGS_GROUPS: SettingsGroupMeta[] = [
  { id: "sound" },
  { id: "performance" },
  { id: "models" },
  { id: "helpers" },
  { id: "home" },
  { id: "setup" },
  { id: "storage" },
  { id: "interface" },
  { id: "privacy" },
  { id: "danger", danger: true },
];

export const SETTINGS: SettingMeta[] = [
  // Setup
  {
    id: "setup-simple",
    group: "setup",
    keywords: ["simple", "full", "local", "gpu", "remote", "download", "mode", "setup"],
  },
  {
    id: "setup-include-local",
    group: "setup",
    keywords: ["local", "installed", "simple", "mix"],
  },
  // Sound & files
  {
    id: "output-device",
    group: "sound",
    keywords: ["speaker", "headphones", "headset", "output", "test tone", "sink"],
  },
  {
    id: "output-format",
    group: "sound",
    keywords: ["wav", "mp3", "ogg", "vorbis", "opus", "export", "codec"],
  },
  {
    id: "normalize",
    group: "sound",
    keywords: ["lufs", "volume", "level", "loudness", "normalize"],
  },
  {
    id: "trim-silence",
    group: "sound",
    keywords: ["silence", "cut", "gap"],
  },
  {
    id: "read-numbers",
    group: "sound",
    keywords: ["numbers", "dates", "currency", "units", "speech", "normalize", "pronunciation"],
  },
  {
    id: "pronunciation",
    group: "sound",
    keywords: ["dictionary", "lexicon", "names", "respelling", "ipa", "cmu", "arpabet", "pls", "speech"],
  },
  // Performance
  {
    id: "device",
    group: "performance",
    keywords: ["gpu", "cuda", "mps", "cpu", "hardware"],
  },
  {
    id: "auto-unload",
    group: "performance",
    keywords: ["vram", "memory", "idle", "timeout", "unload"],
  },
  // Models & engines
  {
    id: "audiocpp-mode",
    group: "models",
    keywords: ["audio.cpp", "audiocpp", "runtime", "binary", "external", "managed"],
  },
  {
    id: "models-dir",
    group: "models",
    keywords: ["weights", "path", "directory", "audio.cpp"],
  },
  {
    id: "endpoints",
    group: "models",
    keywords: ["localai", "elevenlabs", "fal", "api", "server", "gateway", "remote"],
  },
  {
    id: "hf-token",
    group: "models",
    keywords: ["huggingface", "hf", "access token", "credentials", "account", "gated"],
  },
  {
    id: "hf-endpoint",
    group: "models",
    keywords: ["huggingface", "hf", "mirror", "endpoint", "china", "proxy", "blocked", "HF_ENDPOINT"],
  },
  // Prompt assistant & artwork
  {
    id: "llm-mode",
    group: "helpers",
    keywords: ["llm", "ollama", "lm studio", "enhance", "rewrite", "openai"],
  },
  {
    id: "artwork",
    group: "helpers",
    keywords: ["image", "cover", "avatar", "stable diffusion", "automatic1111", "comfyui", "sd"],
  },
  // Storage
  {
    id: "data-dir",
    group: "storage",
    keywords: ["profile", "path", "library", "MIRLI_DATA_DIR"],
  },
  {
    id: "sounds-dir",
    group: "storage",
    keywords: ["path", "directory", "disk", "output folder"],
  },
  {
    id: "weights-dir",
    group: "storage",
    keywords: ["path", "disk", "size"],
  },
  // Interface
  {
    id: "language",
    group: "interface",
    keywords: ["language", "locale", "translation", "语言", "中文", "chinese"],
  },
  {
    id: "sidebar-keep",
    group: "interface",
    keywords: ["navigation", "rail", "collapse", "layout"],
  },
  {
    id: "background",
    group: "interface",
    keywords: ["ambient", "animation", "smoke", "liquid", "gradient", "pixel", "none", "visualizer", "motion", "wallpaper"],
  },
  {
    id: "background-reactive",
    group: "interface",
    keywords: ["ambient", "visualizer", "audio", "reactive", "music", "mouse", "pointer", "cursor"],
  },
  // Home Assistant
  {
    id: "wyoming",
    group: "home",
    keywords: ["home assistant", "wyoming", "voice assistant", "assist", "tts", "stt", "smart home", "hass"],
  },
  {
    id: "wyoming-lan",
    group: "home",
    keywords: ["home assistant", "wyoming", "network", "lan", "remote", "security", "password"],
  },
  {
    id: "wyoming-port",
    group: "home",
    keywords: ["home assistant", "wyoming", "10200", "address"],
  },
  // Updates & telemetry
  {
    id: "update-check",
    group: "privacy",
    keywords: ["version", "upgrade", "privacy", "network", "install", "automatic"],
  },
  {
    id: "otel-endpoint",
    group: "privacy",
    keywords: ["otel", "otlp", "opentelemetry", "traces", "metrics", "jaeger", "honeycomb", "agents"],
  },
  // Reset
  {
    id: "clear-hf-token",
    group: "danger",
    keywords: ["delete", "remove", "credentials"],
  },
  {
    id: "rerun-setup",
    group: "danger",
    keywords: ["onboarding", "wizard", "welcome", "reset"],
  },
];

const BY_ID = new Map<string, SettingMeta>(SETTINGS.map((s) => [s.id, s]));

/**
 * The capability a setting needs (see `Capabilities`). A server that turns it
 * off neither shows the row nor finds it in search; rows not listed are
 * always there.
 */
const NEEDS: Record<string, CapabilityKey> = {
  device: "local_models",
  "auto-unload": "local_models",
  "audiocpp-mode": "downloads",
  // Where weights go: only meaningful where models are downloaded.
  "models-dir": "downloads",
  endpoints: "custom_endpoints",
  "hf-token": "downloads",
  "llm-mode": "downloads",
  artwork: "downloads",
  "data-dir": "filesystem",
  "sounds-dir": "filesystem",
  "weights-dir": "downloads",
  "update-check": "updates",
  // The server sends traces to a URL you give it: the same trust as an endpoint.
  "otel-endpoint": "custom_endpoints",
  wyoming: "wyoming",
  "wyoming-lan": "wyoming",
  "wyoming-port": "wyoming",
  "clear-hf-token": "downloads",
  "rerun-setup": "setup_wizard",
};

/** Rows that depend on the setup rather than on a single capability. */
const WHEN: Record<string, (can: Capabilities) => boolean> = {
  // A URL the server fetches model files from, so it needs both.
  "hf-endpoint": (can) => can.downloads && can.custom_endpoints,
  "setup-simple": (can) => !can.setup_locked,
  "setup-include-local": (can) => can.setup === "simple" && !can.setup_locked,
};

export function settingAllowed(id: string, can: Capabilities): boolean {
  const need = NEEDS[id];
  const when = WHEN[id];
  return (!need || Boolean(can[need])) && (!when || when(can));
}

export function settingMeta(id: string): SettingMeta {
  const meta = BY_ID.get(id);
  if (!meta) throw new Error(`Unknown setting id: ${id}`);
  return meta;
}

/** Matches the words on the page (`text`), the English ones and the keywords. */
export function matchesQuery(meta: SettingMeta, query: string, text: SettingsText): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const words = [text, settingsText.en].flatMap((t) => {
    const { label, description } = t.settings[meta.id];
    return [label, description, t.groups[meta.group].title];
  });
  const hay = [...words, ...(meta.keywords ?? [])].join(" ").toLowerCase();
  return q.split(/\s+/).every((word) => hay.includes(word));
}
