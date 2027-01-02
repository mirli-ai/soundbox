/** Speaks each job's start and end. Render once, in the shell. */

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { describeJob, GENERATION_KINDS } from "@/components/queue-indicator";
import { getText } from "@/i18n/app";
import { fmt } from "@/i18n/format";
import { libraryText } from "@/i18n/en/app/library";
import { sharedText } from "@/i18n/en/app/shared";
import { shellText } from "@/i18n/en/app/shell";
import type { Job } from "@/lib/api";
import {
  followLines,
  jobNews,
  linesNews,
  linesWaiting,
  newFailures,
  shortName,
  statusesOf,
  type JobStatuses,
} from "@/lib/job-news";
import { qk, useJobs } from "@/lib/queries";

/** How long a page gets to show a failure before it is spoken from here. */
const FAILURE_WAIT_MS = 1500;
/** A book queues its next paragraph only when the last one is done. */
const BETWEEN_LINES_MS = 3000;

/** An error card or a toast is spoken as it appears. */
function onScreen(job: Job): boolean {
  const words = [job.failure?.title, job.error?.split("\n")[0]].filter((w): w is string => Boolean(w));
  return [...document.querySelectorAll('[role="alert"], [data-sonner-toast]')].some((el) =>
    words.some((w) => el.textContent?.includes(w)),
  );
}

export function JobAnnouncer() {
  const { data } = useJobs();
  const qc = useQueryClient();
  const before = useRef<JobStatuses | null>(null);
  const lines = useRef<JobStatuses | null>(null);
  const timers = useRef(new Set<number>());
  const [news, setNews] = useState({ text: "", seq: 0 });

  // A batch is often left to run: its rows are on its own page.
  const batches = useRef(new Set<string>());
  const navigate = useNavigate();
  useEffect(() => {
    for (const { id, kind, status } of data ?? []) {
      if (kind !== "batch") continue;
      if (status === "queued" || status === "running") batches.current.add(id);
      else if (batches.current.delete(id)) {
        void qc.invalidateQueries({ queryKey: ["sounds"] });
        const page = `/library/batch?job=${id}`;
        if (status !== "done" || window.location.hash.endsWith(page)) continue;
        const t = getText(libraryText).batch;
        toast(`${t.title} · ${getText(sharedText).done}`, { action: { label: t.open, onClick: () => navigate(page) } });
      }
    }
  }, [data, qc, navigate]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    if (!data) return;
    const say = (text: string | null) => {
      if (text) setNews((last) => ({ text, seq: last.seq + 1 }));
    };
    const first = before.current === null;
    const jobs = data.filter((job) => GENERATION_KINDS.has(job.kind));
    const parts = [jobNews(before.current, jobs, describeJob)];
    for (const job of newFailures(before.current, jobs)) {
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        if (!onScreen(job)) say(fmt(getText(shellText).spoken.failed, { name: shortName(describeJob(job)) }));
      }, FAILURE_WAIT_MS);
      timers.current.add(timer);
    }
    before.current = statusesOf(jobs);

    const run = followLines(lines.current, data.filter((job) => job.kind === "segment"));
    if (run && !lines.current && !first) parts.push(getText(shellText).spoken.renderingLines);
    lines.current = run;
    say(parts.filter(Boolean).join(". "));

    if (!run || linesWaiting(run)) return;
    // Nothing is waiting: over, or between two paragraphs. Look once more.
    const timer = window.setTimeout(() => {
      void qc.refetchQueries({ queryKey: qk.jobs }).then(() => {
        const jobsNow = qc.getQueryData<Job[]>(qk.jobs) ?? [];
        const now = followLines(lines.current, jobsNow.filter((job) => job.kind === "segment"));
        if (!now || linesWaiting(now)) return;
        lines.current = null;
        const shown = jobsNow.some((job) => now.has(job.id) && job.status === "error" && onScreen(job));
        if (!shown || [...now.values()].includes("done")) say(linesNews(now));
      });
    }, BETWEEN_LINES_MS);
    return () => window.clearTimeout(timer);
  }, [data, qc]);

  return (
    // `aria-live` as well as the role: an open dialog hides the rest of the
    // page from a screen reader, except what carries the attribute.
    <div className="sr-only" role="status" aria-live="polite">
      {/* A new node each time, so the same words twice are spoken twice. */}
      <span key={news.seq}>{news.text}</span>
    </div>
  );
}
