import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { chooseAnalytics, leaving, prepareBrowser, rememberTake, stopAnalytics, trackMini } from "../src/analytics";

const model = "browser-kokoro-en";
const storage = new Map<string, string>();
const scripts = vi.fn();
const append = vi.fn();
const events = () => win.dataLayer.filter(row => row[0] === "event").map(row => row[1]);
const win = {
  dataLayer: [] as IArguments[], location: { href: "/measure/" },
  document: { createElement: () => ({}), head: { appendChild: scripts } },
};
const remove = vi.fn();
beforeEach(() => {
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: storage.set.bind(storage), removeItem: storage.delete.bind(storage),
  });
  vi.stubGlobal("location", { origin: "https://mirli.app", search: "", hash: "#/music?prompt=PRIVATE" });
  vi.stubGlobal("document", {
    referrer: "https://example.com/PRIVATE?lyrics=PRIVATE",
    createElement: () => ({ remove, contentWindow: win }),
    body: { appendChild: append.mockImplementation(el => el.onload()) },
  });
});
afterEach(() => {
  stopAnalytics();
  storage.clear();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.clearAllMocks();
});

it("loads only after opting in, excludes internal profiles and stops on withdrawal", () => {
  trackMini("web_open", "direct", "none");
  expect(append).not.toHaveBeenCalled();
  chooseAnalytics(true);
  location.search = "?mirli_internal=1";
  prepareBrowser();
  trackMini("web_open", "direct", "none");
  expect(append).not.toHaveBeenCalled();
  location.search = "?mirli_internal=0";
  prepareBrowser();
  trackMini("web_open", "direct", "none");
  expect(scripts).toHaveBeenCalledTimes(1);
  chooseAnalytics(false);
  expect(remove).toHaveBeenCalled();
  trackMini("web_open", "direct", "none");
  expect(append).toHaveBeenCalledTimes(1);
});

it("limits fields and distinguishes successful generations, splits, repeat exports and unfinished loads", () => {
  chooseAnalytics(true);
  trackMini("page", "PRIVATE", "none");
  expect(append).not.toHaveBeenCalled();
  trackMini("render_done", "1_5s", "mirli-stereo");
  trackMini("render_done", "1_5s", model);
  trackMini("render_done", "1_5s", model);
  rememberTake("blob:PRIVATE");
  for (const type of ["error", "wav", "wav"]) trackMini("audio_export", type, model, "blob:PRIVATE");
  trackMini("model_load", "first", model);
  trackMini("model_failed", "cancelled", model);
  leaving();
  expect(events()).not.toContain("mini_load_abandoned");
  trackMini("model_load", "resume", model);
  leaving();
  expect(events()).toContain("mini_load_abandoned");
  expect(events()).toContain("mini_load_cancelled");
  expect(events().filter(name => name === "mini_generation")).toHaveLength(2);
  for (const name of ["mini_first_generation", "mini_generated_export"]) {
    expect(events().filter(x => x === name)).toHaveLength(1);
  }
  expect(JSON.stringify(win.dataLayer)).not.toContain("PRIVATE");
  expect(JSON.stringify(win.dataLayer)).toContain("https://example.com/");
});

it("distinguishes reloads from later visits and counts each retention day once", () => {
  chooseAnalytics(true);
  vi.useFakeTimers();
  for (const day of [0, 0, 1, 1, 2, 7, 7]) {
    vi.setSystemTime(day * 86400000);
    trackMini("web_open", "direct", "none");
  }
  for (const event of ["mini_first_open", "mini_repeat_open", "mini_day_1", "mini_day_7"]) {
    expect(events().filter(name => name === event)).toHaveLength(1);
  }
  expect(events().filter(name => name === "mini_return_open")).toHaveLength(5);
});
