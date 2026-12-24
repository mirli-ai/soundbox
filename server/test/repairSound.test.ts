/**
 * Repair as a caller sees it: an edit over HTTP and a tool over MCP that write
 * a new, freshly checked sound and leave the damaged one alone.
 */

import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";
import { readWav, truePeak } from "../src/audio/dsp.js";
import { analyseAudio } from "../src/audio/qa.js";
import { Config } from "../src/config.js";
import { buildMcp } from "../src/mcp/server.js";
import type { Sound } from "../src/schemas.js";
import type { MirliService } from "../src/service.js";

const SR = 44100;
const tone = (clip: number): Float32Array =>
  Float32Array.from({ length: SR }, (_, n) =>
    Math.max(-clip, Math.min(clip, 0.7 * Math.sin((2 * Math.PI * 196 * n) / SR) + 0.25 * Math.sin((2 * Math.PI * 523 * n) / SR))),
  );

let dataDir: string;
let svc: MirliService;
let app: FastifyInstance;
let client: Client;

/** A library sound that carries the check's report, as a render would: judged
 *  on the model's output, then levelled to -16 LUFS on its way to disk. */
function add(name: string, audio: Float32Array, extra: string[] = []): Sound {
  const sound = svc.importSound([audio], SR, { name, source: "import", projectId: null });
  const report = analyseAudio([audio], SR);
  const stored = { ...sound, id: `${sound.id}-checked`, qa: { ...report, reasons: [...report.reasons, ...extra] } };
  svc.db.insertSound(stored, svc.db.getFilename(sound.id)!);
  return svc.getSound(stored.id)!;
}

const edit = (id: string, op: string) =>
  app.inject({ method: "POST", url: `/api/sounds/${id}/edit`, headers: { "x-soundbox": "1" }, payload: { op } });

beforeAll(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "mirli-repair-"));
  const config = new Config(dataDir);
  app = buildApp(config, { serveUi: false });
  await app.ready();
  svc = (app as unknown as { soundbox: MirliService }).soundbox;
  const server = buildMcp(() => svc);
  client = new Client({ name: "test", version: "0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(b), client.connect(a)]);
});

afterAll(async () => {
  await client.close();
  await app.close();
  await rm(dataDir, { recursive: true, force: true });
});

describe("POST /api/sounds/:id/edit", () => {
  it("saves a repaired, rechecked sound beside the original", async () => {
    const source = add("Hot take", tone(0.5));
    expect(source.qa?.verdict).toBe("fail");
    const path = svc.absolutePath(source.id)!;
    // Levelled, its clipped peaks sit too low for the check to see them there.
    expect(analyseAudio(readWav(path).audio, SR).flat_tops).toBe(0);
    const bytes = await readFile(path);

    const res = await edit(source.id, "repair");
    expect(res.statusCode).toBe(201);
    const made = res.json() as Sound;
    expect(made).toMatchObject({ parent_id: source.id, name: "Hot take (repaired)" });
    expect(made.qa).toMatchObject({ verdict: "pass", flat_tops: 0, overs: 0 });

    // The file itself, after 24-bit rounding, not only the report.
    const written = readWav(svc.absolutePath(made.id)!);
    expect(analyseAudio(written.audio, SR)).toMatchObject({ verdict: "pass", flat_tops: 0, overs: 0, clicks: 0 });
    expect(20 * Math.log10(truePeak(written.audio))).toBeLessThanOrEqual(-1);
    expect(await readFile(path)).toEqual(bytes);
  });

  it("offers each half on its own, and says when there is nothing to do", async () => {
    const source = add("Clipped only", tone(0.5));
    expect((await edit(source.id, "declip")).json()).toMatchObject({ name: "Clipped only (de-clipped)" });
    const none = await edit(source.id, "declick");
    expect(none.statusCode).toBe(400);
    expect(none.json().detail).toBe("No clicks found.");
    expect((await edit(add("Clean", tone(2)).id, "repair")).statusCode).toBe(400);
  });

  it("does not pass off garbled words as repaired", () => {
    const source = add("Garbled", tone(0.5), ["garbled (64% of words wrong)"]);
    expect(svc.editSound(source.id, { op: "repair" })?.qa).toMatchObject({
      verdict: "fail",
      reasons: ["garbled (64% of words wrong)"],
    });
  });
});

describe("mirli.repair_sound", () => {
  const call = async (args: Record<string, unknown>) =>
    (await client.callTool({ name: "mirli.repair_sound", arguments: args })) as {
      content: { text: string }[];
      isError?: boolean;
    };

  it("repairs by default and reports the new quality", async () => {
    const source = add("From an agent", tone(0.5));
    const res = await call({ sound_id: source.id });
    expect(res.isError).toBeFalsy();
    expect(JSON.parse(res.content[0]!.text)).toMatchObject({ parent_id: source.id, quality: { verdict: "pass" } });
  });

  it("says so when the sound does not exist", async () => {
    const res = await call({ sound_id: "nope" });
    expect(res.isError).toBe(true);
    expect(res.content[0]!.text).toMatch(/No sound with id nope/);
  });
});
