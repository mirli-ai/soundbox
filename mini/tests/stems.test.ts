import { expect, it, vi } from "vitest";
import { api, splitFile } from "../src/api";
import { countsAllowed, shareOnce } from "../src/telemetry";
import { sampleKind } from "../../app/src/content/sfx/game-music";
import { creatorHref } from "../../app/src/lib/marketing-links";

vi.mock("../src/model-consent", () => ({ confirmModel: async () => {} }));
vi.mock("../../app/src/lib/api", () => ({ DESKTOP_CAPABILITIES: {} }));
vi.mock("../../app/src/lib/mock", () => ({ mockApi: {} }));
const save = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("../src/song-store", () => ({ loadSongs: async () => [], saveSong: save }));
vi.mock("../src/split-audio", () => ({
  splitAudio: async () => ({ center: new Float32Array(8), sides: new Float32Array(8) }),
}));

it("creates WAVs from a local stereo split and preserves parent links for further separation", async () => {
  const controller = new AbortController();
  const [first, second] = await splitFile(new File(["test"], "mix.wav"), controller.signal, () => {});
  expect(first.name).toBe("mix · Center");
  expect(second.size_bytes).toBe(60);
  expect(first.prompt).toBe("");
  const job = await api.separateSound("browser-htdemucs", first.id, { keep: ["vocals"], rest: "merge" });
  await vi.waitFor(async () => expect(await api.getJob(job.job_id)).toMatchObject({ status: "done" }));
  expect((await api.listSounds({ parent_id: first.id })).total).toBe(2);
  expect(save).toHaveBeenCalledTimes(4);
});

it("keeps local activity offline and uses a unique portrait for each stock voice", async () => {
  expect(countsAllowed()).toBe(false);
  expect(await shareOnce("browser-kokoro-en", "test", false)).toBe(false);
  const voices = await api.listVoices();
  expect(voices.length).toBe(29);
  expect(voices.every(v => !!v.artwork)).toBe(true);
  expect(new Set(voices.map(v => v.artwork)).size).toBe(voices.length);
});

it("keeps prompts and voice selection in the fragment and sends game music to Music", () => {
  expect(sampleKind("chiptune-music")).toBe("music");
  expect(sampleKind("8bit", "dungeon-loop-16bit")).toBe("music");
  expect(sampleKind("8bit", "coin")).toBe("sfx");
  const url = new URL(creatorHref("voice", "Hey & hi?", undefined, "af_heart"));
  expect(url.search).toBe("");
  expect(url.hash).toBe("#/library/speech?prompt=Hey+%26+hi%3F&voice=af_heart");
});

it("links center and sides to a saved sound and includes them in the music library", async () => {
  const [source] = await splitFile(new File(["audio"], "source.wav"), new AbortController().signal, () => {});
  const { job_id } = await api.separateSound("mirli-stereo", source.id);
  await vi.waitFor(async () => expect((await api.getJob(job_id)).status).toBe("done"));
  const children = await api.listSounds({ parent_id: source.id, models: ["browser-htdemucs"] });
  expect(children.total).toBe(2);
  expect(children.items.every(item => item.model === "mirli-stereo" && item.parent_id === source.id)).toBe(true);
});
