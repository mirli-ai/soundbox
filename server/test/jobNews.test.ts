/** What the app says aloud about the render queue (app/src/lib/job-news.ts). */

import { describe, expect, it } from "vitest";

import type { Job } from "../../app/src/lib/api.js";
import { followLines, jobNews, linesNews, linesWaiting, newFailures, shortName, statusesOf } from "../../app/src/lib/job-news.js";

const job = (id: string, status: Job["status"]) => ({ id, status }) as Job;
const nameOf = (j: Job) => j.id;
const news = (before: Job[] | null, after: Job[]) =>
  jobNews(before && statusesOf(before), after, nameOf);

describe("jobNews", () => {
  it("says nothing about what was there when the app opened", () => {
    expect(news(null, [job("rain", "running"), job("door", "error")])).toBeNull();
  });

  it("says when a job starts and finishes", () => {
    expect(news([job("rain", "queued")], [job("rain", "running")])).toBe("Rendering: rain");
    expect(news([job("rain", "running")], [job("rain", "done")])).toBe("Finished: rain");
  });

  it("says nothing while the progress moves, or when a job is cancelled", () => {
    expect(news([job("rain", "running")], [job("rain", "running")])).toBeNull();
    expect(news([job("rain", "running")], [job("rain", "cancelled")])).toBeNull();
  });

  it("keeps failures apart", () => {
    const before = statusesOf([job("rain", "running")]);
    expect(newFailures(before, [job("rain", "error"), job("old", "error")]).map((j) => j.id)).toEqual(["rain"]);
    expect(newFailures(null, [job("rain", "error")])).toEqual([]);
  });

  it("cuts a long prompt short, at a word", () => {
    const said = news([], [job(`a slow\n${"heavy door ".repeat(20)}`, "running")])!;
    expect(said).toMatch(/^Rendering: a slow heavy door .* (heavy|door)…$/);
    expect(shortName("word ".repeat(40)).length).toBeLessThanOrEqual(60);
    expect(shortName("x".repeat(200))).toHaveLength(60);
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

describe("a run of lines", () => {
  it("counts what each line came to, even once it has left the list", () => {
    let run = followLines(null, [job("old", "done"), job("a", "running"), job("b", "queued")]);
    expect(linesWaiting(run!)).toBe(true);
    run = followLines(run, [job("b", "running"), job("a", "done")]);
    run = followLines(run, [job("b", "error"), job("c", "running")]);
    run = followLines(run, [job("c", "done")]);
    expect(linesWaiting(run!)).toBe(false);
    expect(linesNews(run!)).toBe("Finished: 2 lines, 1 failed");
  });

  it("is no run when nothing is under way", () => {
    expect(followLines(null, [job("a", "done")])).toBeNull();
  });

  it("says nothing when all of it was cancelled", () => {
    expect(linesNews(statusesOf([job("a", "cancelled")]))).toBeNull();
    expect(linesNews(statusesOf([job("a", "error")]))).toBe("Failed: 1 line");
  });
});
