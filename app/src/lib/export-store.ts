/**
 * The last export of each story, by job id. Outside the studio, so leaving it
 * while a mix is being made doesn't lose sight of where the file went.
 */

import { create } from "zustand";

interface ExportState {
  jobs: Record<string, string>;
  /** Exports whose end has been announced: coming back must not repeat it. */
  announced: ReadonlySet<string>;
  track: (storyId: string, jobId: string | null) => void;
  announce: (jobId: string) => void;
}

export const useExportStore = create<ExportState>((set) => ({
  jobs: {},
  announced: new Set(),
  track: (storyId, jobId) =>
    set((s) => {
      const { [storyId]: _, ...rest } = s.jobs;
      return { jobs: jobId === null ? rest : { ...rest, [storyId]: jobId } };
    }),
  announce: (jobId) => set((s) => ({ announced: new Set(s.announced).add(jobId) })),
}));
