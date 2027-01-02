/** A batch under `VITE_MOCK=1`: one file fails, one needs nothing, and nothing
 *  is saved. */

import type { BatchItem, BatchRequest } from "@/lib/batch";
import { startMockJob } from "@/lib/mock";

export async function mockBatch(body: BatchRequest): Promise<{ id: string }> {
  const names = "folder" in body ? ["Door.wav", "Broken.wav", "Rain.mp3"] : body.sound_ids.map((_, i) => `Sound ${i + 1}`);
  const items = names.map(
    (name, i): BatchItem => ({
      name,
      sound_id: null,
      status: i === 1 ? "failed" : i === 2 ? "unchanged" : "done",
      error: i === 1 ? "This WAV can't be read." : null,
      sounds: [],
      files: [],
      repaired: body.repair && i !== 2 ? 2 : 0,
      trimmed_s: body.trim && i !== 2 ? 0.4 : 0,
      lufs: body.loudness_lufs,
    }),
  );
  return { id: startMockJob("batch", () => ({ items, sounds: [], export: null }), { split: body.split }).job_id };
}
