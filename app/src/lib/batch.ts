/** Batches: the client for `server/src/routes/batch.ts`, and its stand-in
 *  under `VITE_MOCK=1`. */

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { IS_MOCK, request, type Job } from "@/lib/api";
import { mockBatch } from "@/lib/batch-mock";
import { qk } from "@/lib/queries";
import type { ExportChoice } from "@/lib/sound-export";

export interface BatchSteps {
  repair: boolean;
  trim: boolean;
  loudness_lufs: number | null;
  split: { stems: { keep: string[]; rest: "discard" | "merge" } | null } | null;
}

export type BatchRequest = ({ sound_ids: string[] } | { folder: string }) &
  BatchSteps &
  ({ save: "library" } | ({ save: "files" } & ExportChoice));

export interface BatchItem {
  name: string;
  sound_id: string | null;
  status: "waiting" | "running" | "done" | "unchanged" | "failed";
  error: string | null;
  sounds: string[];
  files: string[];
  repaired: number;
  trimmed_s: number;
  lufs: number | null;
}

export interface BatchResult {
  items: BatchItem[];
  sounds: string[];
  export: { id: string; folder: string } | null;
}

/** As it goes, and not only at the end. */
export const batchResult = (job: Job | null): BatchResult | null => (job?.result as unknown as BatchResult | undefined) ?? null;

export function useStartBatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: BatchRequest): Promise<Pick<Job, "id">> =>
      IS_MOCK ? mockBatch(body) : request("/api/batch", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.jobs }),
  });
}
