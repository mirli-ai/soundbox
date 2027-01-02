/**
 * Measures which languages video dubbing works in, on a running Mirli server.
 *
 * Into: one video is dubbed into every language asked for, one at a time. Each
 * take's listen-back transcript is compared with the words it was given, and
 * the takes and the mix are measured as `audio-qa.ts` measures any file.
 *
 *   npx tsx scripts/dub-languages.ts --video talk.mp4 --wav talk.wav --voice own --out <folder>
 *       [--languages all|es,fr] [--source en|auto] [--server http://localhost:7917]
 *       [--weak 0.2] [--dub <id>] [--redo]
 *
 * `--voice own` confirms you may copy the voices in the video. results.json is
 * saved after every language. `--dub <id>` (printed at the start) carries on
 * with that dub and skips finished languages; `--redo` speaks them again.
 *
 * From: every `<code>.wav` in a folder is transcribed with its language
 * detected, and compared with `<code>.txt`. Writes inputs.json and inputs.md.
 *
 *   npx tsx scripts/dub-languages.ts --inputs <folder> --out <folder> [--redo]
 *
 * The error rate is about how clearly a language is spoken, as far as the
 * transcription model can tell. It says nothing about whether the translation
 * is right. Needs ffmpeg on PATH. Exits 1 if anything did not finish.
 */
