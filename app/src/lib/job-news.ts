/**
 * What to say about the queue, for someone who cannot see it.
 *
 * Rendering takes seconds to minutes and the page you started it from may be
 * long gone when it ends, so the start and the end of each job are spoken.
 * Progress is not: a number every two seconds talks over everything else, and
 * the progress bars carry it for whoever wants it.
 */

import type { Job } from "@/lib/api";

/** Every job's last known status. Null before the first list arrives. */
export type JobStatuses = ReadonlyMap<string, Job["status"]>;

export function statusesOf(jobs: readonly Job[]): JobStatuses {
  return new Map(jobs.map((job) => [job.id, job.status]));
}

/** One line for what changed since `before`, or null for no news. A job that
 *  was cancelled says nothing: whoever cancelled it knows. */
export function jobNews(
  before: JobStatuses | null,
  jobs: readonly Job[],
  nameOf: (job: Job) => string,
): string | null {
  // What was already there when the app opened is not news.
  if (!before) return null;
  const lines: string[] = [];
  for (const job of jobs) {
    const was = before.get(job.id);
    if (was === job.status) continue;
    const inFlight = was === "queued" || was === "running";
    if (job.status === "running") lines.push(`Rendering: ${nameOf(job)}`);
    else if (job.status === "done" && inFlight) lines.push(`Finished: ${nameOf(job)}`);
    else if (job.status === "error" && inFlight) lines.push(`Failed: ${nameOf(job)}`);
  }
  return lines.length ? lines.join(". ") : null;
}
