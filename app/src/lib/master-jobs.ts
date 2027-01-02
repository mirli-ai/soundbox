/**
 * Mastering jobs started from the app, followed outside the dialog that
 * started them: closing the dialog leaves the job running, and the library
 * still picks up the result.
 */

import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { create } from "zustand";

import { getText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import { api, errorMessage, type MasterSettings } from "@/lib/api";

export interface MasterRun {
  settings: MasterSettings;
  /** Set once the job is done. */
  masterId: string | null;
}

/** The latest run for each source sound, by its id. */
export const useMasterRuns = create<{ runs: Record<string, MasterRun> }>(() => ({ runs: {} }));

export function forgetMasterRun(soundId: string): void {
  useMasterRuns.setState(({ runs }) => {
    const rest = { ...runs };
    delete rest[soundId];
    return { runs: rest };
  });
}

const setRun = (soundId: string, run: MasterRun) =>
  useMasterRuns.setState(({ runs }) => ({ runs: { ...runs, [soundId]: run } }));

export function followMasterJob(soundId: string, jobId: string, settings: MasterSettings, qc: QueryClient): void {
  setRun(soundId, { settings, masterId: null });
  const fail = (message: string) => {
    forgetMasterRun(soundId);
    toast.error(message);
  };
  api.subscribeJob(
    jobId,
    (job) => {
      if (job.status === "done") {
        setRun(soundId, { settings, masterId: job.result?.sounds?.[0] ?? null });
        void qc.invalidateQueries({ queryKey: ["sounds"] });
      } else if (job.status === "error") {
        fail(job.error || getText(exportText).master.failed);
      } else if (job.status === "cancelled") {
        forgetMasterRun(soundId);
      }
    },
    (error) => fail(errorMessage(error)),
  );
}