import { existsSync, mkdirSync, mkdtempSync, openAsBlob, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";

import type { Dub, DubOutputLanguage, DubSetup, DubText } from "../app/src/lib/dub-api";
import { frameCount, readWav } from "../server/src/audio/dsp.js";
import { werTokens, wordErrorRate } from "../server/src/audio/qa.js";
import { analyse, type AudioReport } from "./audio-qa.js";

/* ------------------------------------------------------------ error rate */

export type Unit = "words" | "characters" | "words and characters";

export interface ErrorRate {
  edits: number;
  /** Words or characters in the intended text. */
  units: number;
  unit: Unit;
  /** edits / units */
  rate: number;
}

/** What the product compares `text` in: an unspaced script splits the probe word too. */
const unitOf = (text: string): Unit => (werTokens(`${text} ab`).at(-1) === "ab" ? "words" : "characters");

/** All the edits over all the units, so a short line counts for less than a long one. Null when there is nothing to compare. */
export function errorRate(pairs: { text: string; heard: string }[]): ErrorRate | null {
  let edits = 0;
  let units = 0;
  const kinds = new Set<Unit>();
  for (const { text, heard } of pairs) {
    const { wer, words } = wordErrorRate(text, heard);
    if (!words) continue;
    edits += Math.round(wer * words);
    units += words;
    kinds.add(unitOf(text));
  }
  if (!units) return null;
  return { edits, units, unit: kinds.size > 1 ? "words and characters" : [...kinds][0]!, rate: edits / units };
}

/* --------------------------------------------------------------- records */

type AudioCheck = Omit<AudioReport, "file">;

interface LineRecord {
  text: string;
  spoken: boolean;
  /** Null when nothing listened to it. */
  heard: string | null;
  error: ErrorRate | null;
  /** What was still wrong after the last retry. */
  problem: string | null;
  long: boolean;
  speed: number | null;
  audio: AudioCheck | null;
}

export interface LanguageRecord {
  code: string;
  name: string;
  /** "failed": something went wrong, or some lines have no take. Tried again on the next run. */
  status: "done" | "failed";
  failure: string | null;
  /** False when Mirli has no model that can listen to the language. */
  listener: boolean;
  lines: number;
  spoken: number;
  checked: number;
  /** Null: not checked. */
  error: ErrorRate | null;
  unclear: number;
  long: number;
  sped_up: number;
  max_speed: number | null;
  /** Translating what was stale and speaking, in the last run; null when everything was already spoken. */
  seconds: number | null;
  /** Lines read in that time. */
  lines_read: number;
  mix: AudioCheck | null;
  takes: LineRecord[];
}

interface Results {
  server: string;
  dub_id: string;
  source_language: string | null;
  prepare: { seconds: number; failure: string | null } | null;
  languages: Record<string, LanguageRecord>;
}

const isSpoken = (l: DubText) => l.text.trim() !== "" && l.take !== null && !l.take_stale;

/** `takes` holds each take's measurements by line id. */
export function summarise(
  language: Pick<DubOutputLanguage, "code" | "name" | "check">,
  lines: DubText[],
  takes: ReadonlyMap<string, AudioCheck>,
  run: { mix: AudioCheck | null; seconds: number | null; lines_read: number; failures: string[] },
): LanguageRecord {
  const listener = language.check !== "unchecked";
  const records = lines.map((l): LineRecord => {
    const spoken = isSpoken(l);
    const heard = spoken && listener ? l.take!.heard : null;
    return {
      text: l.text,
      spoken,
      heard,
      error: heard === null ? null : errorRate([{ text: l.text, heard }]),
      problem: spoken ? l.take!.problem : null,
      long: spoken && (l.place?.long ?? false),
      speed: spoken ? (l.place?.speed ?? null) : null,
      audio: takes.get(l.line_id) ?? null,
    };
  });
  const count = (is: (r: LineRecord) => boolean) => records.filter(is).length;
  const spoken = count((r) => r.spoken);
  const speeds = records.flatMap((r) => r.speed ?? []);
  const failures = [...run.failures];
  if (spoken < lines.length) failures.push(`${lines.length - spoken} of ${lines.length} lines not spoken`);
  return {
    code: language.code,
    name: language.name,
    status: failures.length ? "failed" : "done",
    failure: failures.join("; ") || null,
    listener,
    lines: lines.length,
    spoken,
    checked: count((r) => r.heard !== null),
    error: errorRate(records.flatMap((r) => (r.heard === null ? [] : [{ text: r.text, heard: r.heard }]))),
    unclear: count((r) => r.problem !== null),
    long: count((r) => r.long),
    sped_up: count((r) => (r.speed ?? 1) > 1),
    max_speed: speeds.length ? Math.max(...speeds) : null,
    seconds: run.seconds,
    lines_read: run.lines_read,
    mix: run.mix,
    takes: records,
  };
}

/* ---------------------------------------------------------------- tables */

const NOT_CHECKED = "not checked";
const percent = (e: ErrorRate | null) => (e ? `${(e.rate * 100).toFixed(1)}%` : NOT_CHECKED);

function table(head: string[], rows: string[][]): string {
  const line = (cells: string[]) => `| ${cells.map((c) => c.replace(/\|/g, "\\|").replace(/\s+/g, " ")).join(" | ")} |`;
  return [line(head), line(head.map(() => "---")), ...rows.map(line)].join("\n");
}

const byName = <T extends { name: string }>(rows: T[]) => [...rows].sort((a, b) => a.name.localeCompare(b.name, "en"));

function audioCell(r: LanguageRecord): string {
  const bad = r.takes.filter((t) => t.audio && t.audio.verdict !== "PASS");
  const parts = r.mix ? [`mix ${[r.mix.verdict, r.mix.reasons.join(", ")].filter(Boolean).join(": ")}`] : ["no mix"];
  for (const verdict of ["FAIL", "WARN"] as const) {
    const n = bad.filter((t) => t.audio!.verdict === verdict).length;
    if (n) parts.push(`${n} of ${r.spoken} takes ${verdict}`);
  }
  return parts.join("; ");
}

export function resultsTable(records: LanguageRecord[], weak: number): string {
  const rows = byName(records).map((r) => {
    const notes = r.failure ? [`Not finished: ${r.failure}`] : [];
    if (r.listener && r.checked < r.spoken) notes.push(`${r.checked} of ${r.spoken} takes listened to`);
    return [
      `${r.name} (${r.code})`,
      r.error?.unit ?? "-",
      percent(r.error),
      r.error ? (r.error.rate >= weak ? "weak" : "no") : NOT_CHECKED,
      r.checked ? `${r.unclear} / ${r.lines}` : NOT_CHECKED,
      String(r.long),
      r.mix?.truePeak?.toFixed(1) ?? "-",
      r.mix?.lufs?.toFixed(1) ?? "-",
      audioCell(r),
      notes.join("; "),
    ];
  });
  return [
    "# Dubbing, by language",
    "",
    table(
      ["Language", "Unit", "Error rate", "Weak", "Unclear lines / lines", "Too long", "Peak dBTP", "LUFS", "Audio check", "Notes"],
      rows,
    ),
    "",
    "Error rate: edits that turn the intended text into what the transcription model heard, over the units in the intended text, for all lines together. It measures how clearly a language is spoken, not whether the translation is right. Word and character rates are not comparable.",
    "",
    `Weak: an error rate of ${weak} or more. The number is our own choice, not a standard.`,
    "",
    `"${NOT_CHECKED}": nothing listened to the takes, so how clear they are is unknown.`,
    "",
  ].join("\n");
}

export interface InputRecord {
  code: string;
  name: string;
  dub_id: string | null;
  failure: string | null;
  detected: string | null;
  right: boolean;
  lines: number;
  transcript: string;
  /** Null when there is no `<code>.txt` or no transcript. */
  error: ErrorRate | null;
}

export function inputsTable(records: InputRecord[]): string {
  const rows = byName(records).map((r) => [
    `${r.name} (${r.code})`,
    r.detected ?? "none",
    r.right ? "yes" : "no",
    String(r.lines),
    r.error?.unit ?? "-",
    percent(r.error),
    r.failure ?? "",
  ]);
  return [
    "# Dubbing from, by language",
    "",
    table(["Language", "Detected", "Right", "Lines", "Unit", "Error rate", "Notes"], rows),
    "",
    "Error rate: edits that turn the reference text into the transcript, over the units in the reference.",
    "",
  ].join("\n");
}

/* ---------------------------------------------------------------- server */

/** The server itself is gone: no point in trying the next language. */
class Unreachable extends Error {}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** What went wrong with one language. Rethrows what stops them all. */
function failureOf(error: unknown): string {
  if (error instanceof Unreachable) throw error;
  return messageOf(error);
}

class Server {
  private readonly base: string;

  constructor(base: string) {
    this.base = base;
  }

  async send(method: string, path: string, body?: BodyInit, type = "application/json"): Promise<Response> {
    let res: Response | undefined;
    // Measuring a file blocks long enough for the server to close the idle
    // connection, which the next request then fails on. Only reads are safe to repeat.
    for (let tries = method === "GET" ? 3 : 1; !res; tries--) {
      try {
        res = await fetch(this.base + path, { method, body, headers: method === "GET" ? {} : { "Content-Type": type } });
      } catch (error) {
        if (tries <= 1) throw new Unreachable(`${this.base} did not answer (${messageOf(error)}).`);
        await sleep(1000);
      }
    }
    if (res.ok) return res;
    const text = await res.text();
    let detail: unknown = text;
    try {
      detail = (JSON.parse(text) as { detail?: unknown }).detail ?? text;
    } catch {
      // Not JSON: the text says what it says.
    }
    throw new Error(`${method} ${path}: ${res.status} ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
  }

  async json<T>(method: string, path: string, body?: unknown): Promise<T> {
    return (await (await this.send(method, path, body === undefined ? undefined : JSON.stringify(body))).json()) as T;
  }

  async save(path: string, file: string): Promise<void> {
    writeFileSync(file, Buffer.from(await (await this.send("GET", path)).arrayBuffer()));
  }

  dub = (id: string) => this.json<Dub>("GET", `/api/dubs/${id}`);

  /** Wait for a job; throws with its error when it does not end well. */
  async wait(jobId: string): Promise<void> {
    for (let last = ""; ; await sleep(1000)) {
      const job = await this.json<{ status: string; message: string; error?: string | null }>("GET", `/api/jobs/${jobId}`);
      if (job.status === "done") return;
      if (job.status === "error" || job.status === "cancelled") throw new Error(job.error || `The job was ${job.status}.`);
      if (job.message && job.message !== last) console.log(`  ${(last = job.message)}`);
    }
  }

  async run(path: string, body?: unknown): Promise<void> {
    await this.wait((await this.json<{ job_id: string }>("POST", path, body)).job_id);
  }

  async create(wav: string, fields: { file_name: string; mime: string; languages: string[]; source_language: string | null }): Promise<Dub> {
    const { audio, sampleRate } = readWav(wav);
    return await this.json<Dub>("POST", "/api/dubs", {
      name: basename(fields.file_name, extname(fields.file_name)),
      duration_s: frameCount(audio) / sampleRate,
      ...fields,
    });
  }

  async putAudio(id: string, wav: string): Promise<void> {
    await this.send("PUT", `/api/dubs/${id}/audio`, await openAsBlob(wav), "audio/wav");
  }

  /** What the server offers, once every model it needs is installed. */
  async setup(): Promise<DubSetup> {
    const setup = await this.json<DubSetup>("GET", "/api/dubs/setup");
    const missing = setup.needs.filter((n) => !n.ready).map((n) => n.name);
    if (missing.length) throw new Error(`Not installed on this server: ${missing.join(", ")}.`);
    return setup;
  }
}

/* ----------------------------------------------------------------- files */

/** Written beside and moved into place, so a stopped run leaves the last good one. */
function saveJson(file: string, value: unknown): void {
  writeFileSync(`${file}.tmp`, JSON.stringify(value, null, 2));
  renameSync(`${file}.tmp`, file);
}

const readJson = <T>(file: string): T | null => (existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : null);

function measure(file: string): AudioCheck {
  const { file: _, ...check } = analyse(file);
  return check;
}

const secondsSince = (start: number) => Math.round((Date.now() - start) / 100) / 10;

/* ----------------------------------------------------------- dubbing into */

interface Options {
  out: string;
  redo: boolean;
  weak: number;
  video?: string;
  wav?: string;
  languages: string;
  source: string;
  dub?: string;
  consent: boolean;
}

async function dubLanguage(server: Server, dubId: string, language: DubOutputLanguage, { out, redo }: Options): Promise<LanguageRecord> {
  const { code } = language;
  const at = `/api/dubs/${dubId}/languages/${code}`;
  const failures: string[] = [];
  const read = async () => {
    const found = (await server.dub(dubId)).languages.find((l) => l.code === code);
    if (!found) throw new Error("This language is no longer in the dub.");
    return found.lines;
  };

  const start = Date.now();
  let linesRead = 0;
  try {
    // Left over when preparing failed part way, or the language was added later.
    if ((await read()).some((l) => l.translation_stale)) {
      await server.run(`/api/dubs/${dubId}/translate`, { languages: [code] });
    }
    const todo = (await read()).filter((l) => l.text.trim() && (redo || !isSpoken(l)));
    linesRead = todo.length;
    if (todo.length) {
      await server.run(`/api/dubs/${dubId}/speak`, { languages: [code], line_ids: todo.map((l) => l.line_id) });
    }
  } catch (error) {
    failures.push(failureOf(error));
  }
  const seconds = linesRead ? secondsSince(start) : null;

  // Measure whatever there is, also after a failure.
  const lines = await read();
  const takes = new Map<string, AudioCheck>();
  let mix: AudioCheck | null = null;
  const temp = mkdtempSync(join(tmpdir(), "dub-takes-"));
  try {
    for (const line of lines.filter(isSpoken)) {
      const file = join(temp, "take.wav");
      await server.save(`${at}/lines/${line.line_id}/audio`, file);
      takes.set(line.line_id, measure(file));
    }
    if (takes.size) {
      const file = join(out, `${code}.wav`);
      await server.save(`${at}/mix`, file);
      mix = measure(file);
      await server.save(`${at}/subtitles?format=srt`, join(out, `${code}.srt`));
    }
  } catch (error) {
    failures.push(failureOf(error));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  return summarise(language, lines, takes, { mix, seconds, lines_read: linesRead, failures });
}

/** Make the dub, or pick up the one named, and get it as far as having lines. */
async function openDub(server: Server, options: Options, codes: string[], save: (change: Partial<Results>) => void): Promise<Dub> {
  const { video, wav, source } = options;
  let dub: Dub;
  if (options.dub) {
    dub = await server.dub(options.dub);
    if (dub.job_id) {
      console.log("Waiting for the job already running on this dub");
      // How it ended shows in the dub.
      await server.wait(dub.job_id).catch(failureOf);
      dub = await server.dub(dub.id);
    }
    const have = dub.languages.map((l) => l.code);
    const added = codes.filter((c) => !have.includes(c));
    // A language left out of this list would be deleted with its takes.
    if (added.length) dub = await server.json<Dub>("PATCH", `/api/dubs/${dub.id}`, { languages: [...have, ...added] });
  } else {
    if (!video || !wav) throw new Error("Give --video and --wav, or --dub to carry on with one.");
    dub = await server.create(wav, {
      file_name: basename(video),
      mime: /\.mov$/i.test(video) ? "video/quicktime" : "video/mp4",
      languages: codes,
      source_language: source === "auto" ? null : source,
    });
  }
  save({ dub_id: dub.id });
  console.log(`Dub ${dub.id}`);

  if (dub.video && !dub.video.ready && video) {
    await server.send("PUT", `/api/dubs/${dub.id}/video`, await openAsBlob(video), dub.video.mime);
  }
  if (!dub.audio_ready) {
    if (!wav) throw new Error("This dub has no sound yet. Give --wav.");
    await server.putAudio(dub.id, wav);
  }
  if (options.consent) await server.json("PATCH", `/api/dubs/${dub.id}`, { consent: true });

  // Carries on where a stopped one got to.
  if (!dub.lines.length || dub.unfinished) {
    const start = Date.now();
    const failure = await server.run(`/api/dubs/${dub.id}/prepare`).then(() => null, failureOf);
    save({ prepare: { seconds: secondsSince(start), failure } });
    dub = await server.dub(dub.id);
    if (!dub.lines.length) throw new Error(`Preparing failed: ${failure ?? "no lines were found"}`);
    if (failure) console.log(`Preparing stopped early, so each language is translated on its own: ${failure}`);
  }
  save({ source_language: dub.source_language });
  return dub;
}

async function measureOutputs(server: Server, base: string, options: Options): Promise<boolean> {
  const file = join(options.out, "results.json");
  const old = readJson<Results>(file);
  if (old && old.dub_id !== options.dub) {
    throw new Error(`${file} belongs to dub ${old.dub_id}. Carry on with --dub ${old.dub_id}, or choose another --out.`);
  }
  const setup = await server.setup();
  const codes = options.languages === "all" ? setup.outputs.map((l) => l.code) : [...new Set(options.languages.split(",").map((c) => c.trim()))];
  const languages = codes.map((code) => {
    const found = setup.outputs.find((l) => l.code === code);
    if (!found) throw new Error(`Mirli does not dub into "${code}".`);
    return found;
  });

  const results: Results = old ?? { server: base, dub_id: "", source_language: null, prepare: null, languages: {} };
  const save = (change: Partial<Results> = {}) => saveJson(file, Object.assign(results, change));
  const write = () => {
    const text = resultsTable(Object.values(results.languages), options.weak);
    writeFileSync(join(options.out, "results.md"), text);
    return text;
  };

  const dub = await openDub(server, options, codes, save);
  for (const [i, language] of languages.entries()) {
    const label = `${language.name} (${i + 1} of ${languages.length})`;
    if (results.languages[language.code]?.status === "done" && !options.redo) {
      console.log(`${label}: already done`);
      continue;
    }
    console.log(label);
    let record: LanguageRecord;
    try {
      record = await dubLanguage(server, dub.id, language, options);
    } catch (error) {
      record = summarise(language, [], new Map(), { mix: null, seconds: null, lines_read: 0, failures: [failureOf(error)] });
    }
    results.languages[language.code] = record;
    save();
    write();
    console.log(`  ${record.failure ?? `error rate ${percent(record.error)}`}`);
  }
  console.log(`\n${write()}`);
  return languages.every((l) => results.languages[l.code]!.status === "done");
}

/* ----------------------------------------------------------- dubbing from */

async function measureInputs(server: Server, folder: string, { out, redo }: Options): Promise<boolean> {
  const setup = await server.setup();
  const codes = readdirSync(folder).filter((f) => /\.wav$/i.test(f)).map((f) => f.slice(0, -4)).sort();
  if (!codes.length) throw new Error(`No <code>.wav in ${folder}.`);
  const file = join(out, "inputs.json");
  const records = readJson<Record<string, InputRecord>>(file) ?? {};

  for (const code of codes) {
    if (records[code] && !records[code].failure && !redo) continue;
    const name = [...setup.inputs, ...setup.outputs].find((l) => l.code === code)?.name ?? code;
    console.log(name);
    const wav = join(folder, `${code}.wav`);
    let dub: Dub | null = null;
    let failure: string | null = null;
    try {
      // No video is sent: preparing only needs the sound.
      dub = await server.create(wav, {
        file_name: `${code}.mp4`,
        mime: "video/mp4",
        languages: [code === "en" ? "es" : "en"],
        source_language: null,
      });
      await server.putAudio(dub.id, wav);
      await server.run(`/api/dubs/${dub.id}/prepare`);
    } catch (error) {
      failure = failureOf(error);
    }
    // Lines are kept even when translating them failed.
    if (dub) dub = await server.dub(dub.id);
    const transcript = dub?.lines.map((l) => l.source).join(" ") ?? "";
    const reference = join(folder, `${code}.txt`);
    records[code] = {
      code,
      name,
      dub_id: dub?.id ?? null,
      failure,
      detected: dub?.source_language ?? null,
      right: dub?.source_language === code,
      lines: dub?.lines.length ?? 0,
      transcript,
      error: transcript && existsSync(reference) ? errorRate([{ text: readFileSync(reference, "utf8"), heard: transcript }]) : null,
    };
    saveJson(file, records);
    writeFileSync(join(out, "inputs.md"), inputsTable(Object.values(records)));
  }
  const text = inputsTable(Object.values(records));
  writeFileSync(join(out, "inputs.md"), text);
  console.log(`\n${text}`);
  return codes.every((c) => !records[c]!.failure);
}

/* ------------------------------------------------------------------ main */

async function main(): Promise<boolean> {
  const { values } = parseArgs({
    options: {
      server: { type: "string", default: "http://localhost:7917" },
      video: { type: "string" },
      wav: { type: "string" },
      languages: { type: "string", default: "all" },
      out: { type: "string" },
      source: { type: "string", default: "auto" },
      voice: { type: "string" },
      weak: { type: "string", default: "0.2" },
      dub: { type: "string" },
      redo: { type: "boolean", default: false },
      inputs: { type: "string" },
    },
  });
  const { out, voice, inputs, server: url, weak: weakText, ...rest } = values;
  if (!out) throw new Error("Give --out <folder>.");
  const weak = Number(weakText);
  if (!(weak > 0)) throw new Error("--weak is a number above 0, such as 0.2.");
  if (voice !== undefined && voice !== "own") throw new Error('--voice only takes "own".');
  if (!inputs && !rest.dub && !voice) throw new Error("Add --voice own to confirm you may copy the voices in this video.");
  mkdirSync(out, { recursive: true });
  const base = url.replace(/\/+$/, "");
  const server = new Server(base);
  const options: Options = { ...rest, out, weak, consent: voice === "own" };
  return inputs ? await measureInputs(server, inputs, options) : await measureOutputs(server, base, options);
}

if (process.argv[1] && /dub-languages\.ts$/.test(process.argv[1])) {
  main().then(
    (finished) => {
      process.exitCode = finished ? 0 : 1;
    },
    (error: unknown) => {
      console.error(`dub-languages: ${messageOf(error)}`);
      process.exitCode = 2;
    },
  );
}
