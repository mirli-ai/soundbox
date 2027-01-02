#!/usr/bin/env node
/**
 * Re-shoot the product screenshots in `site/public/product/` and the docs
 * screenshots in `site/public/docs/`.
 *
 *   node scripts/capture-media.mjs              # every shot
 *   node scripts/capture-media.mjs studio sfx   # only these
 *   node scripts/capture-media.mjs --out tmp/   # somewhere else
 *   node scripts/capture-media.mjs --gifs       # the GIFs in site/public/docs/gifs/ (needs ffmpeg)
 *
 * It starts the app on its in-browser mock backend (no server, no GPU, no data
 * directory) with the demo fixture in `app/src/lib/mock-demo.ts`, drives it
 * with Playwright at a fixed viewport (a larger one for the audiobook shots),
 * and writes each shot as WebP where the pages that use it expect it (`fileFor`
 * below). `site/public/product/manifest.json` records the commit and the day
 * each one was taken, so a run of a few shots updates only their entries.
 *
 * The screenshots went stale once because taking them was manual. To change
 * what a shot shows, edit the fixture or the `SHOTS` table below and run this
 * again; do not hand-edit the images.
 *
 * First run on a machine: `npx playwright install chromium`.
 */

import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** CSS pixels. Shots are written at twice this (2720x1700). Tall enough for
 *  every item in the open sidebar: at 750 the last three are cut off. */
const VIEWPORT = { width: 1360, height: 850 };
/** The GIFs are smaller, and their crops are measured at this size. */
const GIF_VIEWPORT = { width: 1200, height: 750 };
const SCALE = 2;
const WEBP_QUALITY = 0.9;
/** Shots taken at once. Each has its own browser context, so its own mock. */
const PARALLEL = 4;

/** The demo studio project's id, fixed in the fixture so it has a URL. */
const STUDIO = "#/studio/script/story-demo-trailer";

/* ------------------------------------------------------------- staging */

/** Start a sound in the bottom player, so the shot has a player with a real
 *  length in it, then hold it still: a clock that reads differently on every
 *  run would make every re-shoot a diff. */
async function play(page, name) {
  await page.getByRole("button", { name: `Play ${name}`, exact: true }).first().click();
  await page.getByRole("button", { name: "Pause", exact: true }).first().waitFor();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Pause", exact: true }).first().click();
}

/** The Studio, framed so the whole arrangement is in the picture. */
async function frameStudio(page) {
  // Give the timeline the height its five lanes need: drag the divider
  // between it and the script up.
  const divider = page.getByRole("separator", { name: "Resize Script and Timeline" });
  const box = await divider.boundingBox();
  if (!box) throw new Error("The Script/Timeline divider is not on the page");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 40, { steps: 4 });
  await page.mouse.move(x, y - 72, { steps: 4 });
  await page.mouse.up();

  // Two steps out: the half-minute trailer fits the lane width.
  const zoomOut = page.getByRole("button", { name: "Zoom out", exact: true });
  await zoomOut.click();
  await zoomOut.click();

  // The script lists every clip, and the first two are the music bed and the
  // rain. Scroll to the first spoken line: the words are the point of it.
  await page.getByText("They sealed the vault a hundred years ago.").first().evaluate((line) => {
    let scroller = line.parentElement;
    while (scroller && scroller.scrollHeight <= scroller.clientHeight + 1) scroller = scroller.parentElement;
    if (!scroller) return;
    const row = line.closest("li, [data-segment-id]") ?? line;
    scroller.scrollTop += row.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 4;
  });
  await page.mouse.move(4, 4);
}

/** Describe a voice, wait for its takes and pick one. */
async function describeVoice(page) {
  await page.getByLabel("Description").fill("A lighthouse keeper in his seventies, low and weathered, in no hurry");
  await page.getByLabel("Sample line").fill("The lamp goes on at dusk. It has never once gone on late.");
  await page.getByRole("button", { name: /^Generate/ }).click();
  await page.getByRole("radio").nth(1).click({ timeout: 30_000 });
  await page.getByPlaceholder("Narrator").fill("The Keeper");
  await page.evaluate(() => document.activeElement?.blur());
  await page.mouse.move(4, 4);
}

/** Nine seconds of a little platformer, recorded for this. */
const PLATFORMER = path.join(ROOT, "scripts/capture-assets/platformer.mp4");

/** Open a story with the platformer's video, a marker on each moment and a
 *  sound on each marker. The times are read off the video's frames. */
