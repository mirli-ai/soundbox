/** In-memory export presets for `VITE_MOCK=1`: a machine without ffmpeg, the
 *  state in which the most has to be explained. Nothing is written. */

import { mockApi } from "@/lib/mock";
import type { ExportPreset, PresetSettings, SoundExportApi } from "@/lib/sound-export";

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

const base: PresetSettings = {
  format: "wav",
  sample_rate: 48000,
  bit_depth: 16,
  channels: "source",
  peak_db: -1,
  naming: "{name}",
  name_case: "keep",
};

const builtIn = (id: string, name: string, over: Partial<PresetSettings>): ExportPreset => ({
  ...base,
  ...over,
  id,
  name,
  built_in: true,
  docs: null,
});

let presets: ExportPreset[] = [
  builtIn("godot", "Godot", { sample_rate: 44100, channels: "mono", name_case: "snake" }),
  builtIn("godot-music", "Godot music", { format: "ogg", sample_rate: 44100, name_case: "snake" }),
  builtIn("unity", "Unity", { name_case: "pascal" }),
  builtIn("unreal", "Unreal", { name_case: "pascal" }),
  builtIn("web", "Web", { format: "mp3", sample_rate: 44100, name_case: "kebab" }),
  builtIn("mobile", "Mobile", { format: "mp3", sample_rate: 44100, name_case: "snake" }),
];

const LABEL = { wav: "WAV", ogg: "OGG", opus: "Opus", mp3: "MP3" } as const;
const problem = (format: PresetSettings["format"]): string | null =>
  format === "wav"
    ? null
    : `${LABEL[format]} export needs ffmpeg, which was not found on PATH. ` +
      "Install it from https://ffmpeg.org/download.html, or export as WAV.";

export const mockSoundExportApi: SoundExportApi = {
  async presets() {
    await wait(80);
    return presets.map((p) => ({ ...p, problem: problem(p.format) }));
  },
  async createPreset(name, settings) {
    await wait(80);
    if (presets.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      throw new Error(`There is already a preset called ${name}.`);
    }
    const made: ExportPreset = { ...settings, id: crypto.randomUUID(), name, built_in: false, docs: null };
    presets = [...presets, made];
    return made;
  },
  async updatePreset(id, name, settings) {
    await wait(80);
    const next: ExportPreset = { ...settings, id, name, built_in: false, docs: null };
    presets = presets.map((p) => (p.id === id ? next : p));
    return next;
  },
  async deletePreset(id) {
    await wait(80);
    presets = presets.filter((p) => p.id !== id);
  },
  async run(soundIds, choice, set) {
    await wait(400);
    const settings = "settings" in choice ? choice.settings : presets.find((p) => p.id === choice.preset_id)!;
    const refused = problem(settings.format);
    if (refused) throw new Error(refused);
    const sounds = await Promise.all(soundIds.map((id) => mockApi.getSound(id)));
    const id = "20261222-101530-export";
    const folder = `C:\\Users\\you\\.mirli\\exports\\sounds\\${id}`;
    return {
      id,
      folder,
      manifest_path: `${folder}\\manifest.json`,
      manifest: {
        helpers: set?.engine ? [{ godot: "take_set.tres", unity: "TakeSet.cs", unreal: "take_set.py" }[set.engine]] : [],
        sounds: sounds.map((s) => ({
          file: `${s.name}.${settings.format}`,
          id: s.id,
          name: s.name,
          duration_s: s.duration_s,
        })),
      },
    };
  },
  async reveal() {
    await wait(80);
  },
  downloadUrl: () => null,
};
