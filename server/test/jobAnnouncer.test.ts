// @vitest-environment jsdom
/** The app's spoken job updates and page titles, rendered. */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { JobAnnouncer } from "../../app/src/components/job-announcer.js";
import { PageTitle } from "../../app/src/components/page-title.js";
import { api, type Job } from "../../app/src/lib/api.js";
import { setLanguage } from "../../app/src/i18n/app.js";
import { lk } from "../../app/src/lib/listen-queries.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const job = (id: string, status: Job["status"], kind: Job["kind"] = "generate", error?: string) =>
  ({ id, kind, status, error, request: { prompt: id } }) as Job;

let root: Root;
let jobs: Job[];
let client: QueryClient;

beforeEach(() => {
  vi.useFakeTimers();
  jobs = [];
  vi.spyOn(api, "listJobs").mockImplementation(async () => jobs);
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  document.body.innerHTML = '<div id="page"></div><div id="root"></div>';
  root = createRoot(document.getElementById("root")!);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});
afterEach(() => {
  act(() => root.unmount());
  client.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const render = (node: ReactNode) =>
  act(async () => root.render(createElement(QueryClientProvider, { client }, node)));
const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const said = () => document.querySelector('[role="status"]')!.textContent;
async function now(list: Job[]) {
  jobs = list;
  await act(async () => void (await client.refetchQueries()));
  await wait(0);
}

it("is heard over an open dialog", async () => {
  await render(createElement(JobAnnouncer));
  expect(document.querySelector('[role="status"]')!.getAttribute("aria-live")).toBe("polite");
});

it("speaks a failure once: not when the page already shows it", async () => {
  await render(createElement(JobAnnouncer));
  await wait(0);
  await now([job("rain", "running")]);
  expect(said()).toBe("Rendering: rain");
  await now([job("rain", "error", "generate", "Out of memory")]);
  document.getElementById("page")!.innerHTML = '<div role="alert">Out of memory</div>';
  await wait(2000);
  expect(said()).toBe("Rendering: rain");

  await now([job("door", "running")]);
  await now([job("door", "error", "generate", "No model")]);
  await wait(2000);
  expect(said()).toBe("Failed: door");
});

it("speaks a run of lines at its two ends, across the gap between them", async () => {
  await render(createElement(JobAnnouncer));
  await wait(0);
  await now([job("a", "running", "segment")]);
  expect(said()).toBe("Rendering lines");
  await now([job("a", "done", "segment")]);
  // The next paragraph is queued while nobody is polling.
  jobs = [job("b", "running", "segment"), job("a", "done", "segment")];
  await wait(3500);
  expect(said()).toBe("Rendering lines");
  jobs = [job("b", "done", "segment"), job("a", "done", "segment")];
  await wait(8000);
  expect(said()).toBe("Finished: 2 lines");
});

it("titles a page, and never keeps the last page's title while a name loads", async () => {
  document.title = "Rain on tin · Mirli";
  const at = (path: string) =>
    render(createElement(MemoryRouter, { initialEntries: [path], key: path }, createElement(PageTitle)));
  await at("/listen/b1");
  expect(document.title).toBe("Listen · Mirli");
  await act(async () => void client.setQueryData(lk.manifest("b1"), { book: { title: "Dracula" } }));
  await wait(0);
  expect(document.title).toBe("Dracula · Mirli");
  await at("/library/music");
  expect(document.title).toBe("Music · Mirli");
  await at("/dashboard");
  expect(document.title).toBe("Home · Mirli");
});

it("speaks and titles in the app's language", async () => {
  await setLanguage("zh-cn");
  try {
    await render(createElement(MemoryRouter, null, createElement(JobAnnouncer), createElement(PageTitle)));
    await wait(0);
    await now([job("rain", "running")]);
    expect(said()).toBe("正在渲染：rain");
  } finally {
    await act(() => setLanguage("en"));
  }
});