async function scoreVideo(page) {
  const story = await page.evaluate(async () => {
    const { mockApi: api } = await import("/src/lib/mock.ts");
    const sounds = {
      jump: { prompt: "Jump, short rising boing", duration_s: 0.4 },
      coin: { prompt: "Coin, bright two-note pickup", duration_s: 0.5 },
      crate: { prompt: "Crate smash, wooden planks splintering", duration_s: 0.95 },
      door: { prompt: "Stone door, heavy slab grinding open", duration_s: 1.8 },
      win: { prompt: "Win jingle, bright chiptune", duration_s: 1.5 },
    };
    const model = (await api.listSounds({ q: "Vault door slam" })).items[0].model;
    const jobs = {};
    for (const [key, s] of Object.entries(sounds)) jobs[key] = (await api.generate({ ...s, model, category: "sfx" })).job_id;
    const made = {};
    for (const [key, id] of Object.entries(jobs)) {
      let job = await api.getJob(id);
      while (job.status !== "done") {
        if (job.status === "error") throw new Error(job.error);
        await new Promise((r) => setTimeout(r, 200));
        job = await api.getJob(id);
      }
      made[key] = job.result.sounds[0];
    }
    const { id } = await api.createStory("Little platformer", undefined, "music");
    const clips = [
      ["jump", 0, 1.3], ["coin", 1, 1.7], ["jump", 0, 2.5], ["coin", 1, 2.75], ["jump", 0, 3.5], ["coin", 1, 3.95],
      ["crate", 2, 4.5], ["door", 2, 5.5], ["win", 1, 7.5],
    ];
    for (const [key, track_index, start_s] of clips)
      await api.createSegment(id, { sound_id: made[key], text: sounds[key].prompt.split(",")[0], track_index, start_s, duration_s: sounds[key].duration_s });
    for (const [i, name] of ["Jumps", "Pickups", "World"].entries()) await api.updateTrack(id, i, { name });
    await api.addMarkers(id, [[1.7, "First coin"], [4.5, "Crate"], [5.5, "Door opens"], [7.5, "Flag"]].map(([at_s, name]) => ({ at_s, name })));
    return id;
  });
  await page.goto(page.url().replace(/#.*$/, `#/studio/music/${story}`));
  await page.locator('section[aria-label="Timeline"]').waitFor();
  await page.locator('section[aria-label="Timeline"] input[type="file"][accept*="video/"]').last().setInputFiles(PLATFORMER);
  await page.locator('section[aria-label="Video"] video').waitFor();
  await page.waitForTimeout(800);

  // The Prompt panel has no part in this: close it, and give the picture its room.
  await page.getByRole("button", { name: "Close Prompt", exact: true }).click();
  const divider = page.getByRole("separator", { name: "Resize the panels", exact: true });
  const d = await divider.boundingBox();
  if (d) {
    await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2);
    await page.mouse.down();
    await page.mouse.move(d.x - 60, d.y + d.height / 2, { steps: 5 });
    await page.mouse.move(d.x - 170, d.y + d.height / 2, { steps: 5 });
    await page.mouse.up();
  }
  const zoomIn = page.getByRole("button", { name: "Zoom in", exact: true });
  await zoomIn.click();
  // Park the playhead on the crate breaking.
  const timeline = await page.locator('section[aria-label="Timeline"]').boundingBox();
  const crate = await page.getByText("Crate", { exact: true }).first().boundingBox();
  await page.mouse.click(crate.x + 14, timeline.y + 56);
}

/** Make a set of six from one footstep, and open it. */
async function footstepSet(page) {
  const set = await page.evaluate(async () => {
    const { mockVariationSetApi: sets } = await import("/src/lib/variation-sets-mock.ts");
    const { mockApi: api } = await import("/src/lib/mock.ts");
    const model = (await api.listSounds({ q: "Vault door slam" })).items[0].model;
    const { job_id } = await api.generate({ prompt: "Boot step on gravel, single heavy footfall", duration_s: 0.6, model, category: "sfx" });
    let job = await api.getJob(job_id);
    while (job.status !== "done") {
      if (job.status === "error") throw new Error(job.error);
      await new Promise((r) => setTimeout(r, 200));
      job = await api.getJob(job_id);
    }
    const source = await api.getSound(job.result.sounds[0]);
    const made = await sets.makeVariants(source.id, { count: 5, pitch_semitones: 2, volume_db: 3, tone_db: 2 });
    await sets.update(made.set.id, { pitch_semitones: 1, volume_db: 2 });
    return made.set.id;
  });
  await page.goto(page.url().replace(/#.*$/, `#/library/sets/${set}`));
  await page.getByRole("button", { name: "Play next" }).waitFor();
}

/* ------------------------------------------------------------ audiobooks */

/** The audiobook shots are taken in a larger window: the editor has three
 *  panes and a timeline, and in a smaller window the paragraphs are a sliver. */
const BOOK_VIEWPORT = { width: 1440, height: 900 };

/** The mock's sample book, from `app/src/lib/audiobook-mock.ts`. */
const BOOK = "The Lantern at Gull Point";

async function openBook(page) {
  await page.getByText(BOOK).first().click();
  await page.getByRole("tab", { name: "Cast" }).waitFor();
}

/** The sample book's narrator and Mara point at voices the demo fixture does
 *  not have, so the pickers read "Voice not installed". Cast them with the
 *  fixture's own voices, through the Cast tab, the way a person would. */
async function castBook(page) {
  await page.getByRole("tab", { name: "Cast" }).click();
  for (const name of [/^Narrator/, /^Mara/]) {
    await page.getByRole("combobox").filter({ hasText: "Voice not installed" }).first().click();
    await page.getByRole("option", { name }).click();
    await page.waitForTimeout(300);
  }
}

async function hideTimeline(page) {
  await page.getByRole("button", { name: "Hide the timeline" }).click();
}

/** Turn the prompt assistant on in the mock. Reloading would reset the mock,
 *  so this calls it in place and waits out the status query's 10 s
 *  staleTime (App.tsx) before the book page mounts and asks again. */
async function assistantOn(page) {
  await page.evaluate(async () => {
    const { mockApi } = await import("/src/lib/mock.ts");
    await mockApi.updateSettings({ llm_mode: "managed" });
  });
  await page.waitForTimeout(10_500);
}

/**
 * One row per image. `route` is the app's hash route; `theme` defaults to the
 * app's default (dark); `prepare` runs once the page has settled and gets the
 * page to the state worth photographing.
 *
 * `clip`, when set, returns the rectangle (CSS pixels) to keep.
 *
 * @type {{ name: string, route: string, theme?: "light" | "dark", jpeg?: boolean, viewport?: { width: number, height: number }, prepare?: (page: import("playwright").Page) => Promise<void>, clip?: (page: import("playwright").Page) => Promise<{ x: number, y: number, width: number, height: number }> }[]}
 */
const SHOTS = [
  { name: "app-dashboard", route: "#/dashboard" },
  { name: "app-dashboard-light", route: "#/dashboard", theme: "light" },
  // Also as a JPEG: link previews and search engines read the Studio shot
  // (og:image, schema.org `screenshot`), and not all of them read WebP.
  { name: "app-studio", route: STUDIO, prepare: frameStudio, jpeg: true },
  {
    name: "app-sfx",
    route: "#/library/sfx",
    prepare: (page) => page.getByRole("button", { name: /^Play / }).first().waitFor(),
  },
  { name: "app-music", route: "#/library/music", prepare: (page) => play(page, "Ember Run (main theme)") },
  { name: "app-library", route: "#/library", prepare: (page) => play(page, "Low Tide") },
  {
    name: "app-details",
    route: "#/library",
    prepare: async (page) => {
      await page.getByRole("button", { name: "Details for Rain on tin roof", exact: true }).first().click();
      await page.waitForTimeout(400);
      await play(page, "Rain on tin roof");
    },
  },
  { name: "app-voice-lab", route: "#/voice/lab" },
  {
    name: "app-models",
    route: "#/models",
    prepare: (page) => page.getByRole("button", { name: "Show packs", exact: true }).click(),
  },
  { name: "app-agents", route: "#/agents" },
  { name: "app-voice-new", route: "#/voice/new" },
  { name: "app-voice-clone", route: "#/voice/new/clone" },
  { name: "app-voice-design", route: "#/voice/new/describe", viewport: { width: 1200, height: 1000 }, prepare: describeVoice },
  {
    name: "app-studio-video",
    route: "#/dashboard",
    viewport: { width: 1360, height: 640 },
    prepare: async (page) => {
      await scoreVideo(page);
      await page.waitForTimeout(2500);
      await page.mouse.move(4, 4);
    },
  },
  { name: "app-variation-set", route: "#/library", viewport: { width: 1200, height: 800 }, prepare: footstepSet },
  {
    name: "app-audiobook-import",
    route: "#/audiobooks",
    viewport: BOOK_VIEWPORT,
    prepare: async (page) => {
      // The mock reads any file as its sample, the opening of Pride and Prejudice.
      await page.getByRole("button", { name: "Import manuscript" }).first().click();
      await page
        .locator('input[type="file"]')
        .first()
        .setInputFiles({ name: "pride-and-prejudice.epub", mimeType: "application/epub+zip", buffer: Buffer.from("epub") });
      await page.getByRole("button", { name: "Next", exact: true }).waitFor();
      // Select Chapter I, so the pane beside the list shows the book.
      await page.getByRole("textbox", { name: "Section title" }).nth(3).focus();
      await page.mouse.move(4, 4);
    },
  },
  {
    name: "app-audiobook-cast",
    route: "#/audiobooks",
    viewport: BOOK_VIEWPORT,
    // Also a JPEG: the /audiobooks page's share card.
    jpeg: true,
    prepare: async (page) => {
      await openBook(page);
      await castBook(page);
      await page.mouse.move(4, 4);
    },
  },
  {
    name: "app-audiobook-pronounce",
    route: "#/audiobooks",
    viewport: BOOK_VIEWPORT,
    prepare: async (page) => {
      await openBook(page);
      await castBook(page);
      await hideTimeline(page);
      await page.getByRole("tab", { name: "Pronounce" }).click();
      await page.getByLabel("Term", { exact: true }).last().fill("Marlow");
      const replacement = page.getByLabel("Replacement", { exact: true }).last();
      await replacement.fill("MAR-low");
      await replacement.press("Enter");
      // The "marked stale" toast would sit over the corner of the shot.
      await page.waitForTimeout(5000);
      await page.mouse.move(4, 4);
    },
  },
  {
    name: "app-audiobook-assistant",
    route: "#/audiobooks",
    viewport: BOOK_VIEWPORT,
    prepare: async (page) => {
      await assistantOn(page);
      await openBook(page);
      await castBook(page);
      await hideTimeline(page);
      await page.getByRole("tab", { name: "assistant" }).click();
      await page.locator("textarea").last().fill("Make Juno the narrator and pronounce Marlow as MAR-low");
      await page.getByRole("button", { name: "Send", exact: true }).click();
      await page.getByRole("button", { name: /^Accept all/ }).waitFor();
      await page.mouse.move(4, 4);
    },
  },
  {
    name: "app-audiobook-beds",
    route: "#/audiobooks",
    viewport: BOOK_VIEWPORT,
    prepare: async (page) => {
      await openBook(page);
      await castBook(page);
      await hideTimeline(page);
      await page.getByRole("tab", { name: "Inspect" }).click();
      await page.getByRole("button", { name: "Suggest soundscape" }).click();
      const first = page.getByText(/^Ambience:/).first();
      await first.waitFor();
      await first.scrollIntoViewIfNeeded();
      await page.mouse.move(4, 4);
    },
  },
  {
    name: "app-audiobook-acx",
    route: "#/audiobooks",
    viewport: BOOK_VIEWPORT,
    prepare: async (page) => {
      await openBook(page);
      await castBook(page);
      await page.getByRole("button", { name: "Export", exact: true }).click();
      await page.getByRole("tab", { name: "ACX check" }).click();
      await page.getByRole("button", { name: "Run check" }).click();
      await page.getByText(/chapters pass$/).waitFor();
      await page.mouse.move(4, 4);
    },
  },
  {
    name: "app-listen-player",
    route: "#/listen/pride-and-prejudice",
    viewport: BOOK_VIEWPORT,
    prepare: async (page) => {
      // Listening opens the full player, with the read-along beside it.
      await page.getByRole("button", { name: /^(Resume|Listen)/ }).first().click();
      await page.getByRole("button", { name: "Bookmark" }).last().waitFor();
      // Let the read-along reach a line, then hold it still.
      await page.waitForTimeout(2500);
      await page.getByRole("button", { name: "Pause", exact: true }).last().click();
      await page.mouse.move(4, 4);
    },
  },
  { name: "app-listen-explore", route: "#/listen/explore", viewport: BOOK_VIEWPORT },
  {
    name: "app-trash",
    route: "#/audiobooks",
    viewport: BOOK_VIEWPORT,
    prepare: async (page) => {
      // Delete the second sample book and wait for the delete to be sent, then
      // look in the trash. The toast with its Undo is still up, on purpose:
      // the shot shows both ways back.
      await page.getByRole("button", { name: "More for Field Notes" }).click();
      await page.getByRole("menuitem", { name: "Delete book" }).click();
      await page.waitForTimeout(7000);
      await page.goto(page.url().replace(/#.*$/, "#/trash"));
      await page.getByText("Field Notes").waitFor();
    },
  },
  // docs: start
  {
    name: "docs-start-setup",
    route: "#/dashboard",
    prepare: (page) => docsStartFresh(page, { setup: true }),
    clip: (page) => docsBox(page.getByRole("dialog")),
  },
  {
    name: "docs-start-models",
    route: "#/dashboard",
    prepare: async (page) => {
      await docsStartFresh(page, { route: "#/models" });
    },
  },
  {
    name: "docs-start-installed",
    route: "#/dashboard",
    prepare: (page) => docsStartFresh(page, { route: "#/models", install: [DOCS_SFX] }),
    clip: (page) =>
      docsBox(page.getByRole("button", { name: "Load Stable Audio 3.0 SFX (audio.cpp)", exact: true }), { rowOf: true }),
  },
  {
    name: "docs-start-model-details",
    route: "#/dashboard",
    prepare: async (page) => {
      await docsStartFresh(page, { route: "#/models" });
      await page.getByRole("button", { name: /^Stable Audio 3\.0 SFX \(audio\.cpp\) by .* Show details$/ }).click();
      await page.waitForTimeout(800);
    },
  },
  {
    name: "docs-start-noncommercial",
    route: "#/dashboard",
    prepare: async (page) => {
      await docsStartFresh(page, { route: "#/models" });
      await page.getByRole("button", { name: "Download HTDemucs 6-stem separation (audio.cpp)", exact: true }).click();
      // The row opens the model's panel with the question on it, but React's
      // development double-mount drops the question. Ask again from the panel.
      await page.waitForTimeout(600);
      if (!(await page.getByRole("dialog").count())) {
        await page.getByRole("button", { name: "Download HTDemucs 6-stem separation (audio.cpp)", exact: true }).last().click();
      }
      await page.getByRole("dialog").waitFor();
      await page.waitForTimeout(600);
    },
    clip: (page) => docsBox(page.getByRole("dialog")),
  },
  {
    name: "docs-start-create",
    route: "#/dashboard",
    prepare: async (page) => {
      await docsStartFresh(page, { route: "#/library/sfx", install: [DOCS_SFX], emptyLibrary: true });
      await page.getByPlaceholder("heavy wooden door slam, dry room, close mic").first().fill(DOCS_PROMPT);
    },
  },
  {
    name: "docs-start-first-sound",
    route: "#/dashboard",
    // A "Recent" list joins the sidebar once there is a sound.
    viewport: { width: 1360, height: 950 },
    prepare: async (page) => {
      await docsStartFresh(page, { route: "#/library/sfx", install: [DOCS_SFX], emptyLibrary: true });
      await docsGenerate(page);
    },
  },
  {
    name: "docs-start-sound-menu",
    route: "#/dashboard",
    // A "Recent" list joins the sidebar once there is a sound.
    viewport: { width: 1360, height: 950 },
    prepare: async (page) => {
      await docsStartFresh(page, { route: "#/library/sfx", install: [DOCS_SFX], emptyLibrary: true });
      await docsGenerate(page);
      await page.getByRole("button", { name: "More actions for rusty metal gate creaking open", exact: true }).first().click();
      await page.getByRole("menu").waitFor();
      await page.waitForTimeout(400);
    },
  },
  {
    name: "docs-start-failure",
    route: "#/library/sfx",
    prepare: async (page) => {
      await page.getByPlaceholder("heavy wooden door slam, dry room, close mic").first().fill("fail: oom");
      await page.getByRole("button", { name: "Generate", exact: true }).first().click();
      await page.getByText("The GPU ran out of memory").first().waitFor({ timeout: 20_000 });
      await page.getByText("Details", { exact: true }).first().click();
      await page.getByPlaceholder("heavy wooden door slam, dry room, close mic").first().fill("");
    },
    clip: (page) => docsBox(page.getByText("The GPU ran out of memory").first(), { cardOf: true }),
  },
  {
    name: "docs-start-hf-token",
    route: "#/settings?s=hf-token",
    clip: (page) =>
      docsSpan(page.getByText("Hugging Face token", { exact: true }).first(), page.getByRole("button", { name: "Save token" })),
  },
  {
    name: "docs-start-playback",
    route: "#/settings?s=output-device",
    clip: (page) =>
      docsSpan(page.getByText("Playback device", { exact: true }).first(), page.getByText("Play test tone").first()),
  },
  // docs: making
  // The kind pages also render a phone composer, hidden at this width, so ids
  // like #prompt match twice: everything below is scoped to the Create panel.
  // The app starts with the sidebar folded to an unlabelled icon rail, and the
  // guides say "In the sidebar, click Create", so most of these open it first
  // with the sidebar's own shortcut (Ctrl+B, components/ui/sidebar.tsx).
  {
    name: "docs-making-create",
    route: "#/library/sfx",
    prepare: async (page) => {
      await page.keyboard.press("Control+b");
      await page.locator('aside[aria-label="Create"]').locator("#prompt").fill("heavy wooden door slamming shut in a cold stone corridor");
    },
  },
  {
    name: "docs-making-sfx-seed",
    route: "#/library/sfx",
    prepare: async (page) => {
      await page.keyboard.press("Control+b");
      await page.locator('aside[aria-label="Create"]').locator("#prompt").fill("glass bottle shattering on concrete, close mic");
      await page.locator('aside[aria-label="Create"]').getByRole("button", { name: /^Seed: / }).click();
      await page.getByRole("button", { name: "Lock seed to reuse it" }).click();
      await page.locator("#seed").fill("4182");
    },
  },
  {
    name: "docs-making-music",
    route: "#/library/music",
    prepare: async (page) => {
      await page.keyboard.press("Control+b");
      await page.locator('aside[aria-label="Create"]').locator("#instrumental").click();
      await page.locator('aside[aria-label="Create"]').locator("#prompt").fill(
        "synthwave, 110 BPM, analog bass arpeggio, gated reverb drums, airy female vocal",
      );
      await page.locator('aside[aria-label="Create"]').locator("#lyrics").fill(
        "[verse]\nNeon on the water\nCity never sleeps\n\n[chorus]\nRun, run, Ember Run",
      );
    },
  },
  {
    name: "docs-making-music-extend",
    route: "#/library/music",
    prepare: async (page) => {
      await page.keyboard.press("Control+b");
      // With the sidebar open the row is too narrow for its quick Extend, so
      // take the same command from the row's menu, as the guide does.
      await page.getByRole("button", { name: "More actions for Ember Run (main theme)", exact: true }).click();
      await page.getByRole("menuitem", { name: "Extend this track" }).click();
    },
  },
  {
    name: "docs-making-speech",
    route: "#/library/speech",
    prepare: async (page) => {
      await page.keyboard.press("Control+b");
      await page.locator('aside[aria-label="Create"]').getByRole("button", { name: /^Voice: / }).click();
      await page.getByRole("button", { name: /Narrator/ }).first().click();
      await page.locator('aside[aria-label="Create"]').locator("#prompt").fill("Some doors are closed for a reason.");
    },
  },
  {
    name: "docs-making-voice-lab",
    route: "#/voice/lab",
    prepare: async (page) => {
      await page.keyboard.press("Control+b");
      await page.getByRole("button", { name: "Details for Mara", exact: true }).click();
    },
  },
  {
    name: "docs-making-voice-clone",
    route: "#/voice/new/clone",
    prepare: (page) => page.keyboard.press("Control+b"),
  },
  {
    name: "docs-making-library-menu",
    route: "#/library",
    prepare: async (page) => {
      await page.keyboard.press("Control+b");
      await page.getByRole("button", { name: "More actions for Vault door slam", exact: true }).click();
    },
  },
  {
    // The demo's one failed take, Thunder crack, at the foot of the SFX list
    // with its Clipped label, and the two effects above it for context.
    name: "docs-making-quality",
    route: "#/library/sfx",
    prepare: async (page) => {
      await page.getByText("Thunder crack", { exact: true }).first().scrollIntoViewIfNeeded();
      await page.mouse.move(4, 4);
    },
    clip: async (page) => {
      const top = await docsBox(page.getByText("Coin pickup", { exact: true }).first(), { rowOf: true, pad: 10 });
      const end = await docsBox(page.getByText("Thunder crack", { exact: true }).first(), { rowOf: true, pad: 10 });
      return { ...top, height: end.y + end.height - top.y };
    },
  },
  {
    name: "docs-making-sound-page",
    route: "#/sounds/snd-demo-theme",
    prepare: (page) => page.keyboard.press("Control+b"),
  },
  {
    name: "docs-making-stems",
    route: "#/sounds/snd-demo-theme",
    prepare: async (page) => {
      await page.getByRole("button", { name: "Split into stems", exact: true }).click();
      await page.getByRole("dialog").getByRole("button", { name: /vocals/i }).first().click();
    },
  },
  {
    name: "docs-making-artwork",
    route: "#/settings",
    prepare: async (page) => {
      await page.keyboard.press("Control+b");
      await page.locator("#image-mode").click();
      await page.getByRole("option", { name: "Local", exact: true }).click();
      // Changing the mode does not refetch the artwork status, and queries stay
      // fresh for 10 s (App.tsx), so leave the page, wait that out, and come
      // back for a fresh one (the mock keeps state across hash routes). Then
      // the line under the models quotes the real server.
      await page.goto(page.url().replace(/#.*$/, "#/dashboard"));
      await page.waitForTimeout(10_500);
      await page.goto(page.url().replace(/#.*$/, "#/settings"));
      await page.getByText("The artwork engine isn't installed yet.").waitFor();
      // The row's own scroll margin leaves room for its heading above it.
      await page.locator("#setting-artwork").evaluate((row) => row.scrollIntoView({ block: "start" }));
      // Keep the "Settings saved" toast out of the frame.
      await page.addStyleTag({ content: "[data-sonner-toaster] { display: none !important; }" });
    },
  },
  {
    name: "docs-making-prompt-styles",
    route: "#/library/music",
    prepare: async (page) => {
      await page.keyboard.press("Control+b");
      await page.locator('aside[aria-label="Create"]').locator("#prompt").fill(
        "lo-fi hip hop, dusty Rhodes chords, upright bass, soft brushed drums, vinyl crackle",
      );
    },
  },
  {
    name: "docs-making-voice-sample",
    route: "#/voice/new/clone?from=snd-demo-read-01",
    prepare: async (page) => {
      await page.keyboard.press("Control+b");
      await page.getByRole("button", { name: "Transcribe clip 1" }).waitFor();
    },
  },
  {
    name: "docs-making-voice-consent",
    route: "#/voice/new/clone",
    prepare: async (page) => {
      await page.keyboard.press("Control+b");
      await page.getByRole("button", { name: "Save voice" }).scrollIntoViewIfNeeded();
    },
  },
  {
    name: "docs-making-delivery",
    route: STUDIO,
    prepare: (page) => page.getByRole("button", { name: "Delivery", exact: true }).click(),
  },
  // docs: studio
  { name: "docs-studio-layout", route: STUDIO, prepare: studioLayout },
  {
    name: "docs-studio-panels-menu",
    route: STUDIO,
    prepare: async (page) => {
      await studioAssistantOn(page);
      await page.getByRole("button", { name: "Panels", exact: true }).click();
      await page.getByRole("menu").waitFor();
    },
    clip: (page) =>
      unionBox(page, [page.getByRole("menu"), page.locator("button", { hasText: "Export" })], 12),
  },
  {
    name: "docs-studio-timeline",
    route: STUDIO,
    prepare: async (page) => {
      await studioWideTimeline(page);
      await studioClip(page, "Mara: Reyes").click();
      await studioClip(page, "Captain Reyes: Then").click({ modifiers: ["Shift"] });
      await page.mouse.move(4, 4);
    },
    clip: (page) => studioLanesBox(page),
  },
  {
    name: "docs-studio-clip-menu",
    route: STUDIO,
    prepare: async (page) => {
      await studioWideTimeline(page);
      await studioClip(page, "Mara: Reyes").click({ button: "right" });
      await page.getByRole("button", { name: "Split at playhead" }).waitFor();
    },
    clip: (page) => studioLanesBox(page, page.locator("button", { hasText: /^Delete$/ })),
  },
  {
    name: "docs-studio-lane-menu",
    route: STUDIO,
    prepare: async (page) => {
      await studioWideTimeline(page);
      // An empty stretch of the Dialogue lane, past its last clip.
      const lane = await studioClip(page, "Captain Reyes: Mara!").boundingBox();
      await page.mouse.click(lane.x + lane.width + 60, lane.y + lane.height / 2, { button: "right" });
      await page.getByRole("button", { name: "Create voice line" }).waitFor();
    },
    clip: (page) => studioLanesBox(page, page.locator("button", { hasText: /^Add track$/ }).last()),
  },
  {
    name: "docs-studio-prompt",
    route: STUDIO,
    prepare: async (page) => {
      await page.keyboard.press("Control+p");
      await page.getByRole("button", { name: /Generate & insert/ }).first().waitFor();
      await studioWidenLeft(page);
    },
    clip: (page) => unionBox(page, [page.locator("[data-left-column]")], 0),
  },
  {
    name: "docs-studio-tracks",
    route: STUDIO,
    prepare: async (page) => {
      await studioWideTimeline(page);
      await page.getByRole("button", { name: "Solo track 1", exact: true }).click();
      await page.mouse.move(4, 4);
    },
    clip: async (page) => {
      const box = await studioLanesBox(page);
      return { ...box, width: Math.min(box.width, 620) };
    },
  },
  {
    name: "docs-studio-devices",
    route: STUDIO,
    prepare: async (page) => {
      await page.keyboard.press("Control+r");
      await page.keyboard.press("Control+f");
      const rack = page.locator('section[aria-label="Devices"]');
      await rack.waitFor();
      await rack.getByRole("button", { name: "Devices on Music bed" }).click();
      for (const device of ["Compressor", "Reverb"]) {
        await rack.getByRole("button", { name: /^Add a device to/ }).click();
        await page.getByRole("button", { name: new RegExp(`^${device}`) }).click();
      }
      await page.mouse.move(4, 4);
    },
    clip: (page) => unionBox(page, [page.locator('section[aria-label="Devices"]')], 0),
  },
  {
    name: "docs-studio-midi",
    route: STUDIO,
    prepare: async (page) => {
      await studioMidiTake(page);
      await page.mouse.move(4, 4);
    },
    clip: (page) => unionBox(page, [page.locator('section[aria-label="MIDI"]')], 0),
  },
  {
    name: "docs-studio-midi-mapping",
    route: STUDIO,
    prepare: async (page) => {
      await studioMidiTake(page);
      await page.locator('section[aria-label="MIDI"]').getByRole("button", { name: "Mapping", exact: true }).click();
      await page.mouse.move(4, 4);
    },
    clip: (page) => unionBox(page, [page.locator('section[aria-label="MIDI"]')], 0),
  },
  {
    name: "docs-studio-piano-roll",
    route: STUDIO,
    prepare: async (page) => {
      await studioMidiTake(page);
      await page.keyboard.press("Control+n");
      await page.keyboard.press("Control+o");
      const roll = page.locator('section[aria-label="Piano roll"]');
      await roll.waitFor();
      await roll.locator('[aria-label^="G4,"]').first().evaluate((n) => n.scrollIntoView({ block: "center" }));
      await page.mouse.move(4, 4);
    },
    clip: (page) => unionBox(page, [page.locator('section[aria-label="Piano roll"]')], 0),
  },
  {
    name: "docs-studio-samples",
    route: STUDIO,
    prepare: async (page) => {
      await studioMidiTake(page);
      await page.locator('section[aria-label="MIDI"]').getByRole("button", { name: "Samples", exact: true }).click();
      await page.getByRole("dialog").waitFor();
    },
    clip: (page) => unionBox(page, [page.getByRole("dialog")], 4),
  },
  {
    name: "docs-studio-chat",
    route: STUDIO,
    prepare: async (page) => {
      await studioAssistantOn(page);
      await studioWidenLeft(page);
      const box = page.getByRole("textbox", { name: "Message the studio assistant" });
      await box.fill("mute 1 and 3");
      await box.press("Enter");
      await page.waitForTimeout(1500);
      await studioClip(page, "Mara: Run.").click();
      await box.fill("delete the selected clip");
      await box.press("Enter");
      await page.getByRole("button", { name: /^Apply \d+ edit/ }).waitFor();
      // The mock's planner labels its own summaries; the real one does not.
      await page.evaluate(() => {
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (n.nodeValue?.startsWith("Mock: ")) n.nodeValue = n.nodeValue.slice(6);
        }
      });
      await page.mouse.move(4, 4);
    },
    clip: (page) => unionBox(page, [page.locator("[data-left-column]")], 0),
  },
  {
    name: "docs-studio-export",
    route: STUDIO,
    // The header only: the mock's export hands back an existing sound, so
    // the result card would carry the wrong name.
    prepare: async (page) => {
      await page.locator("button", { hasText: "Export" }).evaluate((b) => {
        b.style.outline = "3px solid #f5c542";
        b.style.outlineOffset = "3px";
      });
      await page.mouse.move(4, 4);
    },
    clip: async () => ({ x: 600, y: 0, width: 600, height: 130 }),
  },
  {
    name: "docs-studio-shortcuts",
    route: STUDIO,
    prepare: async (page) => {
      await page.mouse.click(600, 20);
      await page.keyboard.press("Shift+Slash");
      await page.getByRole("dialog").waitFor();
      // The sheet is taller than the window: scroll to its Studio group.
      await page.getByRole("dialog").evaluate((d) => (d.scrollTop = d.scrollHeight));
      await page.waitForTimeout(300);
    },
    clip: (page) => unionBox(page, [page.getByRole("dialog")], 12),
  },
  {
    name: "docs-studio-new",
    route: "#/studio",
    prepare: async (page) => {
      await page.getByRole("button", { name: "New", exact: true }).first().click();
      await page.getByRole("dialog").waitFor();
    },
    clip: (page) => unionBox(page, [page.getByRole("dialog")], 4),
  },
  {
    name: "docs-studio-script",
    route: STUDIO,
    // Tall enough for the whole voice menu under the line.
    viewport: { width: 1360, height: 1060 },
    prepare: async (page) => {
      // Type "/" at the end of a line: the voice menu opens under it.
      const line = page.locator('section[aria-label="Script"] textarea').nth(2);
      await line.click();
      await line.press("End");
      await line.type("/");
      await page.waitForTimeout(400);
    },
    clip: (page) => unionBox(page, [page.locator('section[aria-label="Script"]')], 0),
  },
  {
    name: "docs-studio-paste",
    route: STUDIO,
    prepare: async (page) => {
      const script = page.locator('section[aria-label="Script"]');
      await script.getByRole("button", { name: "Paste a script" }).click();
      await page
        .getByRole("textbox", { name: "Script or passage to turn into lines" })
        .fill(
          [
            "MARA: The vault door is open.",
            "REYES: Then someone opened it.",
            "MARA: We should go.",
            "REYES: Not before we see what got out.",
          ].join("\n"),
        );
      await page.waitForTimeout(400);
    },
    clip: (page) => unionBox(page, [page.locator('section[aria-label="Script"]')], 0),
  },
  {
    name: "docs-studio-stems",
    route: "#/library",
    prepare: async (page) => {
      await page.getByRole("button", { name: "More actions for Ember Run (main theme)" }).first().click();
      await page.getByRole("menuitem", { name: "Open in Studio…" }).click();
      await page.getByRole("dialog").getByRole("button", { name: /^Split into stems/ }).click();
      // Keep vocals and drums, so the "what about the rest" choice shows.
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("button", { name: "Bass" }).click();
      await dialog.getByRole("button", { name: "Other" }).click();
      await page.waitForTimeout(300);
    },
    clip: (page) => unionBox(page, [page.getByRole("dialog")], 4),
  },
  {
    name: "docs-studio-stems-menu",
    route: "#/library",
    prepare: async (page) => {
      await page.getByRole("button", { name: "More actions for Ember Run (main theme)" }).first().click();
      await page.getByRole("menuitem", { name: "Open in Studio…" }).waitFor();
      await page.getByRole("menuitem", { name: "Open in Studio…" }).hover();
    },
    clip: (page) =>
      unionBox(page, [page.getByRole("menu"), page.locator("button", { hasText: "Ember Run (main theme)" })], 16),
  },
  {
    name: "docs-studio-repaint",
    route: STUDIO,
    prepare: async (page) => {
      await studioWideTimeline(page);
      await studioClip(page, "Ember Run (main theme)").click({ button: "right" });
      await page.locator("button", { hasText: /^Repaint/ }).first().click();
      await page.getByRole("dialog").waitFor();
      await page.mouse.move(4, 4);
    },
    clip: (page) => unionBox(page, [page.getByRole("dialog")], 4),
  },
  {
    name: "docs-studio-story-menu",
    route: STUDIO,
    prepare: async (page) => {
      await page.getByRole("button", { name: "Story options" }).click();
      await page.getByRole("menu").waitFor();
    },
    clip: (page) =>
      unionBox(page, [page.getByRole("menu"), page.locator("button", { hasText: "Export" })], 16),
  },
  {
    name: "docs-studio-canvas",
    route: STUDIO,
    prepare: async (page) => {
      await page.getByRole("button", { name: "Use the canvas layout" }).click();
      await page.waitForTimeout(500);
      // Move the Library card over the timeline, to show cards sit anywhere.
      const head = await page.locator('section[aria-label="Library"]').boundingBox();
      if (head) {
        await page.mouse.move(head.x + head.width / 2, head.y + 14);
        await page.mouse.down();
        await page.mouse.move(head.x + head.width / 2 - 200, head.y + 160, { steps: 8 });
        await page.mouse.move(head.x + head.width / 2 - 380, head.y + 300, { steps: 8 });
        await page.mouse.up();
      }
      await page.mouse.move(4, 4);
      await page.waitForTimeout(400);
    },
  },
  {
    name: "docs-studio-delivery",
    route: STUDIO,
    prepare: async (page) => {
      const script = page.locator('section[aria-label="Script"]');
      const line = script.locator("textarea").nth(2);
      await line.hover();
      const row = line.locator('xpath=ancestor::div[contains(@class,"group")][1]');
      await row.getByRole("button", { name: /reads this line$/ }).click();
      await page.getByRole("dialog").or(page.locator("[data-radix-popper-content-wrapper]")).first().waitFor();
      await page.waitForTimeout(300);
    },
    clip: (page) =>
      unionBox(page, [page.locator('section[aria-label="Script"]'), page.locator("[data-radix-popper-content-wrapper]")], 0),
  },
  {
    name: "docs-studio-fade-trim",
    route: STUDIO,
    prepare: async (page) => {
      await page.keyboard.press("Control+r");
      const clip = studioClip(page, "Engine room hum");
      const fade = clip.getByRole("slider", { name: "Fade in" });
      const f = await fade.boundingBox();
      await page.mouse.move(f.x + f.width / 2, f.y + f.height / 2);
      await page.mouse.down();
      await page.mouse.move(f.x + 30, f.y + f.height / 2, { steps: 6 });
      await page.mouse.move(f.x + 70, f.y + f.height / 2, { steps: 6 });
      await page.mouse.up();
      // Outline the two handles the page talks about, inside the clip so
      // its own overflow does not cut the outline off.
      await clip.getByRole("separator", { name: "Trim the start" }).evaluate((el) => {
        el.style.outline = "2px solid #f5c542";
        el.style.outlineOffset = "-2px";
      });
      await clip.getByRole("slider", { name: "Fade in" }).evaluate((el) => {
        el.style.outline = "2px solid #f5c542";
        el.style.outlineOffset = "1px";
      });
      await page.mouse.move(4, 4);
    },
    clip: async (page) => {
      const b = await studioClip(page, "Engine room hum").boundingBox();
      return { x: b.x - 40, y: b.y - 14, width: 320, height: b.height + 28 };
    },
  },
  {
    name: "docs-studio-ruler-region",
    route: STUDIO,
    prepare: async (page) => {
      await studioWideTimeline(page);
      const a = await studioClip(page, "Mara: Reyes").boundingBox();
      const b = await studioClip(page, "Captain Reyes: Then").boundingBox();
      const rulerY = (await page.locator('section[aria-label="Timeline"]').boundingBox()).y + 56;
      await page.keyboard.down("Shift");
      await page.mouse.move(a.x + 2, rulerY);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width / 2, rulerY, { steps: 6 });
      await page.mouse.move(b.x + b.width - 2, rulerY, { steps: 6 });
      await page.mouse.up();
      await page.keyboard.up("Shift");
      await page.mouse.move(4, 4);
    },
    clip: async (page) => {
      const t = await page.locator('section[aria-label="Timeline"]').boundingBox();
      const a = await studioClip(page, "Mara: Reyes").boundingBox();
      return { x: t.x, y: t.y, width: Math.min(t.width, a.x - t.x + 420), height: a.y + a.height + 12 - t.y };
    },
  },
  {
    name: "docs-studio-recording",
    route: STUDIO,
    prepare: async (page) => {
      // Headless Chromium has no microphone: hand the app a tone instead, so
      // the timer and the level meter have something to show.
      await page.evaluate(() => {
        navigator.mediaDevices.getUserMedia = async () => {
          const ac = new AudioContext();
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          gain.gain.value = 0.6;
          const dest = ac.createMediaStreamDestination();
          osc.connect(gain).connect(dest);
          osc.start();
          await ac.resume();
          return dest.stream;
        };
      });
      await page.getByRole("button", { name: "Record onto a new track at the playhead" }).click();
      await page.getByRole("button", { name: /^Stop recording/ }).waitFor();
      await page.waitForTimeout(2300);
      await page.mouse.move(4, 4);
    },
    clip: async (page) => {
      const t = await page.locator('section[aria-label="Timeline"]').boundingBox();
      return { x: t.x, y: t.y, width: Math.min(t.width, 760), height: 64 };
    },
  },
  // docs: agents
  { name: "docs-agents-connect", route: "#/agents" },
  {
    name: "docs-agents-skills",
    route: "#/agents",
    prepare: (page) => page.getByRole("tab", { name: /Skills/ }).click(),
  },
];

// docs: start helpers
const DOCS_SFX = "audiocpp-stable-audio-3-sfx";
const DOCS_PROMPT = "rusty metal gate creaking open, wind outside";

/** Put the mock in a fresh install's state. The mock lives in the page, so its
 *  module is imported from the dev server and changed in place; a reload would
 *  bring the demo fixture back. `setup` opens first-run setup, `install`
 *  downloads those models, `emptyLibrary` deletes every sound. */
async function docsStartFresh(page, { setup = false, route = "#/dashboard", install = [], emptyLibrary = false } = {}) {
  await page.evaluate(
    async ({ setup, install, emptyLibrary }) => {
      const { mockApi } = await import("/src/lib/mock.ts");
      for (const m of await mockApi.listModels()) {
        if (m.status === "loaded") await mockApi.unloadModel(m.id);
        if (m.status !== "not_installed") await mockApi.deleteModelWeights(m.id);
      }
      for (const id of install) await mockApi.downloadModel(id);
      for (let i = 0; i < 120; i++) {
        const ready = (await mockApi.listModels()).filter((m) => install.includes(m.id) && m.status === "installed");
        if (ready.length === install.length) break;
        await new Promise((r) => setTimeout(r, 250));
      }
      if (emptyLibrary) {
        for (const s of (await mockApi.listSounds({ limit: 1000 })).items) await mockApi.deleteSound(s.id);
      }
      await mockApi.updateSettings({ onboarded_at: setup ? null : new Date().toISOString() });
    },
    { setup, install, emptyLibrary },
  );
  // The app holds a fetched list for 10 seconds (staleTime in App.tsx). Once
  // that has passed, opening the Models page asks the mock again, and the
  // setup dialog and the dashboard read the same list.
  await page.waitForTimeout(10_500);
  await page.evaluate(() => (location.hash = "#/models"));
  await page.waitForTimeout(1500);
  await page.evaluate((r) => {
    location.hash = r;
    window.dispatchEvent(new Event("focus"));
  }, route);
  if (setup) await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(1500);
  // The app opens with the sidebar folded to unlabelled icons. Open it, so a
  // step that says "in the sidebar, click Models" has a label to match.
  if (!setup && (await page.locator('[data-slot="sidebar"][data-state="collapsed"]').count())) {
    await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
    await page.waitForTimeout(600);
  }
}

async function docsGenerate(page) {
  await page.getByPlaceholder("heavy wooden door slam, dry room, close mic").first().fill(DOCS_PROMPT);
  await page.getByRole("button", { name: "Generate", exact: true }).first().click();
  await page
    .getByRole("button", { name: "Play rusty metal gate creaking open", exact: true })
    .first()
    .waitFor({ timeout: 20_000 });
  await page.waitForTimeout(800);
}

/** The area from the top of `from` to the bottom of `to`, across the settings
 *  column, plus a margin. */
async function docsSpan(from, to, pad = 16) {
  const a = await from.boundingBox();
  const b = await to.boundingBox();
  const x = Math.max(0, a.x - pad);
  const y = Math.max(0, a.y - pad);
  const right = Math.max(x + 840, b.x + b.width + pad);
  return { x, y, width: Math.min(VIEWPORT.width, right) - x, height: b.y + b.height - a.y + 2 * pad };
}

/** The area to crop to: the element, or with `cardOf` the nearest bordered
 *  box around it, or with `rowOf` the list row it sits in; plus a margin. */
async function docsBox(locator, { cardOf = false, rowOf = false, pad = 12 } = {}) {
  const box = await locator.evaluate(
    (el, { cardOf, rowOf }) => {
      let node = el;
      if (cardOf) {
        const boxed = (n) => {
          const c = n.getAttribute("class") ?? "";
          return /(^|\s)rounded/.test(c) && /(^|\s)(border|ring)(-|\s|$)/.test(c);
        };
        node = node.parentElement ?? node;
        while (node.parentElement && !boxed(node)) node = node.parentElement;
      }
      if (rowOf) {
        while (node.parentElement && node.getBoundingClientRect().width < 600) node = node.parentElement;
      }
      const r = node.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    },
    { cardOf, rowOf },
  );
  const x = Math.max(0, box.x - pad);
  const y = Math.max(0, box.y - pad);
  return {
    x,
    y,
    width: Math.min(VIEWPORT.width - x, box.width + 2 * pad),
    height: Math.min(VIEWPORT.height - y, box.height + 2 * pad),
  };
}


/* ------------------------------------------------------- docs: studio */

/** The union of some elements' boxes, padded and kept inside the viewport. */
async function unionBox(page, locators, pad = 8) {
  const boxes = [];
  for (const l of locators) {
    const b = await l.first().boundingBox();
    if (b) boxes.push(b);
  }
  if (!boxes.length) throw new Error("Nothing to clip to");
  const x0 = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad);
  const y0 = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad);
  const view = page.viewportSize();
  const x1 = Math.min(view.width, Math.max(...boxes.map((b) => b.x + b.width)) + pad);
  const y1 = Math.min(view.height, Math.max(...boxes.map((b) => b.y + b.height)) + pad);
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/** A clip on the timeline, by the start of its label ("Speaker: words"). */
function studioClip(page, label) {
  return page.locator(`section[aria-label="Timeline"] [aria-label^="${label}"]`).first();
}

/** The mock starts with the prompt assistant off, so there is no Chat panel.
 *  Turn it on in the mock itself, then leave and come back once the cached
 *  status has gone stale (ten seconds) so the studio asks again. */
async function studioAssistantOn(page) {
  await page.evaluate(async () => {
    const mock = await import("/src/lib/mock.ts");
    await mock.mockApi.updateSettings({ llm_mode: "managed" });
  });
  const route = await page.evaluate(() => location.hash);
  await page.evaluate(() => (location.hash = "#/dashboard"));
  await page.waitForTimeout(10_500);
  await page.evaluate((r) => (location.hash = r), route);
  await page.getByRole("textbox", { name: "Message the studio assistant" }).waitFor();
  await settle(page, 600);
}

/** Script closed and two zoom steps out: the whole trailer across the lanes. */
async function studioWideTimeline(page) {
  await page.keyboard.press("Control+r");
  const zoomOut = page.getByRole("button", { name: "Zoom out", exact: true }).first();
  await zoomOut.click();
  await zoomOut.click();
  await page.waitForTimeout(300);
}

/** The whole studio, with numbered badges for the overview's legend. */
async function studioLayout(page) {
  await studioAssistantOn(page);
  await frameStudio(page);
  await page.evaluate(() => {
    const marks = [
      ["[data-left-column]", 1, "Chat"],
      ['section[aria-label="Script"]', 2, "Script"],
      ['section[aria-label="Timeline"]', 3, "Timeline"],
      ['section[aria-label="Library"]', 4, "Library"],
    ];
    const buttons = [
      ["Export", 5, "left"],
      ["Panels", 6, "right"],
    ];
    const badge = (x, y, n) => {
      const el = document.createElement("div");
      el.textContent = String(n);
      Object.assign(el.style, {
        position: "fixed",
        left: `${x}px`,
        top: `${y}px`,
        width: "24px",
        height: "24px",
        borderRadius: "999px",
        background: "#f5c542",
        color: "#111",
        font: "700 14px/24px system-ui, sans-serif",
        textAlign: "center",
        zIndex: "9999",
        boxShadow: "0 0 0 2px #111",
      });
      document.body.appendChild(el);
    };
    // Each panel's badge sits just after its title ("Script 14 lines").
    for (const [sel, n, label] of marks) {
      const root = document.querySelector(sel);
      const title = root
        ? [...root.querySelectorAll("*")].find((e) =>
            [...e.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim() === label),
          )
        : null;
      if (!title) continue;
      let r = title.getBoundingClientRect();
      const count = title.nextElementSibling;
      if (count && /lines?$/.test(count.textContent.trim())) r = count.getBoundingClientRect();
      badge(r.right + 8, r.y + r.height / 2 - 12, n);
    }
    for (const [name, n, side] of buttons) {
      const b = [...document.querySelectorAll("button")].find((e) => e.textContent?.trim() === name);
      const r = b?.getBoundingClientRect();
      if (r) badge(side === "left" ? r.x - 14 : r.right - 10, r.y - 8, n);
    }
  });
}

/** A short phrase as a Standard MIDI File: format 0, one track, 120 BPM. */
function studioPhraseMid() {
  const tpq = 480;
  // [note, start in eighths, length in eighths]
  const phrase = [
    [64, 0, 1], [67, 1, 1], [71, 2, 2], [69, 4, 1], [67, 5, 1], [64, 6, 2],
    [62, 8, 1], [64, 9, 1], [67, 10, 2], [66, 12, 1], [62, 13, 1], [64, 14, 4],
    [52, 0, 8], [55, 0, 8], [50, 8, 8], [54, 8, 8],
  ];
  const events = [];
  for (const [note, at, len] of phrase) {
    events.push([at * (tpq / 2), 0x90, note, 90]);
    events.push([(at + len) * (tpq / 2) - 10, 0x80, note, 0]);
  }
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const vlq = (n) => {
    const out = [n & 0x7f];
    while ((n >>= 7)) out.unshift((n & 0x7f) | 0x80);
    return out;
  };
  const body = [];
  let last = 0;
  for (const [t, status, note, vel] of events) {
    body.push(...vlq(t - last), status, note, vel);
    last = t;
  }
  body.push(0, 0xff, 0x2f, 0);
  const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  return Buffer.from([
    ...Buffer.from("MThd"), ...u32(6), 0, 0, 0, 1, (tpq >> 8) & 255, tpq & 255,
    ...Buffer.from("MTrk"), ...u32(body.length), ...body,
  ]);
}

/** Script and Library closed, the MIDI panel open with a phrase imported. */
async function studioMidiTake(page) {
  await page.keyboard.press("Control+r");
  await page.keyboard.press("Control+b");
  await page.keyboard.press("Control+n");
  const midi = page.locator('section[aria-label="MIDI"]');
  await midi.waitFor();
  await midi.locator('input[type="file"]').setInputFiles({
    name: "phrase.mid",
    mimeType: "audio/midi",
    buffer: studioPhraseMid(),
  });
  // Give the panels below the timeline the height, and let the import toast go.
  await page.getByRole("button", { name: "Collapse Timeline", exact: true }).click();
  await page.locator("[data-sonner-toast]").first().waitFor({ state: "detached", timeout: 15_000 });
  await page.waitForTimeout(400);
}

/** The timeline from its header down to the Add track row, plus anything
 *  open over it (a menu). */
async function studioLanesBox(page, extra) {
  const section = page.locator('section[aria-label="Timeline"]');
  const add = section.locator("button", { hasText: /^Add track$/ }).first();
  const top = await section.boundingBox();
  const row = await add.boundingBox();
  let box = { x: top.x, y: top.y, width: top.width, height: row.y + row.height + 16 - top.y };
  if (extra) {
    const e = await extra.first().boundingBox();
    if (e) box = { ...box, height: Math.max(box.height, e.y + e.height + 12 - top.y) };
  }
  return box;
}

/** Drag the left column wider, so a form or a thread has room to read. */
async function studioWidenLeft(page) {
  const handle = await page.getByRole("separator", { name: "Resize the left panels" }).boundingBox();
  const x = handle.x + handle.width / 2;
  const y = handle.y + handle.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 120, y, { steps: 4 });
  await page.mouse.move(x + 220, y, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(300);
}

/* ------------------------------------------------------------------ GIFs */

/**
 * Short animated captures of a feature in use, for the README, the docs and
 * release notes: `node scripts/capture-media.mjs --gifs [name...]`, written to
 * `site/public/docs/gifs/`, where both GitHub and the site's docs pages find
 * them (site/plugins/markdown.ts only resolves `../site/public/` images).
 * Each is a Playwright video of the mock app, cut to the part after `setup`
 * and turned into a GIF by ffmpeg (on PATH, or set FFMPEG).
 *
 * A video has no mouse pointer, so the page gets a drawn one, and clicks go
 * through `tap`, which glides the pointer to the target first: a GIF where
 * things change with no visible cause is hard to follow.
 */
const GIF_FPS = 10;
/** Under ~3 MB each keeps the README quick to load. */
const GIF_BUDGET = 3 * 1024 * 1024;

/** A drawn pointer that follows the real one, with a ring on each click. */
function installPointer() {
  const add = () => {
    if (document.getElementById("__capture_pointer")) return;
    const p = document.createElement("div");
    p.id = "__capture_pointer";
    p.style.cssText =
      "position:fixed;left:0;top:0;width:22px;height:22px;pointer-events:none;z-index:2147483647;transform:translate(-40px,-40px)";
    p.innerHTML =
      '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l14 9-6.2 1.2L14 19l-2.6 1.2-3.2-6.8L3 17z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    const ring = document.createElement("div");
    ring.style.cssText =
      "position:fixed;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;border:2px solid #f5a524;opacity:0;pointer-events:none;z-index:2147483646;transition:opacity .35s,transform .35s";
    document.body.append(ring, p);
    let x = -40;
    let y = -40;
    document.addEventListener(
      "mousemove",
      (e) => {
        x = e.clientX;
        y = e.clientY;
        p.style.transform = `translate(${x}px,${y}px)`;
      },
      true,
    );
    document.addEventListener(
      "mousedown",
      () => {
        ring.style.transition = "none";
        ring.style.opacity = "1";
        ring.style.transform = `translate(${x}px,${y}px) scale(.5)`;
        requestAnimationFrame(() => {
          ring.style.transition = "opacity .45s, transform .45s";
          ring.style.opacity = "0";
          ring.style.transform = `translate(${x}px,${y}px) scale(1.4)`;
        });
      },
      true,
    );
  };
  if (document.body) add();
  else document.addEventListener("DOMContentLoaded", add);
}

/** Move the pointer to the middle of `locator` the way a hand would. */
async function glide(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  if (!b) throw new Error("Nothing to point at");
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 20 });
  await page.waitForTimeout(180);
}

async function tap(page, locator) {
  await glide(page, locator);
  await locator.click();
  await page.waitForTimeout(300);
}

/** Click into a box and type at a readable pace. */
async function typeInto(page, locator, text) {
  await tap(page, locator);
  await page.keyboard.type(text, { delay: 28 });
  await page.waitForTimeout(300);
}

/**
 * `setup` gets the page to the starting point and is cut from the GIF;
 * `record` is the part that is kept, followed by `hold` ms of the result.
 *
 * `crop` (CSS pixels) keeps one part of the window at full size, which reads
 * better than the whole window scaled down; `width` scales what is left.
 *
 * @type {{ name: string, route: string, viewport?: { width: number, height: number }, crop?: { x: number, y: number, width: number, height: number }, width?: number, hold?: number, setup?: (page: import("playwright").Page) => Promise<void>, record: (page: import("playwright").Page) => Promise<void> }[]}
 */
const GIFS = [
  {
    // Describe a sound, generate, and play the take that lands in the list.
    name: "sfx-generate",
    width: 800,
    route: "#/library/sfx",
    setup: async (page) => {
      await page.mouse.move(700, 420);
    },
    record: async (page) => {
      const prompt = page.locator('aside[aria-label="Create"]').locator("#prompt");
      await typeInto(page, prompt, "heavy wooden door creaking open in an empty stone church");
      await tap(page, page.getByRole("button", { name: "Generate", exact: true }).first());
      const play = page.getByRole("button", { name: /^Play heavy wooden door creaking/ }).first();
      await play.waitFor({ timeout: 30_000 });
      await page.waitForTimeout(600);
      await tap(page, play);
    },
    hold: 2500,
  },
  {
    // Delete without a question, then take it back from the toast.
    name: "undo-delete",
    route: "#/library/sfx",
    // The list and the toast; the Create panel plays no part.
    crop: { x: 410, y: 140, width: 790, height: 610 },
    setup: async (page) => {
      await page.mouse.move(700, 300);
    },
    record: async (page) => {
      await tap(page, page.getByRole("button", { name: "More actions for Glass shatter", exact: true }).first());
      await tap(page, page.getByRole("menuitem", { name: /^Delete/ }).first());
      await page.waitForTimeout(1200);
      await tap(page, page.locator("[data-sonner-toast]").getByRole("button", { name: "Undo" }).first());
      await page.getByText("Glass shatter", { exact: true }).first().waitFor();
    },
    hold: 1800,
  },
  {
    // Ask the editor's assistant for two changes and accept its plan.
    name: "audiobook-assistant",
    route: "#/audiobooks",
    viewport: BOOK_VIEWPORT,
    width: 1080,
    setup: async (page) => {
      await assistantOn(page);
      await openBook(page);
      await castBook(page);
      await hideTimeline(page);
      await page.getByRole("tab", { name: "assistant" }).click();
      await page.mouse.move(900, 400);
    },
    record: async (page) => {
      await typeInto(page, page.locator("textarea").last(), "Make Juno the narrator and pronounce Marlow as MAR-low");
      await tap(page, page.getByRole("button", { name: "Send", exact: true }));
      const accept = page.getByRole("button", { name: /^Accept all/ });
      await accept.waitFor({ timeout: 20_000 });
      await page.waitForTimeout(1200);
      await tap(page, accept);
    },
    hold: 2500,
  },
  {
    // Play the demo trailer: the playhead runs over five lanes.
    name: "studio-play",
    route: STUDIO,
    setup: async (page) => {
      await frameStudio(page);
      await page.mouse.move(600, 380);
    },
    record: async (page) => {
      await tap(page, page.getByRole("button", { name: "Play", exact: true }).first());
      await page.waitForTimeout(6000);
    },
    hold: 0,
  },
];

function ffmpegBin() {
  return process.env.FFMPEG || "ffmpeg";
}

/** WebM in, GIF out: one palette for the clip, frames diffed, so a mostly
 *  still UI stays small. */
function webmToGif(webm, gif, { start, width, crop }) {
  const cut = crop ? `crop=${crop.width}:${crop.height}:${crop.x}:${crop.y},` : "";
  const filters =
    `fps=${GIF_FPS},${cut}scale=${width}:-1:flags=lanczos,split[a][b];` +
    `[a]palettegen=max_colors=96:stats_mode=diff[p];` +
    `[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`;
  execFileSync(
    ffmpegBin(),
    ["-y", "-loglevel", "error", "-ss", start.toFixed(2), "-i", webm, "-vf", filters, "-loop", "0", gif],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
}

/* ------------------------------------------------------------------ args */

const args = process.argv.slice(2);
const gifMode = args.includes("--gifs");
const PUBLIC = path.join(ROOT, "site", "public");
const MANIFEST = path.join(PUBLIC, "product", "manifest.json");
let outDir = null;
const only = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--out") outDir = path.resolve(args[++i]);
  else if (args[i] !== "--gifs") only.push(args[i].replace(/^app-/, ""));
}
/** Where a shot lives under `site/public/`: `app-*` are the product shots, and
 *  `docs-<section>-*` belong to that section's guides. The making guides'
 *  files keep their full name. */
function fileFor(name, ext) {
  if (gifMode) return `docs/gifs/${name}.${ext}`;
  const docs = /^docs-([a-z]+)-(.+)$/.exec(name);
  if (!docs) return `product/${name}.${ext}`;
  const [, section, rest] = docs;
  return `docs/${section}/${section === "making" ? name : rest}.${ext}`;
}

/** The path to write, with its folder made. `--out` puts every file in one folder. */
function target(name, ext) {
  const file = outDir ? path.join(outDir, `${name}.${ext}`) : path.join(PUBLIC, fileFor(name, ext));
  mkdirSync(path.dirname(file), { recursive: true });
  return file;
}

const table = gifMode ? GIFS : SHOTS;
const shots = only.length
  ? table.filter((s) => only.includes(s.name.replace(/^app-/, "")))
  : table;
if (shots.length === 0) {
  console.error(`No ${gifMode ? "GIF" : "shot"} named ${only.join(", ")}. Known: ${table.map((s) => s.name).join(", ")}`);
  process.exit(1);
}

/* ------------------------------------------------------------ dev server */

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitFor(url, ms = 60_000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Vite did not answer at ${url} within ${ms / 1000}s`);
}

function startVite(port) {
  // Vite's own entry point, run by this Node: no shell, so there is exactly
  // one process to stop afterwards on every platform.
  const vite = path.join(ROOT, "node_modules", "vite", "bin", "vite.js");
  return spawn(
    process.execPath,
    [vite, "--port", String(port), "--strictPort", "--host", "127.0.0.1"],
    {
      cwd: path.join(ROOT, "app"),
      env: { ...process.env, VITE_MOCK: "1", VITE_MOCK_FIXTURE: "demo" },
      stdio: ["ignore", "ignore", "inherit"],
    },
  );
}

/* --------------------------------------------------------------- capture */

/** Let the page finish: queries answered, lazy route loaded, fonts in,
 *  waveforms drawn. The mock answers in tens of milliseconds, so a short
 *  quiet period is enough and a fixed sleep is the honest way to say it. */
async function settle(page, ms = 1200) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  // The mock renders every seed sound's audio before it answers the first
  // list, which on a cold start outlasts any sleep worth having. A loading
  // placeholder still on the page means the shot is not ready.
  await page.waitForFunction(() => !document.querySelector('[data-slot="skeleton"]'), null, {
    timeout: 60_000,
  });
  // Pictures that are on screen, such as book covers, have to have arrived.
  await page.waitForFunction(
    () =>
      [...document.images].every((img) => {
        const box = img.getBoundingClientRect();
        return img.complete || box.bottom < 0 || box.top > innerHeight;
      }),
    null,
    { timeout: 30_000 },
  );
  await page.waitForTimeout(ms);
}

/** Every capture is a first visit, when the app opens What's new and offers
 *  its walkthroughs in toasts. Mark them all taken, with the app's own list. */
async function tourState(page) {
  await page.goto(base);
  const ids = await page.evaluate(async () => (await import("/src/tours/index.ts")).TOURS.map((t) => t.id));
  return JSON.stringify({ seen: ids, offered: ids, lastVersion: null });
}

/** What the browser remembers before the first paint. */
async function seedStorage(context, theme, tours) {
  await context.addInitScript(
    ([t, tours]) => {
      try {
        localStorage.setItem("theme", t);
        localStorage.setItem("mirli.tours", tours);
      } catch {
        /* about:blank has no storage */
      }
    },
    [theme, tours],
  );
}

/** PNG in, WebP out, encoded by the browser so the script needs no image
 *  library of its own. */
async function toWebp(encoder, png) {
  const dataUrl = await encoder.evaluate(
    async ({ b64, quality }) => {
      const blob = await (await fetch(`data:image/png;base64,${b64}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext("2d").drawImage(bitmap, 0, 0);
      return canvas.toDataURL("image/webp", quality);
    },
    { b64: png.toString("base64"), quality: WEBP_QUALITY },
  );
  return Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
}

function git(...a) {
  try {
    return execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim();
  } catch {
    return null;
  }
}

const port = await freePort();
const base = `http://127.0.0.1:${port}/`;
const vite = startVite(port);
let browser;
try {
  await waitFor(base);
  // The full Chromium, not the cut-down headless shell Playwright picks by
  // default: that one draws the blurred player bar as black blocks.
  browser = await chromium.launch({ channel: "chromium" });
  const encoder = await (await browser.newContext()).newPage();
  await encoder.goto("about:blank");
  const first = await (await browser.newContext()).newPage();
  const tours = await tourState(first);
  await first.context().close();

  // The commit the app was at, and whether the working tree had changes it
  // does not record: normal for the run committed with its own fixture. Pull
  // requests are squash-merged, so on main this names the pull request's
  // commit, not one in history.
  const taken = {
    captured_on: new Date().toISOString().slice(0, 10),
    commit: git("rev-parse", "HEAD"),
    uncommitted_changes: Boolean(git("status", "--porcelain", "--", "app", "scripts")),
  };
  const written = [];
  if (gifMode) {
    const videoDir = path.join(os.tmpdir(), `mirli-capture-${process.pid}`);
    for (const gif of shots) {
      const viewport = gif.viewport ?? GIF_VIEWPORT;
      const context = await browser.newContext({
        viewport,
        deviceScaleFactor: 1,
        colorScheme: "dark",
        recordVideo: { dir: videoDir, size: viewport },
      });
      await seedStorage(context, "dark", tours);
      await context.addInitScript(installPointer);
      const page = await context.newPage();
      // The video starts with the page; everything before `record` is cut.
      const born = Date.now();
      page.on("pageerror", (err) => console.warn(`  [${gif.name}] page error: ${err.message}`));
      await page.goto(base + gif.route);
      await settle(page);
      if (gif.setup) {
        await gif.setup(page);
        await settle(page, 600);
      }
      const start = (Date.now() - born) / 1000;
      await gif.record(page);
      await page.waitForTimeout(gif.hold ?? 1500);
      const video = page.video();
      await context.close();
      const file = `${gif.name}.gif`;
      const out = target(gif.name, "gif");
      webmToGif(await video.path(), out, {
        start,
        crop: gif.crop,
        width: gif.width ?? gif.crop?.width ?? 880,
      });
      const size = statSync(out).size;
      const over = size > GIF_BUDGET ? "  (over the 3 MB budget: shorten it or narrow it)" : "";
      written.push({ file: fileFor(gif.name, "gif"), route: gif.route, theme: "dark", ...taken });
      console.log(`  ${file}  ${(size / 1024 / 1024).toFixed(2)} MB${over}`);
    }
    rmSync(videoDir, { recursive: true, force: true });
  }
  const takeShot = async (shot) => {
    // A context per shot: the mock keeps its state in the page, so every shot
    // starts from the same fixture whatever the one before it clicked.
    const context = await browser.newContext({
      viewport: shot.viewport ?? VIEWPORT,
      deviceScaleFactor: SCALE,
      colorScheme: shot.theme ?? "dark",
      reducedMotion: "reduce",
    });
    await seedStorage(context, shot.theme ?? "dark", tours);
    const page = await context.newPage();
    page.on("pageerror", (err) => console.warn(`  [${shot.name}] page error: ${err.message}`));
    await page.goto(base + shot.route);
    await settle(page);
    if (shot.prepare) {
      await shot.prepare(page);
      await settle(page, 600);
    }
    const file = `${shot.name}.webp`;
    // `clip`, when a shot has one, crops to the part of the window that matters.
    const clip = shot.clip ? await shot.clip(page) : undefined;
    writeFileSync(target(shot.name, "webp"), await toWebp(encoder, await page.screenshot({ type: "png", clip })));
    const entry = { route: shot.route, theme: shot.theme ?? "dark", ...(shot.viewport ? { viewport: shot.viewport } : {}), ...taken };
    written.push({ file: fileFor(shot.name, "webp"), ...entry });
    console.log(`  ${file}`);
    if (shot.jpeg) {
      // At CSS size (1360x850): a preview card never shows more than that.
      const jpeg = `${shot.name}.jpg`;
      writeFileSync(
        target(shot.name, "jpg"),
        await page.screenshot({ type: "jpeg", quality: 88, scale: "css" }),
      );
      written.push({ file: fileFor(shot.name, "jpg"), ...entry });
      console.log(`  ${jpeg}`);
    }
    await context.close();
  };
  const queue = gifMode ? [] : [...shots];
  const failed = [];
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let shot = queue.shift(); shot; shot = queue.shift()) {
        // One shot whose page has moved on should not cost the others.
        await takeShot(shot).catch((err) => failed.push(`${shot.name}: ${err.message.split("\n")[0]}`));
      }
    }),
  );

  if (!outDir) {
    const before = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")).shots : [];
    const shotsByFile = new Map(before.map((s) => [s.file, s]));
    for (const s of written) shotsByFile.set(s.file, s);
    const manifest = {
      generated_by: "scripts/capture-media.mjs",
      backend: "in-browser mock (VITE_MOCK=1) with the demo fixture, app/src/lib/mock-demo.ts",
      viewport: { ...VIEWPORT, device_scale_factor: SCALE },
      browser: `chromium ${browser.version()}`,
      shots: [...shotsByFile.values()].sort((a, b) => a.file.localeCompare(b.file)),
    };
    writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
    console.log("  manifest.json");
  }
  if (failed.length) {
    console.error(`\n${failed.length} not taken:\n  ${failed.join("\n  ")}`);
    process.exitCode = 1;
  }
} finally {
  await browser?.close();
  vite.kill();
}
