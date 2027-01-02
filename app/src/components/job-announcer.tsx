/** Speaks each job's start and end. Render once, in the shell. */

import { useEffect, useRef, useState } from "react";

import { describeJob, GENERATION_KINDS } from "@/components/queue-indicator";
import { jobNews, statusesOf, type JobStatuses } from "@/lib/job-news";
import { useJobs } from "@/lib/queries";

export function JobAnnouncer() {
  const { data } = useJobs();
  const before = useRef<JobStatuses | null>(null);
  const [news, setNews] = useState({ text: "", seq: 0 });

  useEffect(() => {
    if (!data) return;
    const jobs = data.filter((job) => GENERATION_KINDS.has(job.kind));
    const text = jobNews(before.current, jobs, describeJob);
    before.current = statusesOf(jobs);
    if (text) setNews((last) => ({ text, seq: last.seq + 1 }));
  }, [data]);

  return (
    <div className="sr-only" role="status">
      {/* A new node each time, so the same words twice are spoken twice. */}
      <span key={news.seq}>{news.text}</span>
    </div>
  );
}
