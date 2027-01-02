import type { Sound } from "./api";

// Optional browser integrations. Desktop has no collector.
export const webEvents: {
  play?: (sound: Sound & { preview?: boolean }) => void;
  exportAudio?: (file: string, format: "wav" | "mp3" | "error") => void;
  select?: (model: string, status: string) => void;
  share?: (sound: Sound) => void;
} = {};
