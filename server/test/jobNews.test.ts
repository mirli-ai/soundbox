/** What the app says aloud about the render queue (app/src/lib/job-news.ts). */

import { describe, expect, it } from "vitest";

import type { Job } from "../../app/src/lib/api.js";
import { jobNews, statusesOf } from "../../app/src/lib/job-news.js";

const job = (id: string, status: Job["status"]) => ({ id, status }) as Job;
const nameOf = (j: Job) => j.id;
const news = (before: Job[] | null, after: Job[]) =>
  jobNews(before && statusesOf(before), after, nameOf);

describe("jobNews", () => {
  it("says nothing about what was there when the app opened", () => {
    expect(news(null, [job("rain", "running"), job("door", "error")])).toBeNull();
  });

  it("says when a job starts, finishes and fails", () => {
    expect(news([job("rain", "queued")], [job("rain", "running")])).toBe("Rendering: rain");
    expect(news([job("rain", "running")], [job("rain", "done")])).toBe("Finished: rain");
    expect(news([job("rain", "running")], [job("rain", "error")])).toBe("Failed: rain");
  });

  it("says nothing while the progress moves, or when a job is cancelled", () => {
    expect(news([job("rain", "running")], [job("rain", "running")])).toBeNull();
    expect(news([job("rain", "running")], [job("rain", "cancelled")])).toBeNull();
  });

  it("does not read out old jobs that only now appear in the list", () => {
    expect(news([], [job("rain", "done"), job("door", "error")])).toBeNull();
  });

  it("puts one job ending and the next starting in one line", () => {
    expect(
      news([job("rain", "running"), job("door", "queued")], [job("rain", "done"), job("door", "running")]),
    ).toBe("Finished: rain. Rendering: door");
  });
});
