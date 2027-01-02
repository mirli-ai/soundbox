/**
 * What to say about the queue, for someone who cannot see it.
 *
 * Rendering takes seconds to minutes and the page you started it from may be
 * long gone when it ends, so the start and the end of each job are spoken.
 * Progress is not: a number every two seconds talks over everything else, and
 * the progress bars carry it for whoever wants it.
 */

import { count, getText } from "@/i18n/app";
import { fmt } from "@/i18n/format";
import { shellText } from "@/i18n/en/app/shell";
import type { Job } from "@/lib/api";

const text = () => getText(shellText).spoken;

/** Every job's last known status. Null before the first list arrives. */
export type JobStatuses = ReadonlyMap<string, Job["status"]>;

export function statusesOf(jobs: readonly Job[]): JobStatuses {
  return new Map(jobs.map((job) => [job.id, job.status]));
}

const waiting = (status: Job["status"] | undefined) => status === "queued" || status === "running";

/** A prompt or a script line can be a page long. */
export function shortName(name: string, max = 60): string {
  const line = name.replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max / 2 ? space : undefined)}…`;
}

/** One line for what started or finished since `before`, or null for no news.
 *  A job that was cancelled says nothing: whoever cancelled it knows. */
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
    if (job.status === "running") lines.push(fmt(text().rendering, { name: shortName(nameOf(job)) }));
    else if (job.status === "done" && waiting(was)) lines.push(fmt(text().finished, { name: shortName(nameOf(job)) }));
  }
  return lines.length ? lines.join(". ") : null;
}

/** The jobs that failed since `before`. Apart from the rest, because the page
 *  that started one often speaks its error itself. */
export function newFailures(before: JobStatuses | null, jobs: readonly Job[]): Job[] {
  return before ? jobs.filter((job) => job.status === "error" && waiting(before.get(job.id))) : [];
}

/**
 * Script lines and audiobook paragraphs are a job each, and a book has
 * hundreds. They are followed as one run and spoken at its two ends.
 *
 * Returns the run with these jobs in it, or null when none is under way.
 */
export function followLines(run: JobStatuses | null, lines: readonly Job[]): JobStatuses | null {
  const next = new Map(run ?? []);
  for (const job of lines) if (waiting(job.status) || next.has(job.id)) next.set(job.id, job.status);
  return next.size ? next : null;
}

export function linesWaiting(run: JobStatuses): boolean {
  return [...run.values()].some(waiting);
}

/** What to say once a run is over, or null if all of it was cancelled. */
export function linesNews(run: JobStatuses): string | null {
  const ended = (status: Job["status"]) => [...run.values()].filter((s) => s === status).length;
  const [done, failed] = [ended("done"), ended("error")];
  if (done) return failed ? count(text().linesSomeFailed, done, { failed }) : count(text().linesFinished, done);
  return failed ? count(text().linesFailed, failed) : null;
}
