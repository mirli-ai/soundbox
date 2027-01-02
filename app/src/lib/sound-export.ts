/**
 * Export presets and sound exports: the client for
 * `server/src/routes/sound-export.ts`, and its stand-in under `VITE_MOCK=1`.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { IS_MOCK, request } from "@/lib/api";
import { mockSoundExportApi } from "@/lib/sound-export-mock";
import type { VariationPlayback } from "@/lib/variation-sets";

export type ExportFormat = "wav" | "ogg" | "opus" | "mp3";
export type NameCase = "keep" | "snake" | "kebab" | "pascal";

export interface PresetSettings {
  format: ExportFormat;
  sample_rate: 22050 | 44100 | 48000;
  bit_depth: 16 | 24;
  channels: "source" | "mono" | "stereo";
  peak_db: number | null;
  naming: string;
  name_case: NameCase;
}

export interface ExportPreset extends PresetSettings {
  id: string;
  name: string;
  built_in: boolean;
  docs: string | null;
  /** Why this machine can't write the format, or null when it can. */
  problem?: string | null;
}

export interface SoundExport {
  id: string;
  folder: string;
  manifest_path: string;
  manifest: {
    helpers?: string[];
    set?: VariationPlayback & { engine: ExportEngine | null };
    sounds: { file: string; id: string; name: string; duration_s: number }[];
  };
}

/** Engines Mirli writes a random-playback file for. */
export const EXPORT_ENGINES = ["godot", "unity", "unreal"] as const;
export type ExportEngine = (typeof EXPORT_ENGINES)[number];

/** Export as a variation set: with its play settings, and a file that sets it
 *  up in an engine. */
export interface SetExport {
  set_id: string;
  engine: ExportEngine | null;
}

export type ExportChoice = { preset_id: string } | { settings: PresetSettings };

export interface SoundExportApi {
  presets(): Promise<ExportPreset[]>;
  createPreset(name: string, settings: PresetSettings): Promise<ExportPreset>;
  updatePreset(id: string, name: string, settings: PresetSettings): Promise<ExportPreset>;
  deletePreset(id: string): Promise<void>;
  run(soundIds: string[], choice: ExportChoice, set?: SetExport): Promise<SoundExport>;
  reveal(exportId: string): Promise<void>;
  /** A zip of the folder, or one file out of it. Null when there is nothing to
   *  link to (the mock). */
  downloadUrl(exportId: string, file?: string): string | null;
}

const preset = (id: string): string => `/api/export-presets/${encodeURIComponent(id)}`;
const exported = (id: string): string => `/api/sound-exports/${encodeURIComponent(id)}`;

const httpApi: SoundExportApi = {
  presets: () => request("/api/export-presets"),
  createPreset: (name, settings) =>
    request("/api/export-presets", { method: "POST", body: JSON.stringify({ name, ...settings }) }),
  updatePreset: (id, name, settings) =>
    request(preset(id), { method: "PUT", body: JSON.stringify({ name, ...settings }) }),
  deletePreset: (id) => request(preset(id), { method: "DELETE" }),
  run: (soundIds, choice, set) =>
    request("/api/sound-exports", { method: "POST", body: JSON.stringify({ sound_ids: soundIds, ...choice, ...set }) }),
  reveal: (id) => request(`${exported(id)}/reveal`, { method: "POST" }),
  downloadUrl: (id, file) => `${exported(id)}/download${file ? `?file=${encodeURIComponent(file)}` : ""}`,
};

export const soundExportApi: SoundExportApi = IS_MOCK ? mockSoundExportApi : httpApi;

const PRESETS = ["export-presets"] as const;

export function useExportPresets() {
  return useQuery({ queryKey: PRESETS, queryFn: () => soundExportApi.presets() });
}

export function useSavePreset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name, settings }: { id: string | null; name: string; settings: PresetSettings }) =>
      id === null ? soundExportApi.createPreset(name, settings) : soundExportApi.updatePreset(id, name, settings),
    onSuccess: () => qc.invalidateQueries({ queryKey: PRESETS }),
  });
}

export function useDeletePreset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => soundExportApi.deletePreset(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: PRESETS }),
  });
}
