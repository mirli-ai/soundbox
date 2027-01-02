/**
 * MCP surface, mounted at /mcp on the same port as the HTTP API.
 *
 * Tools return structured JSON, and every path that returns a sound includes its
 * absolute filesystem path — an agent asked to make a sound needs a path it can
 * hand to ffmpeg, not a URL relative to a server it isn't speaking to.
 *
 * Transport notes that carried over from the Python:
 *  - the endpoint must answer on exactly "/mcp" (no 307 to "/mcp/"), because
 *    clients that don't follow redirects on POST would break;
 *  - DNS-rebinding protection is armed with a localhost allowlist, which
 *    silently breaks `--host 0.0.0.0`, so the allowlist follows how the server
 *    is actually bound via MIRLI_ALLOWED_HOSTS (comma-separated).
 */

import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { join } from "node:path";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { RequestHandlerExtra } from "@modelcontextprotocol/sdk/shared/protocol.js";
import type {
  CallToolResult,
  ServerNotification,
  ServerRequest,
  ToolAnnotations,
} from "@modelcontextprotocol/sdk/types.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

import { CAPTION_FORMATS } from "../captions.js";
import { DEFAULT_HOST, DEFAULT_PORT, VERSION } from "../config.js";
import { allowedHostEntries, isListedHost, isTrustedOrigin } from "../origins.js";
import type {
  Job,
  LoopPoints,
  VoiceDesignTake,
  ModelInfo,
  ModelSupports,
  McpToolInfo,
  Origin,
  Sound,
  SoundMastering,
  StorySegment,
} from "../schemas.js";
import { cleanSettingsSchema, FIT_KINDS, masterSettingsSchema, trackDuckSchema } from "../schemas.js";
import type { MirliService } from "../service.js";
import { leftOut, planSpeech } from "../speech/tags.js";
import { storyCaptions } from "../story-captions.js";
import { findSections } from "../llm/docs.js";
import { markerAtSchema, markerNameSchema } from "../routes/story-video.js";
import { MAX_FRAMES, storyVideos } from "../story-video/service.js";
import type { StoryMarker } from "../story-video/store.js";
import { STUDIO_ACTIONS_HELP, applyToStudio, liveContext, resolveStudio } from "../studio-link.js";
import type { CallRecord, TrackOptions } from "../telemetry.js";
import {
  DEVICE_KINDS,
  DEVICE_TABLE,
  clampParams,
  defaultParams,
  describeDevices,
  newDeviceId,
  type DeviceSpec,
} from "../devices.js";
import { ProgressReporter } from "./progress.js";
import * as audiobook from "./audiobook.js"; // [audiobooks:soundscape]
import { MAX_SIMILAR } from "../routes/similar.js";
import { listTrash, restoreItem, TRASH_DAYS, trashItem } from "../trash.js";
import { CHAPTER_KINDS } from "../audiobook/store.js";
import type { ChapterKind } from "../audiobook/types.js";
import { type BatchResult, batchSchema, batchShape, submitBatch } from "../batch/index.js";
import { MAX_EXPORT_SOUNDS, exportSounds, listPresets, presetStore } from "../soundExport/index.js";
import { ENGINES, engineOfPreset } from "../soundExport/engines.js";
import { MAX_SET_SOUNDS, variationPlaybackSchema } from "../variations/store.js";
import { makeVariants, variantRequestSchema, variantShape } from "../variations/variants.js";
import { aliasLegacyToolNames } from "./names.js";
import { matchesVoiceFilter, voiceFilterShape } from "../voices/attributes.js";

export const MCP_INSTRUCTIONS = `Mirli makes audio locally from open-weight models: sound effects, music, and speech.

Call mirli.generate with a descriptive prompt — the models respond to
material, action and space ("heavy wooden door slamming in a stone corridor"),
not to abstract labels ("scary sound"). Generation takes seconds to a minute
depending on the model and blocks until the audio is written to disk. If your
prompt is abstract and you'd rather not write the descriptive version
yourself, call mirli.enhance_prompt first and pass its result to generate —
pass the \`model\` id you intend to generate with so the rewrite follows that
model's own prompting conventions (Stable Audio's tempo/instrumentation
emphasis, ACE-Step's comma-tag style, etc.) rather than generic advice. It
only works when the user has enabled the local prompt assistant, and says so
if not.

Each result carries an absolute \`path\` to a WAV file. Check mirli.list_models
first if you care about licensing: models differ, and some are non-commercial.

For lyrics-conditioned vocal music (ACE-Step), pass \`lyrics\` — a block like
"[verse]\\nGame over\\nYou have fallen" — and \`prompt\` switches roles to set
genre/instrumentation instead of a sound description. Omit \`lyrics\` for an
instrumental render on the same model. Check \`supports.lyrics\` in
mirli.list_models before relying on it; other models ignore the field.

To build on a sound that already exists, pass \`source_sound_id\` with
\`edit\`: "extend" makes it longer (set \`duration_s\` to the new total; the
original stays intact at the start), "cover" re-renders it in the style of
\`prompt\` at the same length. Only models with \`supports.extend\` /
\`supports.cover\` can — ACE-Step yes, MiniMax Music 3 no.

Spoken words are a different path: mirli.generate will not say them. For one
read, call mirli.speak. For anything you want to keep, arrange or hand back
in pieces, build a story — mirli.create_story, mirli.add_lines,
mirli.speak_story, mirli.export_story — because a story persists, each
line can be re-read on its own, and the lines carry a place in time. Cast lines
to real voices with mirli.list_voices first; a line with no voice_id falls
back to the model's default, and some families have none. When no saved voice
fits, mirli.design_voice makes one from a description: call it with
\`description\` for a few takes, then with the \`take_id\` of the chosen one and
a \`name\` to save it.

Leave \`model\` off mirli.speak and mirli.speak_story unless you mean to
override the cast: each line is then read on its own voice's \`model_id\` (a
voice is made on a model, and a clone read on another family does not sound
like it), lines with voices on different models are each read on their own, and
a line with no voice, or a voice with no model, gets a ready one. The result
reports the models used, and \`notes\` says when a voice's model was not
installed and the line was read on something else; pass that on to the user.

A moment inside a line is a tag in square brackets: "[pause 1s]", "[laugh]",
"[sigh]". A pause works on every model. The others work only where
mirli.list_models has them in the model's \`performance_tags\`; elsewhere they
are taken out before the read and named in \`notes\`. Use only the listed tags:
any other direction, "[angry]" or "(whispering)", is read aloud.

How a whole line is *performed* is a separate lever, in flags rather than in
the text. Pass \`delivery\` — on
mirli.create_story for the whole script, on a line in mirli.add_lines, or
on mirli.update_line for one exception. The names are per model family and
mirli.list_models returns them as \`delivery\`; an unknown name is ignored
silently rather than rejected, so take them from there. A model with no
\`delivery\` list has none: its words and its voice are the only controls.

Each lane of a story has an insert chain, the studio's device rack:
mirli.add_device puts a compressor, eq, reverb, delay, distortion, gate,
limiter or autotune on a track, mirli.set_device turns its knobs or
bypasses it, and mirli.remove_device takes it off. The studio shows each
change as it lands. mirli.export_story renders each track through its
devices, bypassed ones excepted, so the exported file has the effects on it.

Speaking is slow: one subprocess per line. mirli.speak_story blocks until
every silent line has been read, so expect minutes on a long script.

A mixed track can be pulled apart: mirli.separate splits a library sound
into vocals, drums, bass and other, each saved as its own sound with its own
path. Pass \`stems\` to keep only some — \`rest: "merge"\` sums the ones you
did not name back into a single "rest" sound, so "take the vocal off this" is
one call and both halves still play as the take you started from. It needs a
model with \`task: "sep"\` installed. mirli.open_in_studio does the same
split but lays the result out on a timeline instead of handing back files, and
reuses stems the sound already has rather than making more.

When the user has a studio open in Mirli and talks about "this", "the vocal",
"here" or "what I've selected", they mean that studio as it is on screen.
mirli.studio_context reads it — lanes, clips with ids, playhead, selection,
voices, each lane's effects — and mirli.studio_apply edits it through the
studio's own controls, so every change is on the user's undo stack. One
studio_apply action can cover many clips with \`select\` (all, selected, a lane,
or a label match) and can generate a take straight onto a lane. Read the
context first: only its ids apply. Deletes need \`allow_delete\` and the user's
say-so.

To score a video, attach it with mirli.attach_video, look at it with
mirli.get_video_frames, and mark the moments that need a sound with
mirli.add_markers. Story time is video time: generate each sound, then place it
with mirli.add_lines (\`sound_id\`, \`start_s\`, \`track_index\`). Finish with
mirli.export_video, which returns the path of the video with its new sound.

For questions about Mirli itself — which model, what a licence allows, how a
feature works — call mirli.search_docs and answer from what it returns.

The story tools answer with a short summary and an \`open_in_studio\` link, not
with every line. Give the user that link — a timeline is a thing to look at,
and reciting its clips back at them is not the same as showing it. Call
mirli.get_story when you need the lines themselves.

A book is a different scale: mirli.create_audiobook or
mirli.import_manuscript (a file path, pasted text or a URL) makes a book of
chapters, each chapter its own story. Cast it with mirli.set_character_voice
("narrator" sets the default voice), fix names with mirli.add_pronunciation,
voice it with mirli.render_audiobook, put music or ambience under a chapter
with mirli.add_bed, and finish with mirli.master_and_export_audiobook,
which reports the ACX checks. mirli.get_audiobook shows where it stands.
`;

/** A generated sound, with an absolute path the caller can actually open. */
export interface SoundResult {
  id: string;
  name: string;
  /** Absolute path to the WAV file on this machine. */
  path: string;
  /** HTTP URL, relative to the Mirli server. */
  url: string;
  model: string;
  prompt: string;
  duration_s: number;
  sample_rate: number;
  channels: number;
  seed: number | null;
  tags: string[];
  /** The sound this one was made from — a stem's mix, an edit's original —
   *  or null for a sound generated from a prompt. */
  parent_id: string | null;
  /** Where the sound repeats, for one that loops. */
  loop_points?: LoopPoints;
  /** Which stem this is ("vocals", "drums", "rest"), when it came out of a
   *  separation. Absent for everything else, including edits, whose names
   *  carry a parenthesised suffix too. */
  stem_name?: string;
  /** The automatic quality check, or null for a sound it never ran on
   *  (made before the check existed, or an import, stem, split or mix). */
  quality: SoundQuality | null;
  /** A master's presets and levels. Absent for everything else. */
  mastering?: SoundMastering;
}

/** What the automatic check found, cut down to what an agent acts on. */
export interface SoundQuality {
  /** "fail": broken for a listener (silent, clipped, blown out). Regenerate it.
   *  "warn": off but maybe intended (hot, quiet, clicks). Listen before using it.
   *  "pass": no mechanical fault found. */
  verdict: "pass" | "warn" | "fail";
  reasons: string[];
  lufs: number | null;
  true_peak_db: number | null;
  /** True when Mirli already threw away one failed take and made this one. */
  retried: boolean;
  /** For speech, when a transcription model is installed: how far what it
   *  heard was from the script (word error rate, 0 is word for word). */
  speech_wer?: number;
}

export interface GenerateResult {
  sounds: SoundResult[];
  model: string;
  elapsed_s: number;
}

/**
 * The slice of `ModelInfo.supports` an agent can act on: one flag per optional
 * mirli.generate argument. The rest of that table (`steps`, `cfg`,
 * `streaming`, …) drives the app's own controls and has no MCP argument, so it
 * is left out rather than listed for every model on every call.
 */
export const MCP_SUPPORTS = [
  "negative_prompt",
  "seed",
  "lyrics",
  "extend",
  "cover",
  "repaint",
] as const satisfies readonly (keyof ModelSupports)[];

export type SupportsSummary = Record<(typeof MCP_SUPPORTS)[number], boolean>;

/** Shared with the stdio bridge, which builds its list from `GET /api/models`
 *  and so may be handed a server's JSON rather than a typed `ModelInfo`. */
export function summariseSupports(supports: Partial<ModelSupports> | null | undefined): SupportsSummary {
  const out = {} as SupportsSummary;
  for (const key of MCP_SUPPORTS) out[key] = supports?.[key] === true;
  return out;
}

export interface ModelSummary {
  id: string;
  name: string;
  /**
   * Which surface the model belongs to: "gen" for mirli.generate, "tts"
   * for the speech tools, "sep" for mirli.separate.
   *
   * Carried because it is one list: a separator sitting next to a music model
   * with nothing to tell them apart reads as something mirli.generate
   * could be called with, and it isn't.
   */
  task: string;
  vendor: string;
  description: string;
  status: string;
  license: string;
  /** 'yes', 'no' or 'conditional' */
  commercial_use: string;
  max_duration_s: number;
  sample_rate: number;
  gated: boolean;
  /**
   * What mirli.generate can ask of this model beyond a prompt. `lyrics` on
   * a model without `supports.lyrics` is dropped without a word and an `edit`
   * the model does not declare is refused, so this is what to read first.
   */
  supports: SupportsSummary;
  /** Present on a model mirli.design_voice can use. */
  voice_design?: true;
  /**
   * For a text-to-speech model, the knobs it will actually listen to — pass
   * them as `delivery` to mirli.speak, add_lines or update_line.
   *
   * Only for `tts` models, and only where the family lists any, because those
   * are the only ones Mirli forwards. An absent list is a real answer: the
   * words and the voice are that model's only controls. Read off audio.cpp's
   * own parameter table, not guessed — see models/params.ts.
   */
  delivery?: DeliveryOption[];
  /** For a text-to-speech model, the tags a line can hold ("pause", "laugh",
   *  "whisper"), written in square brackets. Any other is left out. */
  performance_tags?: string[];
}

/** One knob, flattened for an agent: enough to choose a value without a
 *  second call. */
export interface DeliveryOption {
  name: string;
  /** "delivery" is the group that changes how a line is performed; the rest
   *  ("sampling", "quality", …) change how hard the model works at it. */
  group: string;
  default: string | number | boolean;
  minimum?: number | null;
  maximum?: number | null;
  choices?: string[];
  info?: string | null;
}

/**
 * Model ids that produce stems, so a sound made by one can be labelled with
 * the stem it is.
 *
 * The same rule the service uses to find a sound's existing stems: a stem is
 * told apart from an edit by *which model made it*, not by its name — both
 * end in a parenthesised suffix.
 */
async function separatorIds(svc: MirliService): Promise<Set<string>> {
  return new Set((await svc.listModels()).filter((m) => m.task === "sep").map((m) => m.id));
}

/**
 * The separation model to use when the caller named none.
 *
 * The service picks one too, but only where it separates on its way to
 * somewhere else; an agent calling mirli.separate directly needs the same
 * choice made, and needs "none installed" to say so in words rather than come
 * back as a failed job.
 */
async function defaultSeparator(svc: MirliService): Promise<string> {
  const ready = (await svc.listModels()).filter(
    (m) => m.task === "sep" && (m.status === "loaded" || m.status === "installed"),
  );
  if (!ready.length) {
    throw new Error(
      "No stem-separation model is installed. Open the Mirli app and download " +
        "one from the Models tab, or call mirli.list_models to see the options.",
    );
  }
  return (ready.find((m) => m.status === "loaded") ?? ready[0]).id;
}

/** The parenthesised suffix a separation gives a stem: "Take 3 (vocals)". */
function stemNameOf(sound: Sound): string | undefined {
  return /\(([^()]*)\)\s*$/.exec(sound.name)?.[1];
}

function toResult(
  svc: MirliService,
  sound: Sound,
  separators?: Set<string>,
): SoundResult {
  return {
    id: sound.id,
    name: sound.name,
    path: svc.absolutePath(sound.id) ?? "",
    url: sound.file,
    model: sound.model,
    prompt: sound.prompt,
    duration_s: sound.duration_s,
    sample_rate: sound.sample_rate,
    channels: sound.channels,
    seed: sound.seed ?? null,
    tags: sound.tags,
    parent_id: sound.parent_id ?? null,
    loop_points: sound.loop_points ?? undefined,
    stem_name: separators?.has(sound.model) ? stemNameOf(sound) : undefined,
    quality: sound.qa
      ? {
          verdict: sound.qa.verdict,
          reasons: sound.qa.reasons,
          lufs: sound.qa.lufs,
          true_peak_db: sound.qa.true_peak_db,
          retried: sound.qa.retried ?? false,
          speech_wer: sound.qa.speech?.wer,
        }
      : null,
    mastering: sound.mastering ?? undefined,
  };
}

function summarise(info: ModelInfo): ModelSummary {
  return {
    id: info.id,
    name: info.name,
    task: info.task,
    vendor: info.vendor,
    description: info.description,
    status: info.status,
    license: info.license.name,
    commercial_use: info.license.commercial,
    max_duration_s: info.max_duration_s,
    sample_rate: info.sample_rate,
    gated: info.gated,
    supports: summariseSupports(info.supports),
    voice_design: info.voice_design ? true : undefined,
    performance_tags: info.task === "tts" ? info.performance_tags : undefined,
    delivery:
      info.task === "tts" && info.params.length > 0
        ? info.params.map((p) => ({
            name: p.name,
            group: p.group,
            default: p.default,
            minimum: p.minimum ?? undefined,
            maximum: p.maximum ?? undefined,
            choices: p.choices,
            info: p.info ?? undefined,
          }))
        : undefined,
  };
}

/**
 * Tool metadata, exported so `service.mcpStatus()` can list the surface without
 * having to introspect a live MCP server. `calls` is filled in there.
 */
export const MCP_TOOLS: McpToolInfo[] = [
  {
    name: "mirli.enhance_prompt",
    title: "Rewrite a prompt for a sound model",
    description:
      "Rewrite a short or abstract prompt into a concrete, descriptive one a " +
      "text-to-audio model responds to, optionally returning several " +
      "variations, plus a few suggested library tags (a separate field from " +
      "the prompt — pass these to mirli.generate's `tags`, not into the " +
      "prompt itself). Prefer writing a descriptive prompt yourself when you " +
      "already know the material/action/space; use this when the prompt is " +
      "vague ('scary sound') or you want options. Only useful when the local " +
      "prompt assistant is enabled — check the reply if it isn't.",
    calls: 0,
  },
  {
    name: "mirli.generate",
    title: "Generate a sound effect",
    description:
      "Generate one or more sound effects from a text description and save " +
      "them to the Mirli library. Blocks until the audio is on disk. Each " +
      "sound carries a `quality` report from Mirli's automatic check; a " +
      "`fail` verdict (silent, clipped, blown out) means regenerate it.",
    calls: 0,
  },
  {
    name: "mirli.master",
    title: "Master a song",
    description:
      "Master a song or mix in the library: EQ, compression, stereo width and " +
      "limiting, from a character and a loudness level. Saves the master as a " +
      "new sound and reports its integrated loudness, true peak (never above " +
      "-1 dBTP) and loudness range. The original is not changed.",
    calls: 0,
  },
  {
    name: "mirli.separate",
    title: "Split a sound into stems",
    description:
      "Split a library sound into its stems — vocals, drums, bass, other — " +
      "each saved as its own sound with its own file path. Name `stems` to " +
      "keep only some of them; `rest: \"merge\"` sums the ones you didn't " +
      "name into a single \"rest\" sound, which is the original minus what " +
      "you took out. Blocks until the audio is on disk. Needs a separation " +
      "model installed (`task: \"sep\"` in mirli.list_models).",
    calls: 0,
  },
  {
    name: "mirli.clean_speech",
    title: "Clean up a speech recording",
    description:
      "Take background noise, mains hum and room echo out of a recording of " +
      "speech in the library. Use it before making a voice from a noisy clip. " +
      "Not for music. Saves the clean version as a new sound; the original is " +
      "not changed. The first time noise is removed, an 11 MB model is downloaded.",
    calls: 0,
  },
  {
    name: "mirli.repair_sound",
    title: "Repair clipping and clicks",
    description:
      "Rebuild clipped peaks and remove clicks in a library sound, without " +
      "generating it again. Saves the repaired version as a new sound beside " +
      "the original and runs the quality check on it. Use it when `quality` " +
      "says a sound you want to keep is clipped or has clicks.",
    calls: 0,
  },
  {
    name: "mirli.list_models",
    title: "List sound models",
    description:
      "List every model, generation and otherwise, with its status and " +
      "licence. `task` says which surface a model belongs to — \"gen\" for " +
      "mirli.generate, \"tts\" for the speech tools, \"sep\" for " +
      "mirli.separate — and calling one on the wrong surface is refused. " +
      "Check `commercial_use` before using output commercially. `supports` " +
      "says which optional mirli.generate arguments a model takes: " +
      "`lyrics`, `negative_prompt`, `seed`, and the `extend` / `cover` / " +
      "`repaint` edits. For a " +
      "text-to-speech model this is also where the `delivery` knobs it accepts " +
      "come from — the authority on those names, since a wrong one is ignored " +
      "silently rather than rejected.",
    calls: 0,
  },
  {
    name: "mirli.list_sounds",
    title: "Search the sound library",
    description:
      "Search previously generated sounds. Use this before generating — " +
      "the sound you want may already exist. Pass `voice_id` for what one " +
      "saved voice has already said.",
    calls: 0,
  },
  {
    name: "mirli.get_sound",
    title: "Get one sound",
    description:
      "Fetch a single sound by id, including its absolute file path and its " +
      "`quality` report (pass, warn or fail, with reasons).",
    calls: 0,
  },
  {
    name: "mirli.find_similar_sounds",
    title: "Find similar sounds",
    description:
      "List the sounds in the library most like one of them, nearest first. " +
      "It compares the audio itself (timbre, attack, decay, length, pulse), " +
      "not names or prompts, and needs no model. Check here before generating " +
      "another variation of something. `distance` is 0 for the same sound; nothing " +
      "past 5 is listed. `pending` counts sounds not compared yet.",
    calls: 0,
  },
  {
    name: "mirli.make_variants",
    title: "Make variations of a sound",
    description:
      "Make quick variations of a library sound (up to 60 s) with small random " +
      "changes of pitch, level and tone, without a model: five more footsteps " +
      "from one. Saves each as a new sound and puts them in a variation set " +
      "with the original. Export the set with mirli.export_sounds.",
    calls: 0,
  },
  {
    name: "mirli.list_variation_sets",
    title: "List variation sets",
    description:
      "List the variation sets: variations of one sound that a game plays at " +
      "random. Each has its sounds' ids in order, and how it plays.",
    calls: 0,
  },
  {
    name: "mirli.save_variation_set",
    title: "Save a variation set",
    description:
      "Group library sounds into a variation set a game plays at random. " +
      "Without `set_id` it makes a new set, which needs a name; with one it " +
      "changes that set, and only what you send. `sound_ids` replaces the list.",
    calls: 0,
  },
  {
    name: "mirli.delete_sound",
    title: "Delete a sound",
    description:
      "Move a sound to the trash. It leaves the library and is deleted for " +
      "good after 30 days; mirli.restore_from_trash brings it back.",
    calls: 0,
  },
  {
    name: "mirli.list_export_presets",
    title: "List export presets",
    description:
      "List the presets mirli.export_sounds can use: Godot, Unity, Unreal, " +
      "web and mobile, plus the user's own. Each says its file format, " +
      "sample rate, bit depth, channels, peak ceiling and naming. A `problem` " +
      "means this machine can't write that format, and says why.",
    calls: 0,
  },
  {
    name: "mirli.export_sounds",
    title: "Export sounds with a preset",
    description:
      "Convert library sounds to the format a game engine, web page or app " +
      "takes, and write them to one new folder with a manifest.json of names " +
      "and lengths. The library's own files are untouched. With `set_id` it " +
      "exports a variation set, plus a file that plays it at random in Godot, " +
      "Unity or Unreal. Returns absolute " +
      "paths. OGG, Opus and MP3 presets need ffmpeg; WAV presets don't.",
    calls: 0,
  },
  {
    name: "mirli.batch_sounds",
    title: "Change many sounds at once",
    description:
      "Do the same to many library sounds, or to every audio file in a " +
      "folder, in one job: repair clicks and clipping, trim silence, set the " +
      "loudness, convert to an export preset's format, or split into stems. " +
      "Saves new library sounds, or files in a new folder; the originals " +
      "stay as they are. Reports each file, and one that fails does not stop " +
      "the rest. Blocks until done.",
    calls: 0,
  },
  {
    name: "mirli.list_voices",
    title: "List saved voices",
    description:
      "List the saved voices a script can be read in, optionally only those " +
      "with a given gender, age, accent, language, use case or tag. Call this " +
      "before writing a story so lines can be cast to real voice ids.",
    calls: 0,
  },
  {
    name: "mirli.design_voice",
    title: "Design a voice from a description",
    description:
      "Make a new voice from words. Call it with `description` to get a few " +
      "takes of one sample line, each in a different voice that fits, as WAV " +
      "paths; then call it again with the `take_id` of the one to keep and a " +
      "`name` to save it as a voice any line can be cast to. Unsaved takes " +
      "are deleted after an hour. Needs a model with `voice_design` in " +
      "list_models.",
    calls: 0,
  },
  {
    name: "mirli.speak",
    title: "Speak a line or a dialogue",
    description:
      "Read text aloud in a saved voice and save it to the library. One line " +
      "or several with different voices, each on its own voice's model " +
      "unless `model` overrides it. Blocks until the audio is on disk. " +
      "`delivery` shapes the performance, and a tag in the text marks a moment: " +
      "[pause 1s] on any model, [laugh] or [sigh] where the model's " +
      "`performance_tags` has it. Any other stage direction is read aloud. For anything you want to keep and " +
      "arrange, build a story instead.",
    calls: 0,
  },
  {
    name: "mirli.create_story",
    title: "Start a story",
    description:
      "Create a story — a script that persists, whose lines carry a place in " +
      "time and can be voiced, arranged and mixed down. `delivery` here sets " +
      "how every line is read unless it overrides it.",
    calls: 0,
  },
  {
    name: "mirli.list_stories",
    title: "List stories",
    description: "List existing stories, most recently worked on first.",
    calls: 0,
  },
  {
    name: "mirli.get_story",
    title: "Read a story",
    description:
      "Fetch a story with every line: text, voice, timing, and whether it has " +
      "been voiced yet, plus each touched track's mix and device chain. A clip " +
      "placed from the MIDI panel also carries `midi`: its notes, tempo, " +
      "instrument and cover prompt (read-only). This is how you inspect what " +
      "you have built.",
    calls: 0,
  },
  {
    name: "mirli.add_lines",
    title: "Add lines to a story",
    description:
      "Append lines to a story's script — spoken lines, pauses, or existing " +
      "library sounds dropped onto the timeline. Adds many at once, each with " +
      "its own `delivery` if one line should be read differently.",
    calls: 0,
  },
  {
    name: "mirli.update_line",
    title: "Edit or arrange a line",
    description:
      "Change a line's words, voice, delivery, or where it sits in time — " +
      "start, track, gain, mute, and the trim that shortens a clip without " +
      "destroying audio. Changing words or delivery needs the line re-read " +
      "before it is heard.",
    calls: 0,
  },
  {
    name: "mirli.speak_story",
    title: "Voice a story",
    description:
      "Read every line of a story that has no audio yet, in its assigned " +
      "voice and on that voice's own model unless `model` overrides it. " +
      "Blocks until they are all recorded. This is the slow one.",
    calls: 0,
  },
  {
    name: "mirli.open_in_studio",
    title: "Open a sound in the studio",
    description:
      "Open a library sound on a timeline, split into its stems on separate " +
      "tracks where that is possible. Name `stems` to lay out only some of " +
      "them. Reuses stems the sound already has rather than making more.",
    calls: 0,
  },
  {
    name: "mirli.mix_track",
    title: "Mute, solo or set a track's level",
    description:
      "Control one lane of a story: name it, mute it, solo it, or set its " +
      "volume. These belong to the lane, not to the clips on it.",
    calls: 0,
  },
  {
    name: "mirli.add_device",
    title: "Add an effect to a track",
    description:
      "Put a device (compressor, eq, reverb, delay, distortion, gate, limiter, " +
      "autotune) on one lane of a story, at the end of its chain or at " +
      "`position`. It starts at its defaults; pass `params` to set knobs as it " +
      "goes on. The studio's device rack shows it straight away. Heard in the " +
      "studio's playback and in mirli.export_story's mixdown.",
    calls: 0,
  },
  {
    name: "mirli.set_device",
    title: "Turn a device's knobs",
    description:
      "Change the knobs on a device already on a track, or bypass it (it stays " +
      "in the chain with its settings, out of the signal path). Name the device " +
      "by its id, or by kind when the track has only one of that kind. Values " +
      "past a knob's range land at its end, and the result says which did.",
    calls: 0,
  },
  {
    name: "mirli.remove_device",
    title: "Take an effect off a track",
    description:
      "Remove one device from a track's chain, by id, or by kind when the " +
      "track has only one of that kind. Use `bypassed` on mirli.set_device " +
      "instead to switch it off and keep its settings.",
    calls: 0,
  },
  {
    name: "mirli.remove_track",
    title: "Remove a track",
    description:
      "Delete a lane and the clips on it. Lanes above slide down. Use " +
      "mirli.get_story first if you are not certain what is on it.",
    calls: 0,
  },
  {
    name: "mirli.delete_line",
    title: "Delete a line",
    description: "Remove one line from a story. Its audio stays in the library.",
    calls: 0,
  },
  {
    name: "mirli.split_line",
    title: "Split a line in two",
    description:
      "Cut a voiced line at a point in it, as it plays on the timeline, giving " +
      "two clips. The " +
      "words stay with the first half — there is no honest way to know which " +
      "fell either side of the cut.",
    calls: 0,
  },
  {
    name: "mirli.export_story",
    title: "Mix a story down",
    description:
      "Mix the whole arrangement to one sound, honouring where each clip sits, " +
      "its trim, its gain, and whether it is muted, with each track run " +
      "through its device rack. Pass `mastering` to master the mix as well, " +
      "and `captions` to also get the spoken lines as SRT or VTT, timed to that sound.",
    calls: 0,
  },
  {
    name: "mirli.attach_video",
    title: "Attach a video",
    description:
      "Put a video from this computer behind a story, to score it. The file is " +
      "copied; the video's own sound goes on its own lane at 0:00. Story time " +
      "is video time, so a clip at start_s 4.2 is heard at 4.2 s in the " +
      "picture. MP4, MOV, WebM or MKV, up to 15 minutes. Replaces the video " +
      "that was there. Look at it with mirli.get_video_frames, and place " +
      "library sounds with mirli.add_lines (sound_id, start_s, track_index).",
    calls: 0,
  },
  {
    name: "mirli.get_video_frames",
    title: "Look at the video",
    description:
      "Stills from the story's video, as images. Give `times` in seconds, or " +
      "leave it out for eight frames spread over the whole video. Call again " +
      "with closer times to find the exact moment something happens.",
    calls: 0,
  },
  {
    name: "mirli.add_markers",
    title: "Add markers",
    description:
      "Put named markers on a story's timeline, for cues such as a cut, a " +
      "door closing or a line's start. Clips snap to them in the studio. " +
      "`at_cuts` finds the cuts in the story's video and marks each one.",
    calls: 0,
  },
  {
    name: "mirli.remove_marker",
    title: "Remove a marker",
    description: "Take one marker off a story's timeline. mirli.get_story lists them with their ids.",
    calls: 0,
  },
  {
    name: "mirli.export_video",
    title: "Export the video",
    description:
      "Write the story's video with the timeline as its sound, and return the " +
      "file's path. The picture is copied untouched and keeps its length. Pass " +
      "`mastering` to master the sound as well. For the sound alone, use " +
      "mirli.export_story.",
    calls: 0,
  },
  // [audiobooks:soundscape] audiobook tools, implemented in ./audiobook.ts
  {
    name: "mirli.create_audiobook",
    title: "Start an audiobook",
    description:
      "Create an empty book with one chapter. Each chapter is a story, so " +
      "the story tools work on it too. To start from a manuscript, use " +
      "mirli.import_manuscript instead.",
    calls: 0,
  },
  {
    name: "mirli.import_manuscript",
    title: "Import a manuscript as a book",
    description:
      "Turn an EPUB, PDF, DOCX, TXT, Markdown or HTML file (an absolute " +
      "`path`), pasted `text`, or a web page (`url`) into a book. Chapters " +
      "are detected and front and back matter marked, and the cover and " +
      "metadata are kept where the file has them.",
    calls: 0,
  },
  {
    name: "mirli.list_audiobooks",
    title: "List audiobooks",
    description: "Every book, with how much of it is voiced.",
    calls: 0,
  },
  {
    name: "mirli.get_audiobook",
    title: "Read an audiobook",
    description:
      "A book's chapters, cast and progress. Pass `chapter_id` for that " +
      "chapter's paragraphs too: text, character, and whether each is voiced, " +
      "stale or locked.",
    calls: 0,
  },
  {
    name: "mirli.set_character_voice",
    title: "Cast a character",
    description:
      "Give a character a voice (from mirli.list_voices), by name, alias " +
      "or id. Every paragraph of theirs follows. Use the name narrator to set " +
      "the voice for everything not spoken by a character.",
    calls: 0,
  },
  {
    name: "mirli.add_pronunciation",
    title: "Add a pronunciation rule",
    description:
      "Say how a word should be read: an alias (respelling), or IPA or CMU " +
      "phonemes where the model supports them. Rules apply top to bottom and " +
      "the first match wins. Omit `book_id` for a rule all speech uses: reads, " +
      "stories and every book. Book paragraphs it changes are marked stale.",
    calls: 0,
  },
  {
    name: "mirli.render_audiobook",
    title: "Voice an audiobook",
    description:
      "Voice every unvoiced paragraph of a book, one chapter, or chosen " +
      "paragraphs, on each character's voice. Locked paragraphs are never " +
      "redone. Blocks until done unless `wait` is false. This is the slow one.",
    calls: 0,
  },
  {
    name: "mirli.master_and_export_audiobook",
    title: "Master and export an audiobook",
    description:
      "Master each chapter (ACX loudness and peak by default), check it " +
      "against the ACX numbers, and write MP3, WAV, FLAC or M4B: one file per " +
      "chapter in a zip, or one file. Returns the path and any failed checks.",
    calls: 0,
  },
  {
    name: "mirli.add_bed",
    title: "Put music or ambience under a chapter",
    description:
      "Add a music or ambience bed, or a sound effect at a paragraph, to a " +
      "chapter, from a library sound or a prompt. Beds loop to the chapter's " +
      "length, fade, and duck under the narration when exported.",
    calls: 0,
  },
  {
    name: "mirli.edit_paragraph",
    title: "Edit a paragraph",
    description:
      "Change one paragraph of a book: its text, who reads it (a character's " +
      "name, or narrator), whether it is locked, or whether it is a heading. " +
      "Changed text marks its audio stale. Locked paragraphs keep their take.",
    calls: 0,
  },
  {
    name: "mirli.cast_paragraphs",
    title: "Give paragraphs to a character",
    description:
      "Have a character read these paragraphs (by name, alias or id), or the " +
      "narrator with narrator. The paragraphs take that character's voice.",
    calls: 0,
  },
  {
    name: "mirli.lock_paragraphs",
    title: "Lock or unlock paragraphs",
    description:
      "Lock paragraphs so rendering, find and replace and re-voicing leave " +
      "them alone, or unlock them.",
    calls: 0,
  },
  {
    name: "mirli.split_paragraph",
    title: "Split a paragraph",
    description:
      "Split a paragraph's text in two, before a piece of its text (`before`) " +
      "or at a character offset (`at`). The new paragraph keeps the reader.",
    calls: 0,
  },
  {
    name: "mirli.merge_paragraphs",
    title: "Merge a paragraph with the next",
    description: "Join a paragraph and the one after it into one paragraph.",
    calls: 0,
  },
  {
    name: "mirli.find_replace",
    title: "Find and replace in a book",
    description:
      "Replace text across a book's paragraphs, or some chapters'. Locked " +
      "paragraphs are skipped and counted. `dry_run` counts without changing.",
    calls: 0,
  },
  {
    name: "mirli.add_chapter",
    title: "Add a chapter",
    description:
      "Add a chapter to a book, empty or from text (split into paragraphs the " +
      "way an import is), at the end or at a position.",
    calls: 0,
  },
  {
    name: "mirli.edit_chapter",
    title: "Rename or change a chapter",
    description:
      "Change a chapter's title, its kind (a chapter, front or back matter, " +
      "credits, or the retail sample), or " +
      "whether it is included in render and export.",
    calls: 0,
  },
  {
    name: "mirli.move_chapter",
    title: "Move a chapter",
    description: "Move a chapter to a position in the book (0 is first).",
    calls: 0,
  },
  {
    name: "mirli.delete_audiobook",
    title: "Delete an audiobook",
    description:
      "Move a book to the trash, with its chapters and voiced audio. It leaves " +
      "the shelf and is deleted for good after 30 days; " +
      "mirli.restore_from_trash brings it back.",
    calls: 0,
  },
  {
    name: "mirli.list_trash",
    title: "List the trash",
    description:
      "What is in the trash: deleted sounds, sessions and audiobooks, when " +
      "each was deleted and when it will be deleted for good.",
    calls: 0,
  },
  {
    name: "mirli.restore_from_trash",
    title: "Restore from the trash",
    description: "Bring a deleted sound, session or audiobook back from the trash, as it was.",
    calls: 0,
  },
  {
    name: "mirli.delete_chapter",
    title: "Delete a chapter",
    description:
      "Delete a chapter, its paragraphs and their voiced audio. Cannot be " +
      "undone; a book keeps at least one chapter.",
    calls: 0,
  },
  {
    name: "mirli.studio_context",
    title: "Read the open studio",
    description:
      "What the studio open in Mirli shows right now: its lanes (name, mute, " +
      "solo, effects), every clip with its id, lane, position and label, the " +
      "playhead, the selection and the voices a line can be cast to. Needs a " +
      "studio open in the app; omit story_id when there is only one. Read this " +
      "before mirli.studio_apply — its ids are the only ones that will apply.",
    calls: 0,
  },
  {
    name: "mirli.studio_apply",
    title: "Edit the open studio",
    description:
      "Apply edits to the studio open in Mirli through its own controls, so " +
      "each one lands on the studio's undo stack like a click. Mute, solo, " +
      "rename, move, trim, fade, recast, write and read lines, add and turn " +
      "effects, generate a take onto a lane, show or hide a panel, start " +
      "recording. One action can cover many clips with `select`. Every id is " +
      "checked against the live studio first; anything that refers to nothing " +
      "is dropped and counted. Deletes are held unless `allow_delete` is true — " +
      "confirm with the user first.\n\n" +
      STUDIO_ACTIONS_HELP,
    calls: 0,
  },
  {
    name: "mirli.search_docs",
    title: "Search Mirli's documentation",
    description:
      "Find the sections of Mirli's own documentation (README and docs/) that " +
      "answer a question — which model to use, licences, stems, the studio, " +
      "connecting agents. Returns each section's source file, heading and text. " +
      "Quote these rather than guessing how Mirli works.",
    calls: 0,
  },
];

const READ_ONLY: ToolAnnotations = { readOnlyHint: true };
/** Writes something new (a sound, a story, a line) and changes nothing already there. */
const ADDS: ToolAnnotations = { readOnlyHint: false, destructiveHint: false };
/** Changes or deletes something that already exists. */
const CHANGES: ToolAnnotations = { readOnlyHint: false, destructiveHint: true };

/**
 * MCP tool annotations, which clients use to decide when to ask before a call
 * (read-only tools can run unprompted, destructive ones may need a yes).
 * Anthropic's connector and plugin directory requires one on every tool:
 * readOnlyHint for tools that only read, destructiveHint for tools that modify
 * or delete data. A test checks that every tool in MCP_TOOLS has one here.
 */
export const TOOL_ANNOTATIONS: Record<string, ToolAnnotations> = {
  "mirli.enhance_prompt": READ_ONLY,
  "mirli.generate": ADDS,
  "mirli.master": ADDS,
  "mirli.separate": ADDS,
  "mirli.clean_speech": ADDS,
  "mirli.repair_sound": ADDS,
  "mirli.list_models": READ_ONLY,
  "mirli.list_sounds": READ_ONLY,
  "mirli.get_sound": READ_ONLY,
  "mirli.find_similar_sounds": READ_ONLY,
  "mirli.make_variants": ADDS,
  "mirli.list_variation_sets": READ_ONLY,
  "mirli.save_variation_set": CHANGES,
  "mirli.delete_sound": CHANGES,
  "mirli.list_export_presets": READ_ONLY,
  // Writes a new folder; the sounds are untouched.
  "mirli.export_sounds": ADDS,
  "mirli.batch_sounds": ADDS,
  "mirli.list_voices": READ_ONLY,
  "mirli.design_voice": ADDS,
  "mirli.speak": ADDS,
  "mirli.create_story": ADDS,
  "mirli.list_stories": READ_ONLY,
  "mirli.get_story": READ_ONLY,
  "mirli.add_lines": ADDS,
  "mirli.update_line": CHANGES,
  // Fills in audio for lines that have none; lines already voiced are left alone.
  "mirli.speak_story": ADDS,
  "mirli.open_in_studio": ADDS,
  "mirli.mix_track": CHANGES,
  "mirli.add_device": ADDS,
  "mirli.set_device": CHANGES,
  "mirli.remove_device": CHANGES,
  "mirli.remove_track": CHANGES,
  "mirli.delete_line": CHANGES,
  "mirli.split_line": CHANGES,
  // Mixes down to a new library sound; the story is untouched.
  "mirli.export_story": ADDS,
  // Takes the story's current video off when there is one.
  "mirli.attach_video": CHANGES,
  "mirli.get_video_frames": READ_ONLY,
  "mirli.add_markers": ADDS,
  "mirli.remove_marker": CHANGES,
  // Writes a new file; the story is untouched.
  "mirli.export_video": ADDS,
  "mirli.studio_context": READ_ONLY,
  "mirli.studio_apply": CHANGES,
  "mirli.search_docs": READ_ONLY,
  // Audiobooks. [audiobooks:mcp]
  "mirli.create_audiobook": ADDS,
  "mirli.import_manuscript": ADDS,
  "mirli.list_audiobooks": READ_ONLY,
  "mirli.get_audiobook": READ_ONLY,
  "mirli.set_character_voice": CHANGES,
  "mirli.add_pronunciation": ADDS,
  // Can redo chosen paragraphs that already have audio.
  "mirli.render_audiobook": CHANGES,
  // Writes new export files; the book is untouched.
  "mirli.master_and_export_audiobook": ADDS,
  "mirli.add_bed": ADDS,
  "mirli.edit_paragraph": CHANGES,
  "mirli.cast_paragraphs": CHANGES,
  "mirli.lock_paragraphs": CHANGES,
  "mirli.split_paragraph": CHANGES,
  "mirli.merge_paragraphs": CHANGES,
  "mirli.find_replace": CHANGES,
  "mirli.add_chapter": ADDS,
  "mirli.edit_chapter": CHANGES,
  "mirli.move_chapter": CHANGES,
  "mirli.delete_audiobook": CHANGES,
  "mirli.list_trash": READ_ONLY,
  "mirli.restore_from_trash": ADDS,
  "mirli.delete_chapter": CHANGES,
};

/** Fresh copies so a caller mutating `calls` can't corrupt the module table. */
export function toolInfos(): McpToolInfo[] {
  return MCP_TOOLS.map((t) => ({ ...t }));
}

const MASTER_INPUT = {
  character: masterSettingsSchema.shape.character.describe(
    "warm (fuller lows, softer highs), balanced, or bright (more top end, wider).",
  ),
  loudness: masterSettingsSchema.shape.loudness.describe(
    "low (-16 LUFS), medium (-14) or high (-11).",
  ),
};

const GENERATE_INPUT = {
  prompt: z
    .string()
    .describe(
      "What the sound is. Describe material, action and space — " +
        "'glass bottle shattering on tile, small reverberant room'. For a " +
        "lyrics-conditioned model (see `lyrics`), this instead sets the " +
        "genre and instrumentation — 'dark orchestral-hybrid theme, slow " +
        "dirge tempo, mournful choir vocals'.",
    ),
  duration_s: z
    .number()
    .min(0.5)
    .max(300)
    .default(5.0)
    .describe(
      "Clip length in seconds. A value above the model's own max_duration_s " +
        "is refused with an error, except for edit \"extend\", which renders a longer " +
        "target in windowed passes; check mirli.list_models for per-model limits.",
    ),
  model: z
    .string()
    .optional()
    .describe("Model id. Defaults to whichever model is already loaded."),
  negative_prompt: z
    .string()
    .optional()
    .describe("What to avoid. Ignored by models that lack it."),
  seed: z.number().int().min(0).optional().describe("Seed for reproducibility."),
  variations: z
    .number()
    .int()
    .min(1)
    .max(4)
    .default(1)
    .describe("How many variations to generate."),
  loop: z
    .boolean()
    .optional()
    .describe(
      "Make a seamless loop, for ambience and textures: rain, wind, room tone, a hum. " +
        "`duration_s` must be at least 2. The WAV carries its loop points for game engines.",
    ),
  fit: z
    .enum(FIT_KINDS)
    .optional()
    .describe(
      "Make it exactly `duration_s` long, for a known stretch of a video. \"start\" begins on the " +
        "first sound. \"end\" puts a piece of music's ending at the end, and needs a music model; a tempo in " +
        "the prompt (\"100 BPM\") keeps the first beat on the start where it can. Not with `loop`, `edit` " +
        "or a speech model.",
    ),
  tags: z.array(z.string()).optional().describe("Library tags."),
  lyrics: z
    .string()
    .max(4000)
    .optional()
    .describe(
      "Words for a lyrics-conditioned vocal music model (ACE-Step) to sing, " +
        "e.g. '[verse]\\nGame over\\nYou have fallen'. Ignored by models that " +
        "don't support lyrics — check `supports.lyrics` via mirli.list_models. " +
        "Omit for an instrumental render.",
    ),
  track_name: z
    .string()
    .max(200)
    .optional()
    .describe("Optional track title, only used alongside `lyrics`."),
  source_sound_id: z
    .string()
    .optional()
    .describe(
      "Edit an existing library sound instead of rendering from scratch. " +
        "Pair with `edit`. The model must declare `supports.<edit>` in " +
        "mirli.list_models (ACE-Step does; MiniMax Music 3 does not). " +
        "The result is a new sound whose `parent_id` is this one.",
    ),
  edit: z
    .enum(["extend", "cover", "repaint"])
    .optional()
    .describe(
      "What to do with `source_sound_id`: 'extend' continues it so the " +
        "result is `duration_s` seconds long (must exceed the source) with " +
        "the original kept intact at the start; 'cover' re-renders it in the " +
        "style of `prompt` (and `lyrics`) at the source's length; 'repaint' " +
        "regenerates edit_options.repaint_start_s..repaint_end_s.",
    ),
  edit_options: z
    .object({
      cover_strength: z.number().min(0).max(1).optional().describe("cover: 1 stays close to the source, 0 is loose."),
      repaint_start_s: z.number().min(0).optional(),
      repaint_end_s: z.number().min(0).optional(),
      repaint_mode: z.enum(["balanced", "conservative", "aggressive"]).optional(),
      repaint_strength: z.number().min(0).max(1).optional(),
    })
    .optional(),
};

const ENHANCE_INPUT = {
  prompt: z.string().min(1).max(2000).describe("The prompt to rewrite."),
  n: z
    .number()
    .int()
    .min(1)
    .max(5)
    .default(1)
    .describe("How many distinct variations to return."),
  category: z
    .enum(["sfx", "music"])
    .optional()
    .describe("Which kind of model this is for — sfx (default) or music."),
  lyrics: z
    .boolean()
    .optional()
    .describe("True if this sets genre/instrumentation for a lyrics-conditioned model."),
  model: z
    .string()
    .optional()
    .describe(
      "The model id you intend to pass to mirli.generate. Grounds the " +
        "rewrite in that model's own documented prompting conventions — " +
        "check mirli.list_models for ids. Omit for generic guidance.",
    ),
};

const LIST_SOUNDS_INPUT = {
  q: z.string().optional().describe("Text to match in prompt or name."),
  tag: z.string().optional().describe("Filter by tag."),
  voice_id: z
    .string()
    .optional()
    .describe(
      "Only sounds read in this saved voice (an id from mirli.list_voices). " +
        "Multi-voice dialogues are not filed under any one speaker.",
    ),
  limit: z.number().int().min(1).max(100).default(20),
};

/** MCP wants content blocks; JSON text is what every client renders sensibly. */
function json(payload: unknown): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
}

function text(value: string): CallToolResult {
  return { content: [{ type: "text", text: value }] };
}

/**
 * `(client_name, client_version, session_id)` for one call.
 *
 * `clientInfo` is what the agent announced at `initialize` — "claude-code",
 * "cursor", "mcp-inspector" — and is the only identity we have; there is no
 * auth. Missing pieces come back as null rather than raising: a client that
 * skipped clientInfo still gets served, it just shows as "unknown".
 */
function clientOf(
  server: McpServer,
  extra: { sessionId?: string; requestInfo?: { headers?: Record<string, unknown> } },
  transport: "http" | "stdio",
): TrackOptions {
  let clientName: string | null = null;
  let clientVersion: string | null = null;
  const info = server.server.getClientVersion();
  if (info) {
    clientName = info.name || null;
    clientVersion = info.version || null;
  }
  // Streamable HTTP carries the session in a header; stdio has no session.
  const header = extra.requestInfo?.headers?.["mcp-session-id"];
  const sessionId =
    extra.sessionId || (typeof header === "string" ? header : null) || null;
  return { clientName, clientVersion, sessionId, transport };
}

/** Poll the in-process job until it settles. Polling rather than subscribing
 *  keeps this independent of the SSE plumbing. `onTick` sees every poll — it
 *  is how a caller's ProgressReporter hears about the job. */
async function awaitJob(
  svc: MirliService,
  jobId: string,
  onTick?: (job: Job) => void,
  timeoutS = 900.0,
) {
  let waited = 0.0;
  while (waited < timeoutS) {
    const job = svc.jobs.get(jobId);
    if (job === null) throw new Error(`Job ${jobId} disappeared`);
    onTick?.(job);
    if (job.status === "done" || job.status === "error" || job.status === "cancelled") {
      return job;
    }
    await new Promise((r) => setTimeout(r, 250));
    waited += 0.25;
  }
  svc.jobs.cancel(jobId);
  throw new Error(`Generation did not finish within ${timeoutS}s`);
}



/**
 * Run some agent work with the story marked as claimed, so the studio can say
 * who is doing what and stop taking edits that would race it.
 *
 * Wrapped rather than left to each tool because the release has to happen on
 * the failure path too — a tool that throws while holding a story would leave
 * the studio disabled with nothing working on it.
 */
async function claiming<T>(
  svc: MirliService,
  storyId: string,
  label: string,
  work: () => Promise<T> | T,
): Promise<T> {
  const release = svc.stories.claim(storyId, label);
  try {
    return await work();
  } finally {
    release();
  }
}

/**
 * Where a story lives in the app, so a chat can offer to open it rather than
 * describe it. The studio is the honest representation of a timeline; a
 * transcript of every clip's start time is not.
 *
 * Which of the two builders opens it is the story's own answer — a script
 * dropped into the Music Builder would arrive with its script panel missing.
 */
function studioUrl(svc: MirliService, story_id: string): string {
  const builder = svc.getStory(story_id)?.builder ?? "script";
  return `http://${DEFAULT_HOST}:${DEFAULT_PORT}/#/studio/${builder}/${story_id}`;
}

function markerView(m: StoryMarker): { id: string; at_s: number; name: string } {
  return { id: m.id, at_s: m.at_s, name: m.name };
}

/** A story's video and markers, as the tools show them. */
function pictureView(svc: MirliService, story_id: string) {
  const { video, markers } = storyVideos(svc).picture(story_id);
  return {
    video: video && {
      name: video.name,
      duration_s: video.duration_s,
      width: video.width,
      height: video.height,
      fps: video.fps,
      audio: video.audio,
      audio_sound_id: video.audio_sound_id,
    },
    markers: markers.map(markerView),
  };
}

/**
 * What a story looks like when the answer is "I built this", not "inspect
 * this".
 *
 * Returning every line means a chat full of JSON that nobody reads and that
 * pushes the actual result off the screen. The counts are what a person checks
 * — did it get all my lines, is anything still silent — and the link is how
 * they see the rest. `mirli.get_story` still returns the lines, because
 * that call is explicitly asking for them.
 */
function storySummary(svc: MirliService, storyId: string) {
  const story = svc.getStory(storyId);
  if (story === null) throw new Error("No story with id " + storyId);
  const lines = svc.listSegments(storyId);
  const spoken = lines.filter((l) => l.kind === "line");
  const tracks = new Set(lines.map((l) => l.track_index));
  const end = lines.reduce((e, l) => Math.max(e, l.start_s + (l.duration_s ?? 0)), 0);

  return {
    story_id: story.id,
    title: story.title,
    lines: spoken.length,
    pauses: lines.length - spoken.length,
    voiced: lines.filter((l) => l.sound_id).length,
    // Only worth saying when there is more than one; a single-track story is
    // just "a story".
    tracks: tracks.size > 1 ? tracks.size : undefined,
    duration_s: Math.round(end * 10) / 10,
    delivery:
      Object.keys(story.request_options).length > 0 ? story.request_options : undefined,
    open_in_studio: studioUrl(svc, story.id),
  };
}

/* ----------------------------------------------------------- voice bits */

/**
 * How a line should be read, by the chosen model family's own option names.
 *
 * Deliberately free-form rather than an enum: the names differ per family
 * (Chatterbox's `exaggeration`, IndexTTS2's `emotion_text`) and the authority
 * on them is the `delivery` list mirli.list_models returns for that model.
 * Values are strings because that is what audio.cpp takes.
 *
 * The trap worth knowing: audio.cpp accepts an unknown key silently. A
 * misspelled name is not an error, it is a setting that does nothing — so read
 * the names off list_models rather than from memory or a model card.
 */
const DELIVERY_INPUT = z
  .record(z.string().max(60), z.string().max(2000))
  .describe(
    "How to read it, using this model's own option names — see the `delivery` " +
      "list from mirli.list_models (e.g. {\"exaggeration\": \"1.4\"}). " +
      "Unknown names are ignored silently, so take them from there.",
  );

const DESIGN_VOICE_INPUT = {
  description: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .optional()
    .describe("The voice in words: age, gender, pitch, pace, tone. 'An old man, low and gravelly, unhurried'."),
  text: z
    .string()
    .trim()
    .min(1)
    .max(600)
    .optional()
    .describe("What the takes say, in a language the model speaks. Omit for the model's own sample line."),
  model: z.string().optional().describe("A model with `voice_design` in list_models. Omit for a ready one."),
  count: z.number().int().min(1).max(5).optional().describe("How many takes. Default 3."),
  seed: z.number().int().min(0).max(2 ** 31 - 10).optional().describe("The first take's seed; the others count up."),
  take_id: z.string().optional().describe("Save this take, from an earlier call. Needs `name`."),
  name: z.string().trim().min(1).max(120).optional().describe("The saved voice's name."),
  model_id: z
    .string()
    .optional()
    .describe("With `take_id`: the model the voice speaks through. Omit for the one that designed it, or a ready cloning model when that one cannot clone."),
};

const SPEAK_INPUT = {
  lines: z
    .array(
      z.object({
        text: z.string().min(1).max(20000),
        voice_id: z
          .string()
          .nullish()
          .describe("A saved voice id from mirli.list_voices. Omit for the model default."),
        speaker: z.string().max(80).nullish().describe("Display name, e.g. 'Narrator'."),
      }),
    )
    .min(1)
    .max(200)
    .describe("The script. Several lines with different voice_ids is a dialogue."),
  model: z
    .string()
    .optional()
    .describe(
      "A text-to-speech model id for every line. Omit it and each line is " +
        "read on its voice's own model (list_voices' `model_id`), or a ready " +
        "one for a line with no voice or a voice with no model.",
    ),
  gap_s: z.number().min(0).max(5).optional().describe("Silence between lines. Default 0.4."),
  name: z.string().max(200).optional(),
  delivery: DELIVERY_INPUT.optional(),
  word_timings: z
    .boolean()
    .optional()
    .describe("Also return when each word is said, as `words`. Needs the Qwen3 Forced Aligner model, and takes a few seconds a line."),
};

const ADD_LINES_INPUT = {
  story_id: z.string(),
  lines: z
    .array(
      z.object({
        text: z.string().max(20000).optional().describe("What is said. Empty for a pause."),
        speaker: z.string().max(80).nullish(),
        voice_id: z.string().nullish().describe("A saved voice id from mirli.list_voices."),
        kind: z
          .enum(["line", "pause"])
          .optional()
          .describe("'pause' is a beat of silence whose length is duration_s."),
        duration_s: z
          .number()
          .min(0)
          .max(600)
          .nullish()
          .describe("A pause's length. Ignored for a spoken line."),
        sound_id: z
          .string()
          .nullish()
          .describe("Drop an existing library sound in instead of writing a line to speak."),
        track_index: z.number().int().min(-16).max(16).optional().describe("Timeline lane."),
        start_s: z
          .number()
          .min(0)
          .nullish()
          .describe("Where it sits in time. Omit to append after the track's last clip."),
        delivery: DELIVERY_INPUT.optional(),
      }),
    )
    .min(1)
    .max(200),
};

const UPDATE_LINE_INPUT = {
  line_id: z.string(),
  text: z.string().max(20000).optional(),
  speaker: z.string().max(80).nullish(),
  voice_id: z.string().nullish(),
  track_index: z.number().int().min(-16).max(16).optional(),
  start_s: z.number().min(0).optional(),
  muted: z.boolean().optional(),
  gain_db: z.number().min(-40).max(24).optional(),
  duration_s: z
    .number()
    .min(0)
    .max(600)
    .optional()
    .describe("How much of the clip plays — shorten a clip without destroying its audio."),
  trim_start_s: z
    .number()
    .min(0)
    .optional()
    .describe("How far into the source sound the clip begins."),
  delivery: DELIVERY_INPUT.optional().describe(
    "How to read this line, overriding the story's. `{}` puts it back on the " +
      "story's delivery. Re-read the line afterwards for it to be heard.",
  ),
};

/**
 * A line as an agent should see it: what it says, who says it, where it sits,
 * and whether it has actually been recorded yet. The stored row carries more
 * (ids, timestamps, the hydrated Sound) that only the UI needs.
 */
function lineView(seg: StorySegment) {
  return {
    id: seg.id,
    kind: seg.kind,
    position: seg.position,
    text: seg.text,
    speaker: seg.speaker ?? null,
    voice_id: seg.voice_id ?? null,
    track_index: seg.track_index,
    start_s: seg.start_s,
    duration_s: seg.duration_s ?? null,
    trim_start_s: seg.trim_start_s ?? 0,
    muted: seg.muted,
    gain_db: seg.gain_db,
    voiced: Boolean(seg.sound_id),
    sound_id: seg.sound_id ?? null,
    // Omitted when empty rather than shown as {}: a line with no delivery of
    // its own is following the story's, and saying so with an empty object in
    // every line of a forty-line script is noise.
    delivery: Object.keys(seg.request_options).length > 0 ? seg.request_options : undefined,
    // A MIDI take's notes, read-only: the studio's piano roll is where they
    // are edited and rendered again. Omitted for every clip that is only
    // audio, which is nearly all of them.
    midi: seg.midi ?? undefined,
  };
}

/**
 * Which model reads one line, and why — when the reason is worth saying.
 *
 * `note` is set only when the model is not the one the line's voice asked
 * for, so a caller can tell the user their clone was read on something else
 * rather than leave them wondering why it does not sound like the voice.
 */
interface TtsChoice {
  model: string;
  note?: string;
}

/**
 * Resolve which model reads each line of a script.
 *
 * Speaking needs a "tts" model specifically, and the resident one is usually a
 * sound-effects model — so unlike mirli.generate this cannot just fall back
 * to whatever is loaded. The order, per line:
 *
 *   1. an explicit `model` — the caller asked, every line uses it;
 *   2. the line's voice's `model_id`, when that model is installed — a voice
 *      is made on a model, and a clone read on another family does not sound
 *      like the voice (Chatterbox's "guy" read on Vevo2 is a stranger). Naming
 *      the voice names its model, so this holds for a metered model too;
 *   3. a ready TTS model that isn't metered, preferring the loaded one to save
 *      a cold start.
 *
 * Returns a per-line resolver rather than one id because a story is a cast:
 * two characters can be voices on two families, and each is read on its own.
 * The model list is read once, up front; the default is only demanded (and
 * its absence only reported) when a line actually needs it.
 */
async function ttsResolver(
  svc: MirliService,
  requested?: string,
): Promise<(voiceId: string | null | undefined) => TtsChoice> {
  const models = await svc.listModels();
  const tts = models.filter((m) => m.task === "tts");
  if (requested) {
    const chosen = tts.find((m) => m.id === requested);
    if (!chosen) {
      throw new Error(
        requested + " is not a text-to-speech model. Ready ones: " +
          (tts.map((m) => m.id).join(", ") || "none installed"),
      );
    }
    return () => ({ model: chosen.id });
  }
  const installed = tts.filter((m) => m.status === "loaded" || m.status === "installed");
  // A metered model costs the user money, so an agent gets one only by naming
  // it, or a voice made on it.
  const ready = installed.filter((m) => !m.metered);
  const fallback = (): string => {
    if (!ready.length) {
      throw new Error(
        "No text-to-speech model is installed. Open the Mirli app and download " +
          "one from the Models tab.",
      );
    }
    return (ready.find((m) => m.status === "loaded") ?? ready[0]!).id;
  };
  return (voiceId) => {
    const voice = voiceId ? svc.getVoice(voiceId) : null;
    const wanted = voice?.model_id ?? null;
    if (wanted === null) return { model: fallback() };
    if (installed.some((m) => m.id === wanted)) return { model: wanted };
    const model = fallback();
    return {
      model,
      note:
        `${voice!.name} was made on ${wanted}, which is not installed, so it ` +
        `was read on ${model} instead and may not sound like the voice.`,
    };
  };
}

/** What a multi-line read used, in a shape worth handing back: a count per
 *  model, each fallback note once rather than once per line, and the tags
 *  that were left out because the model cannot perform them. */
function modelsUsed(svc: MirliService, choices: TtsChoice[], texts: string[]): {
  models: Record<string, number>;
  notes?: string[];
} {
  const models: Record<string, number> = {};
  for (const c of choices) models[c.model] = (models[c.model] ?? 0) + 1;
  const notes = [...new Set(choices.flatMap((c) => (c.note ? [c.note] : [])))];
  const left = new Map<string, Set<string>>();
  choices.forEach((c, i) => {
    const info = svc.models.get(c.model).describe();
    for (const tag of leftOut(texts[i] ?? "", info.family)) left.set(info.name, (left.get(info.name) ?? new Set()).add(`[${tag}]`));
  });
  for (const [name, tags] of left) notes.push(`${name} can't perform ${[...tags].join(", ")}, so it was left out.`);
  return { models, notes: notes.length ? notes : undefined };
}

/**
 * Construct the MCP server. `getService` is a late-bound accessor so the tools
 * resolve the service at call time, after startup has built it.
 */
export function buildMcp(
  getService: () => MirliService,
  transport: "http" | "stdio" = "http",
): McpServer {
  const mcp = new McpServer(
    { name: "mirli", version: VERSION },
    { instructions: MCP_INSTRUCTIONS },
  );

  type Extra = RequestHandlerExtra<ServerRequest, ServerNotification>;

  /** Telemetry wrapper for one call — see telemetry.McpTelemetry.track. */
  function track<T>(
    extra: Extra,
    tool: string,
    args: Record<string, unknown>,
    fn: (rec: CallRecord) => Promise<T> | T,
  ): Promise<T> {
    return getService().telemetry.track(tool, args, clientOf(mcp, extra, transport), fn);
  }

  function originOf(extra: Extra): Origin {
    const who = clientOf(mcp, extra, transport);
    return {
      source: "mcp",
      client_name: who.clientName ?? null,
      client_version: who.clientVersion ?? null,
      mcp_session_id: who.sessionId ?? null,
    };
  }

  const meta = Object.fromEntries(MCP_TOOLS.map((t) => [t.name, t]));

  mcp.registerTool(
    "mirli.generate",
    {
      title: meta["mirli.generate"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.generate"],
      description: meta["mirli.generate"].description,
      inputSchema: GENERATE_INPUT,
    },
    async (args, extra) => {
      const {
        prompt, duration_s, model, negative_prompt, seed, variations, loop, fit, tags, lyrics, track_name,
        source_sound_id, edit, edit_options,
      } = args;
      return await track(
        extra,
        "mirli.generate",
        {
          prompt, duration_s, model, negative_prompt, seed, variations, loop, fit, tags, lyrics, track_name,
          source_sound_id, edit, edit_options,
        },
        async (rec) => {
          const svc = getService();
          // The resident model, unless the profile's setup has put local
          // models out of reach (it is unloaded then, but a render may still
          // be finishing on it).
          let modelId = model ?? (svc.capabilities.local_models ? svc.models.resident : null);
          // Speech models refuse a fit, and only music has an ending.
          const fits = (e: ModelInfo): boolean => !fit || (fit === "end" ? e.category === "music" : e.task === "gen");
          if (!model && modelId && !fits(svc.models.get(modelId).describe())) modelId = null;
          if (modelId === null || modelId === undefined) {
            const models = (await svc.listModels()).filter(fits);
            // Never a metered model by default: those cost the user money.
            const ready = models.filter(
              (e) => !e.metered && (e.status === "installed" || e.status === "loaded"),
            );
            if (!ready.length) {
              throw new Error(
                models.some((e) => e.metered)
                  ? "No free model is installed, and metered models (charged per render) are " +
                    "never picked by default. Pass one as `model`; mirli.list_models lists them."
                  : `No ${fit === "end" ? "music" : fit ? "sound or music" : "local"} model is installed yet. Open the Mirli app and download ` +
                    "one from the Models tab, or call mirli.list_models to see options.",
              );
            }
            modelId = ready[0].id;
          }
          rec.setModel(modelId);

          const started = performance.now();
          const job = svc.submitGenerate({
            model: modelId,
            prompt,
            negative_prompt: negative_prompt ?? null,
            duration_s,
            seed: seed ?? null,
            variations,
            loop: loop ?? false,
            fit: fit ?? null,
            tags: tags ?? [],
            lyrics: lyrics ?? null,
            track_name: track_name ?? null,
            source_sound_id: source_sound_id ?? null,
            edit: edit ?? null,
            edit_options: edit_options ?? null,
            origin: originOf(extra),
          });
          rec.setJob(job.id);
          const progress = new ProgressReporter(extra);
          const finished = await awaitJob(svc, job.id, (j) => progress.job(j));
          if (finished.status === "error") throw new Error(finished.error || "Generation failed");
          if (finished.status === "cancelled") throw new Error("Generation was cancelled");

          const ids = ((finished.result ?? {}).sounds as string[] | undefined) ?? [];
          rec.setSounds(ids);
          const sounds = ids.map((i) => svc.getSound(i)).filter((s): s is Sound => s !== null);
          const result: GenerateResult = {
            sounds: sounds.map((s) => toResult(svc, s)),
            model: modelId,
            elapsed_s: Math.round((performance.now() - started) / 10) / 100,
          };
          return json(result);
        },
      );
    },
  );

  mcp.registerTool(
    "mirli.enhance_prompt",
    {
      title: meta["mirli.enhance_prompt"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.enhance_prompt"],
      description: meta["mirli.enhance_prompt"].description,
      inputSchema: ENHANCE_INPUT,
    },
    async ({ prompt, n, category, lyrics, model }, extra) =>
      await track(extra, "mirli.enhance_prompt", { prompt, n, category, model }, async () => {
        try {
          const result = await getService().enhancePrompt({ prompt, n, category, lyrics, model });
          return json(result);
        } catch (exc) {
          // Degrade gracefully rather than error the call — "off" is a normal,
          // common state (it defaults off), not something an agent did wrong.
          return text(exc instanceof Error ? exc.message : String(exc));
        }
      }),
  );

  mcp.registerTool(
    "mirli.list_models",
    {
      title: meta["mirli.list_models"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.list_models"],
      description: meta["mirli.list_models"].description,
    },
    async (extra) =>
      await track(extra, "mirli.list_models", {}, async () =>
        json((await getService().listModels()).map(summarise)),
      ),
  );

  mcp.registerTool(
    "mirli.list_sounds",
    {
      title: meta["mirli.list_sounds"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.list_sounds"],
      description: meta["mirli.list_sounds"].description,
      inputSchema: LIST_SOUNDS_INPUT,
    },
    async ({ q, tag, voice_id, limit }, extra) =>
      await track(extra, "mirli.list_sounds", { q, tag, voice_id, limit }, async (rec) => {
        const svc = getService();
        const page = svc.listSounds({
          limit,
          q: q ?? null,
          tag: tag ?? null,
          voice_id: voice_id ?? null,
        });
        rec.setSounds(page.items.map((s) => s.id));
        const separators = await separatorIds(svc);
        return json(page.items.map((s) => toResult(svc, s, separators)));
      }),
  );

  mcp.registerTool(
    "mirli.get_sound",
    {
      title: meta["mirli.get_sound"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.get_sound"],
      description: meta["mirli.get_sound"].description,
      inputSchema: { sound_id: z.string() },
    },
    async ({ sound_id }, extra) =>
      await track(extra, "mirli.get_sound", { sound_id }, async (rec) => {
        const svc = getService();
        const sound = svc.getSound(sound_id);
        if (sound === null) throw new Error(`No sound with id ${sound_id}`);
        rec.setSounds([sound.id]);
        return json(toResult(svc, sound, await separatorIds(svc)));
      }),
  );

  mcp.registerTool(
    "mirli.find_similar_sounds",
    {
      title: meta["mirli.find_similar_sounds"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.find_similar_sounds"],
      description: meta["mirli.find_similar_sounds"].description,
      inputSchema: {
        sound_id: z.string(),
        limit: z.number().int().min(1).max(MAX_SIMILAR).default(10),
        related: z
          .boolean()
          .default(false)
          .describe("Also list its own versions: what it was made from, and what was made from it."),
      },
    },
    async ({ sound_id, limit, related }, extra) =>
      await track(extra, "mirli.find_similar_sounds", { sound_id, limit, related }, async (rec) => {
        const svc = getService();
        const found = await svc.similar.find(sound_id, { limit, related });
        if (found === null) throw new Error(`No sound with id ${sound_id}`);
        if (!found.comparable) throw new Error("This sound is silent or can't be read, so there is nothing to compare.");
        rec.setSounds(found.items.map((i) => i.sound.id));
        const separators = await separatorIds(svc);
        return json({
          pending: found.pending,
          sounds: found.items.map((i) => ({ distance: i.distance, ...toResult(svc, i.sound, separators) })),
        });
      }),
  );

  mcp.registerTool(
    "mirli.repair_sound",
    {
      title: meta["mirli.repair_sound"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.repair_sound"],
      description: meta["mirli.repair_sound"].description,
      inputSchema: {
        sound_id: z.string(),
        op: z
          .enum(["repair", "declip", "declick"])
          .default("repair")
          .describe("`declip` rebuilds clipped peaks, `declick` removes clicks, `repair` does both."),
      },
    },
    async ({ sound_id, op }, extra) =>
      await track(extra, "mirli.repair_sound", { sound_id, op }, async (rec) => {
        const svc = getService();
        const sound = svc.editSound(sound_id, { op });
        if (sound === null) throw new Error(`No sound with id ${sound_id}`);
        rec.setSounds([sound.id]);
        return json(toResult(svc, sound));
      }),
  );

  mcp.registerTool(
    "mirli.make_variants",
    {
      title: meta["mirli.make_variants"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.make_variants"],
      description: meta["mirli.make_variants"].description,
      inputSchema: {
        sound_id: z.string(),
        ...variantShape,
        set_id: z.string().optional().describe("Add them to this set rather than a new one."),
      },
    },
    async ({ sound_id, set_id, ...args }, extra) =>
      await track(extra, "mirli.make_variants", { sound_id, set_id, ...args }, async (rec) => {
        const svc = getService();
        if (set_id !== undefined && !svc.db.variationSets.get(set_id)) throw new Error(`No set with id ${set_id}`);
        const made = await makeVariants(svc, sound_id, variantRequestSchema.parse(args), set_id);
        if (made === null) throw new Error(`No sound with id ${sound_id}`);
        rec.setSounds(made.variants.map((v) => v.sound.id));
        return json({
          set: made.set,
          seed: made.seed,
          variants: made.variants.map((v) => ({ ...toResult(svc, v.sound), change: v.change })),
        });
      }),
  );

  mcp.registerTool(
    "mirli.list_variation_sets",
    {
      title: meta["mirli.list_variation_sets"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.list_variation_sets"],
      description: meta["mirli.list_variation_sets"].description,
    },
    async (extra) =>
      await track(extra, "mirli.list_variation_sets", {}, () => json(getService().db.variationSets.list())),
  );

  mcp.registerTool(
    "mirli.save_variation_set",
    {
      title: meta["mirli.save_variation_set"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.save_variation_set"],
      description: meta["mirli.save_variation_set"].description,
      inputSchema: {
        set_id: z.string().optional(),
        name: z.string().trim().min(1).max(120).optional(),
        sound_ids: z.array(z.string()).max(MAX_SET_SOUNDS).optional().describe("Every sound in the set, in order."),
        mode: variationPlaybackSchema.shape.mode
          .optional()
          .describe("`shuffle` never plays one twice in a row, `random` may, `sequence` goes in order."),
        pitch_semitones: variationPlaybackSchema.shape.pitch_semitones
          .optional()
          .describe("Each play moves up or down by up to this much."),
        volume_db: variationPlaybackSchema.shape.volume_db.optional(),
      },
    },
    async ({ set_id, ...patch }, extra) =>
      await track(extra, "mirli.save_variation_set", { set_id, ...patch }, async (rec) => {
        const svc = getService();
        const sets = svc.db.variationSets;
        for (const id of patch.sound_ids ?? []) if (!svc.db.getVisibleSound(id)) throw new Error(`No sound with id ${id}`);
        const { name, sound_ids, ...playback } = patch;
        if (set_id === undefined && name === undefined) throw new Error("A new set needs a name.");
        const set = set_id === undefined ? sets.create(name!, sound_ids ?? [], playback) : sets.update(set_id, patch);
        if (!set) throw new Error(`No set with id ${set_id}`);
        rec.setSounds(set.sound_ids);
        return json(set);
      }),
  );

  mcp.registerTool(
    "mirli.delete_sound",
    {
      title: meta["mirli.delete_sound"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.delete_sound"],
      description: meta["mirli.delete_sound"].description,
      inputSchema: { sound_id: z.string() },
    },
    async ({ sound_id }, extra) =>
      await track(extra, "mirli.delete_sound", { sound_id }, async (rec) => {
        if (!(await trashItem(getService(), "sound", sound_id))) {
          throw new Error(`No sound with id ${sound_id}`);
        }
        rec.setSounds([sound_id]);
        return json({
          trashed: sound_id,
          note: "In the trash for 30 days. mirli.restore_from_trash with kind sound brings it back.",
        });
      }),
  );

  mcp.registerTool(
    "mirli.list_export_presets",
    {
      title: meta["mirli.list_export_presets"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.list_export_presets"],
      description: meta["mirli.list_export_presets"].description,
    },
    async (extra) =>
      await track(extra, "mirli.list_export_presets", {}, async () => json(await listPresets(getService()))),
  );

  mcp.registerTool(
    "mirli.export_sounds",
    {
      title: meta["mirli.export_sounds"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.export_sounds"],
      description: meta["mirli.export_sounds"].description,
      inputSchema: {
        sound_ids: z
          .array(z.string())
          .min(1)
          .max(MAX_EXPORT_SOUNDS)
          .optional()
          .describe("Library sounds, in order. Not needed with set_id."),
        set_id: z.string().optional().describe("Export this variation set, from mirli.list_variation_sets."),
        engine: z
          .enum(ENGINES)
          .optional()
          .describe("With set_id: the engine to write a random-playback file for. Default: the preset's own."),
        preset: z.string().describe("A preset's id from mirli.list_export_presets, e.g. godot."),
      },
    },
    async ({ sound_ids, set_id, engine, preset }, extra) =>
      await track(extra, "mirli.export_sounds", { sound_ids, set_id, engine, preset }, async (rec) => {
        const svc = getService();
        const progress = new ProgressReporter(extra);
        const set = set_id === undefined ? null : svc.db.variationSets.get(set_id);
        if (set_id !== undefined && !set) throw new Error(`No set with id ${set_id}`);
        if (engine && !set) throw new Error("engine needs set_id.");
        const ids = sound_ids ?? set?.sound_ids;
        if (!ids) throw new Error("Send sound_ids or set_id.");
        if (ids.length === 0) throw new Error("This set has no sounds.");
        const done = await exportSounds(
          svc,
          ids,
          presetStore(svc).get(preset),
          (n, total) => progress.update(n / total, `${n} of ${total}`),
          set ? { set, engine: engine ?? engineOfPreset(preset) } : undefined,
        );
        rec.setSounds(ids);
        return json({
          folder: done.folder,
          manifest_path: done.manifest_path,
          sounds: done.manifest.sounds.map((s) => ({
            id: s.id,
            path: join(done.folder, s.file),
            duration_s: s.duration_s,
          })),
          ...(done.manifest.set
            ? {
                helper_paths: (done.manifest.helpers ?? []).map((f) => join(done.folder, f)),
                notes: done.manifest.set.notes,
              }
            : {}),
        });
      }),
  );

  mcp.registerTool(
    "mirli.batch_sounds",
    {
      title: meta["mirli.batch_sounds"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.batch_sounds"],
      description: meta["mirli.batch_sounds"].description,
      inputSchema: {
        sound_ids: batchShape.sound_ids.describe("Library sounds. Send these or folder."),
        folder: batchShape.folder.describe("Absolute path. Takes the audio files directly in it, not in folders inside it."),
        repair: batchShape.repair.describe("Repair clicks and clipped peaks."),
        trim: batchShape.trim.describe("Cut silence from the start and end."),
        loudness_lufs: z
          .number()
          .min(-40)
          .max(-5)
          .optional()
          .describe("Integrated loudness to bring each one to, e.g. -16. Sounds under 0.5 s get a -1 dB peak instead."),
        split: z.boolean().default(false).describe("Split into stems. Can't be combined with the three above."),
        stems: z.array(z.string().max(40)).max(16).optional().describe('With split: which stems to keep, e.g. ["vocals"].'),
        preset: z
          .string()
          .optional()
          .describe("Write files with this preset from mirli.list_export_presets, rather than new library sounds."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.batch_sounds", args, async (rec) => {
        const svc = getService();
        if (args.folder !== undefined && !svc.capabilities.filesystem) {
          throw new Error("This server does not read files from its own disk.");
        }
        const { preset, split, stems, ...steps } = args;
        if (stems && !split) throw new Error("stems needs split.");
        const parsed = batchSchema.safeParse({
          ...steps,
          split: split ? { stems: stems ? { keep: stems, rest: "discard" } : null } : null,
          ...(preset === undefined ? {} : { save: "files", preset_id: preset }),
        });
        if (!parsed.success) throw new Error(parsed.error.issues.map((i) => i.message).join(". "));
        const progress = new ProgressReporter(extra);
        // A split of a few hundred songs takes hours.
        const job = await awaitJob(svc, (await submitBatch(svc, parsed.data)).id, (j) => progress.job(j), 12 * 3600);
        if (job.status === "error") throw new Error(job.error || "The batch failed.");
        const result = job.result as unknown as BatchResult | null;
        rec.setSounds(result?.sounds ?? []);
        return json({
          status: job.status,
          folder: result?.export?.folder ?? null,
          items: (result?.items ?? []).map(({ sounds, files, ...item }) => ({
            ...item,
            sounds: sounds.map((id) => ({ id, path: svc.absolutePath(id) })),
            files: files.map((f) => join(result!.export!.folder, f)),
          })),
        });
      }),
  );

  /* ------------------------------------------------------------- voice */

  mcp.registerTool(
    "mirli.list_voices",
    {
      title: meta["mirli.list_voices"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.list_voices"],
      description: meta["mirli.list_voices"].description,
      inputSchema: voiceFilterShape,
    },
    async (filter, extra) =>
      await track(extra, "mirli.list_voices", filter, () =>
        json(
          getService()
            .listVoices()
            .filter((v) => matchesVoiceFilter(v, filter))
            .map((v) => ({
              id: v.id,
              name: v.name,
              kind: v.kind,
              // A builtin belongs to one model family and means nothing to
              // another, so the caller has to know which.
              model_id: v.model_id ?? null,
              notes: v.notes ?? null,
              tags: v.tags ?? [],
              attributes: v.attributes,
            })),
        ),
      ),
  );

  mcp.registerTool(
    "mirli.design_voice",
    {
      title: meta["mirli.design_voice"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.design_voice"],
      description: meta["mirli.design_voice"].description,
      inputSchema: DESIGN_VOICE_INPUT,
    },
    async (args, extra) =>
      await track(extra, "mirli.design_voice", args, async (rec) => {
        const svc = getService();
        const { description, text, model, count, seed, take_id, name, model_id } = args;
        if (take_id) {
          if (!name) throw new Error("Saving a take needs a `name` for the voice.");
          const voice = await svc.saveDesignedVoice(take_id, { name, model_id });
          if (!voice) throw new Error(`No take with id ${take_id}. Unsaved takes are deleted after an hour.`);
          if (voice.model_id) rec.setModel(voice.model_id);
          return json({ voice_id: voice.id, name: voice.name, model_id: voice.model_id, notes: voice.notes });
        }
        if (!description) throw new Error("Pass a `description` to hear takes, or a `take_id` and `name` to save one.");
        const progress = new ProgressReporter(extra);
        const submitted = await svc.submitVoiceDesign({ model, description, text, count, seed });
        const job = await awaitJob(svc, submitted.id, (j) => progress.job(j));
        if (job.status !== "done") throw new Error(job.error ?? "The design " + job.status);
        const takes = (job.result as unknown as { takes: VoiceDesignTake[] }).takes;
        const used = svc.models.get(takes[0]!.model).describe();
        rec.setModel(used.id);
        return json({
          model: used.id,
          license: used.license.name,
          commercial_use: used.license.commercial,
          text: takes[0]!.text,
          takes: takes.map((t) => ({
            take_id: t.id,
            path: svc.designTakes.get(t.id)?.path,
            seed: t.seed,
            duration_s: t.duration_s,
          })),
        });
      }),
  );

  mcp.registerTool(
    "mirli.speak",
    {
      title: meta["mirli.speak"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.speak"],
      description: meta["mirli.speak"].description,
      inputSchema: SPEAK_INPUT,
    },
    async ({ lines, model, gap_s, name, delivery, word_timings }, extra) =>
      await track(extra, "mirli.speak", { lines, model, gap_s, name, delivery, word_timings }, async (rec) => {
        const svc = getService();
        if (word_timings) await svc.requireAligner();
        const resolve = await ttsResolver(svc, model);
        const choices = lines.map((l) => resolve(l.voice_id));
        // The job's own model is the first line's: it is what a one-voice read
        // is stamped with, and each line still carries the one it is read on.
        const modelId = choices[0]!.model;
        rec.setModel(modelId);
        const progress = new ProgressReporter(extra);
        const job = await awaitJob(
          svc,
          svc.submitSpeak({
            model: modelId,
            lines: lines.map((l, i) => ({
              text: l.text,
              voice_id: l.voice_id ?? null,
              speaker: l.speaker ?? null,
              model: choices[i]!.model,
            })),
            gap_s: gap_s ?? 0.4,
            load_options: {},
      request_options: delivery ?? {},
            tags: [],
            name: name ?? null,
            word_timings,
            origin: { source: "mcp" },
          }).id,
          (j) => progress.job(j),
        );
        if (job.status !== "done") throw new Error(job.error ?? "The read " + job.status);
        const ids = (job.result?.sounds as string[]) ?? [];
        rec.setSounds(ids);
        const { models, notes } = modelsUsed(svc, choices, lines.map((l) => l.text));
        return json(
          ids.map((id) => ({
            ...toResult(svc, svc.getSound(id)!),
            // `model` alone cannot say a dialogue was read on two families.
            models: Object.keys(models).length > 1 ? models : undefined,
            notes,
            ...(word_timings ? svc.soundWords(id) : {}),
          })),
        );
      }),
  );

  /* ----------------------------------------------------------- stories */

  mcp.registerTool(
    "mirli.create_story",
    {
      title: meta["mirli.create_story"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.create_story"],
      description: meta["mirli.create_story"].description,
      inputSchema: {
        title: z.string().max(200).optional().describe("What this story is."),
        delivery: DELIVERY_INPUT.optional().describe(
          "How every line in this story should be read unless it says otherwise. " +
            "Set it here rather than per line — a script usually wants one " +
            "delivery throughout and an exception on a line or two.",
        ),
      },
    },
    async ({ title, delivery }, extra) =>
      await track(extra, "mirli.create_story", { title, delivery }, () => {
        const svc = getService();
        const story = svc.createStory(title ?? null);
        if (delivery && Object.keys(delivery).length > 0) {
          svc.setStoryOptions(story.id, delivery);
        }
        return json(storySummary(svc, story.id));
      }),
  );

  mcp.registerTool(
    "mirli.list_stories",
    {
      title: meta["mirli.list_stories"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.list_stories"],
      description: meta["mirli.list_stories"].description,
      inputSchema: { limit: z.number().int().min(1).max(200).default(20) },
    },
    async ({ limit }, extra) =>
      await track(extra, "mirli.list_stories", { limit }, () =>
        json(getService().listStories(limit)),
      ),
  );

  mcp.registerTool(
    "mirli.get_story",
    {
      title: meta["mirli.get_story"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.get_story"],
      description: meta["mirli.get_story"].description,
      inputSchema: { story_id: z.string() },
    },
    async ({ story_id }, extra) =>
      await track(extra, "mirli.get_story", { story_id }, () => {
        const svc = getService();
        const story = svc.getStory(story_id);
        if (story === null) throw new Error("No story with id " + story_id);
        return json({
          ...story,
          open_in_studio: studioUrl(svc, story_id),
          lines: svc.listSegments(story_id).map(lineView),
          ...pictureView(svc, story_id),
          // Only lanes that have been touched have a row; the rest are at
          // defaults with an empty rack.
          tracks: svc.listTracks(story_id),
        });
      }),
  );

  mcp.registerTool(
    "mirli.add_lines",
    {
      title: meta["mirli.add_lines"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.add_lines"],
      description: meta["mirli.add_lines"].description,
      inputSchema: ADD_LINES_INPUT,
    },
    async ({ story_id, lines }, extra) =>
      await track(extra, "mirli.add_lines", { story_id, lines }, () => {
        const svc = getService();
        if (svc.getStory(story_id) === null) throw new Error("No story with id " + story_id);
        return claiming(svc, story_id, "writing lines", () => {
        const added = lines.map((l) =>
            lineView(
              svc.createSegment(story_id, {
                text: l.text ?? "",
                speaker: l.speaker ?? null,
                voice_id: l.voice_id ?? null,
                kind: l.kind ?? "line",
                duration_s: l.duration_s ?? null,
                sound_id: l.sound_id ?? null,
                track_index: l.track_index ?? 0,
                start_s: l.start_s ?? null,
                language: null,
                request_options: l.delivery,
              }),
            ),
        );
        return json({ added: added.length, ...storySummary(svc, story_id) });
        });
      }),
  );

  mcp.registerTool(
    "mirli.update_line",
    {
      title: meta["mirli.update_line"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.update_line"],
      description: meta["mirli.update_line"].description,
      inputSchema: UPDATE_LINE_INPUT,
    },
    async (args, extra) =>
      await track(extra, "mirli.update_line", { ...args }, () => {
        const { line_id, delivery, ...rest } = args;
        // `delivery` is this surface's name for the stored request options —
        // the same rename `line_id` makes for a segment id. Sent-at-all rather
        // than truthy, because `{}` is a real instruction: follow the story.
        const patch = delivery === undefined ? rest : { ...rest, request_options: delivery };
        const updated = getService().updateSegment(line_id, patch);
        if (updated === null) throw new Error("No line with id " + line_id);
        return json(lineView(updated));
      }),
  );

  mcp.registerTool(
    "mirli.speak_story",
    {
      title: meta["mirli.speak_story"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.speak_story"],
      description: meta["mirli.speak_story"].description,
      inputSchema: {
        story_id: z.string(),
        model: z
          .string()
          .optional()
          .describe(
            "A text-to-speech model id for every line. Omit it and each line " +
              "is read on its voice's own model (list_voices' `model_id`), or " +
              "a ready one for a line with no voice or a voice with no model.",
          ),
        regenerate: z
          .boolean()
          .default(false)
          .describe("Re-read lines that already have audio, not only the silent ones."),
      },
    },
    async ({ story_id, model, regenerate }, extra) =>
      await track(extra, "mirli.speak_story", { story_id, model, regenerate }, async (rec) => {
        const svc = getService();
        if (svc.getStory(story_id) === null) throw new Error("No story with id " + story_id);
        const resolve = await ttsResolver(svc, model);
        const todo = svc
          .listSegments(story_id)
          .filter((l) => l.kind === "line" && l.text.trim() && (!l.sound_id || regenerate));
        // Resolved before reading anything, so a script with no usable model
        // fails now rather than after the first few lines have been read.
        const choices = todo.map((l) => resolve(l.voice_id));
        // So does a line that splits into too many parts.
        todo.forEach((l, i) => planSpeech(l.text, svc.models.get(choices[i]!.model).describe().family));
        if (choices[0]) rec.setModel(choices[0].model);

        return claiming(svc, story_id, "reading the script", async () => {
        // One at a time, not in parallel: each read is an audio.cpp subprocess
        // against one loaded model, so racing them would fight over the same
        // GPU rather than finish sooner. Each line on its own voice's model —
        // a cast can span families, and the manager swaps between them.
        const done: string[] = [];
        // The whole script is one bar: each line's read fills its own share.
        const progress = new ProgressReporter(extra);
        for (const [i, line] of todo.entries()) {
          const job = await awaitJob(
            svc,
            svc.submitSegmentGenerate(line.id, { model: choices[i]!.model, load_options: {} }).id,
            progress.step(i, todo.length, `line ${i + 1} of ${todo.length}`),
          );
          if (job.status !== "done") throw new Error(job.error ?? "A read " + job.status);
          done.push(...((job.result?.sounds as string[]) ?? []));
        }
        rec.setSounds(done);
        return json({ read: done.length, ...modelsUsed(svc, choices, todo.map((l) => l.text)), ...storySummary(svc, story_id) });
        });
      }),
  );

  mcp.registerTool(
    "mirli.export_story",
    {
      title: meta["mirli.export_story"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.export_story"],
      description: meta["mirli.export_story"].description,
      inputSchema: {
        story_id: z.string(),
        mastering: z
          .object(MASTER_INPUT)
          .optional()
          .describe("Also master the mix. The unmastered mix is kept as the master's `parent_id`."),
        captions: z
          .enum(CAPTION_FORMATS)
          .optional()
          .describe("Also return the spoken lines as captions in this format."),
        speaker_names: z.boolean().default(true).describe("Put speaker names in the captions."),
        stems: z
          .boolean()
          .optional()
          .describe(
            "Write every heard track as its own full-length WAV instead, with their mix, in one zip for " +
              "another editor. Returns its path. Not with `mastering` or `captions`.",
          ),
        without_original: z
          .boolean()
          .optional()
          .describe("With `stems`: export although the video's own sound is not on the timeline yet."),
      },
    },
    async ({ story_id, mastering, captions, speaker_names, stems, without_original }, extra) =>
      await track(extra, "mirli.export_story", { story_id, mastering, captions, speaker_names, stems, without_original }, async (rec) => {
        const svc = getService();
        if (stems && (mastering || captions)) throw new Error("`stems` cannot be combined with `mastering` or `captions`.");
        return claiming(svc, story_id, "mixing it down", async () => {
        if (stems) {
          const progress = new ProgressReporter(extra);
          const { id } = storyVideos(svc).submitStems(story_id, { keep: true, withoutOriginal: without_original });
          const done = await awaitJob(svc, id, (j) => progress.job(j));
          if (done.status !== "done") throw new Error(done.error ?? "The export " + done.status);
          const { path, url, files, duration_s, size_bytes } = done.result!.export as Record<string, unknown>;
          return json({ path, url, files, duration_s, size_bytes, open_in_studio: studioUrl(svc, story_id) });
        }
        // First, so a story with nothing to caption says so before the mix.
        const captionFile = captions
          ? storyCaptions(svc, story_id, { format: captions, speakers: speaker_names })
          : null;
        const progress = new ProgressReporter(extra);
        const job = await awaitJob(svc, svc.submitStoryExport(story_id, mastering ?? null).id, (j) => progress.job(j));
        if (job.status !== "done") throw new Error(job.error ?? "The export " + job.status);
        const ids = (job.result?.sounds as string[]) ?? [];
        rec.setSounds(ids);
        const sound = ids[0] ? svc.getSound(ids[0]) : null;
        if (sound === null) throw new Error("The export produced no audio.");
        return json({
          ...toResult(svc, sound),
          ...(captionFile ? { captions: captionFile } : {}),
          open_in_studio: studioUrl(svc, story_id),
        });
        });
      }),
  );

  mcp.registerTool(
    "mirli.attach_video",
    {
      title: meta["mirli.attach_video"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.attach_video"],
      description: meta["mirli.attach_video"].description,
      inputSchema: {
        story_id: z.string(),
        path: z.string().describe("Full path to a video file on this computer."),
      },
    },
    async ({ story_id, path }, extra) =>
      await track(extra, "mirli.attach_video", { story_id, path }, async () => {
        const svc = getService();
        return claiming(svc, story_id, "adding a video", async () => {
          const { video } = await storyVideos(svc).attachPath(story_id, path);
          return json({
            ...pictureView(svc, story_id),
            ...(video?.audio === "pending"
              ? { note: "The video's own sound is added the next time this story is open in the studio." }
              : {}),
            open_in_studio: studioUrl(svc, story_id),
          });
        });
      }),
  );

  mcp.registerTool(
    "mirli.get_video_frames",
    {
      title: meta["mirli.get_video_frames"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.get_video_frames"],
      description: meta["mirli.get_video_frames"].description,
      inputSchema: {
        story_id: z.string(),
        times: z
          .array(z.number().min(0))
          .min(1)
          .max(MAX_FRAMES)
          .optional()
          .describe(`Seconds into the video, up to ${MAX_FRAMES}.`),
        width: z.number().int().min(160).max(1280).default(640).describe("Width of each image in pixels."),
      },
    },
    async ({ story_id, times, width }, extra) =>
      await track(extra, "mirli.get_video_frames", { story_id, times, width }, async () => {
        const frames = await storyVideos(getService()).frames(story_id, times ?? null, width);
        if (frames.length === 0) throw new Error("No frame of that video could be read.");
        return {
          content: frames.flatMap((f): CallToolResult["content"] => [
            { type: "text", text: `${f.at_s} s` },
            { type: "image", data: f.jpeg.toString("base64"), mimeType: "image/jpeg" },
          ]),
        };
      }),
  );

  mcp.registerTool(
    "mirli.add_markers",
    {
      title: meta["mirli.add_markers"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.add_markers"],
      description: meta["mirli.add_markers"].description,
      inputSchema: {
        story_id: z.string(),
        markers: z
          .array(z.object({ at_s: markerAtSchema, name: markerNameSchema.optional() }))
          .min(1)
          .max(200)
          .optional(),
        at_cuts: z
          .boolean()
          .optional()
          .describe("Mark every cut in the story's video. Needs the story open in the studio."),
        sensitivity: z.number().min(0).max(100).optional().describe("With `at_cuts`: higher finds more. Default 50."),
      },
    },
    async ({ story_id, markers, at_cuts, sensitivity }, extra) =>
      await track(extra, "mirli.add_markers", { story_id, markers, at_cuts, sensitivity }, async () => {
        if (!markers && !at_cuts) throw new Error("Pass `markers`, or `at_cuts`.");
        const videos = storyVideos(getService());
        const added = at_cuts ? await videos.markCuts(story_id, sensitivity) : [];
        if (markers) added.push(...videos.addMarkers(story_id, markers));
        return json({ added: added.map(markerView) });
      }),
  );

  mcp.registerTool(
    "mirli.remove_marker",
    {
      title: meta["mirli.remove_marker"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.remove_marker"],
      description: meta["mirli.remove_marker"].description,
      inputSchema: { story_id: z.string(), marker_id: z.string() },
    },
    async ({ story_id, marker_id }, extra) =>
      await track(extra, "mirli.remove_marker", { story_id, marker_id }, () => {
        if (!storyVideos(getService()).removeMarkers(story_id, [marker_id])) {
          throw new Error(`No marker ${marker_id} in that story`);
        }
        return json({ removed: marker_id });
      }),
  );

  mcp.registerTool(
    "mirli.export_video",
    {
      title: meta["mirli.export_video"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.export_video"],
      description: meta["mirli.export_video"].description,
      inputSchema: {
        story_id: z.string(),
        mastering: z.object(MASTER_INPUT).optional().describe("Also master the sound."),
        without_original: z.boolean().optional().describe("Export although the video's own sound is not on the timeline yet."),
      },
    },
    async ({ story_id, mastering, without_original }, extra) =>
      await track(extra, "mirli.export_video", { story_id, mastering, without_original }, async () => {
        const svc = getService();
        return claiming(svc, story_id, "exporting the video", async () => {
          const progress = new ProgressReporter(extra);
          const { id } = storyVideos(svc).submitExport(story_id, {
            mastering: mastering ?? null,
            keep: true,
            withoutOriginal: without_original,
          });
          const job = await awaitJob(svc, id, (j) => progress.job(j));
          if (job.status !== "done") throw new Error(job.error ?? "The export " + job.status);
          const made = job.result?.export as { path: string; size_bytes: number; duration_s: number };
          return json({
            path: made.path,
            duration_s: made.duration_s,
            size_bytes: made.size_bytes,
            open_in_studio: studioUrl(svc, story_id),
          });
        });
      }),
  );

  mcp.registerTool(
    "mirli.master",
    {
      title: meta["mirli.master"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.master"],
      description: meta["mirli.master"].description,
      inputSchema: { sound_id: z.string().describe("Library sound to master."), ...MASTER_INPUT },
    },
    async ({ sound_id, character, loudness }, extra) =>
      await track(extra, "mirli.master", { sound_id, character, loudness }, async (rec) => {
        const svc = getService();
        const progress = new ProgressReporter(extra);
        const job = await awaitJob(svc, svc.submitMaster(sound_id, { character, loudness }).id, (j) =>
          progress.job(j),
        );
        if (job.status !== "done") throw new Error(job.error || "Mastering " + job.status);
        const ids = (job.result?.sounds as string[]) ?? [];
        rec.setSounds(ids);
        const sound = ids[0] ? svc.getSound(ids[0]) : null;
        if (sound === null) throw new Error("Mastering produced no audio.");
        return json(toResult(svc, sound));
      }),
  );

  mcp.registerTool(
    "mirli.clean_speech",
    {
      title: meta["mirli.clean_speech"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.clean_speech"],
      description: meta["mirli.clean_speech"].description,
      inputSchema: {
        sound_id: z.string().describe("Library sound to clean up, up to 30 minutes long, or less above 48 kHz."),
        noise: z.boolean().default(true).describe("Remove background noise."),
        hum: z.boolean().default(true).describe("Remove 50 or 60 Hz mains hum."),
        echo: z.boolean().default(false).describe("Turn down the echo of the room."),
      },
    },
    async ({ sound_id, noise, hum, echo }, extra) =>
      await track(extra, "mirli.clean_speech", { sound_id, noise, hum, echo }, async (rec) => {
        const settings = cleanSettingsSchema.parse({ noise, hum, echo });
        const svc = getService();
        const progress = new ProgressReporter(extra);
        const job = await awaitJob(svc, svc.submitClean(sound_id, settings).id, (j) => progress.job(j));
        if (job.status !== "done") throw new Error(job.error || "Clean-up " + job.status);
        const ids = (job.result?.sounds as string[]) ?? [];
        rec.setSounds(ids);
        const sound = ids[0] ? svc.getSound(ids[0]) : null;
        if (sound === null) throw new Error("Clean-up produced no audio.");
        return json({ ...toResult(svc, sound), hum_hz: job.result?.hum_hz ?? null });
      }),
  );

  mcp.registerTool(
    "mirli.separate",
    {
      title: meta["mirli.separate"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.separate"],
      description: meta["mirli.separate"].description,
      inputSchema: {
        sound_id: z.string().describe("Library sound to split."),
        model: z
          .string()
          .optional()
          .describe(
            'Separation model id. Omit for whichever `task: "sep"` model is ' +
              "installed, preferring one already loaded.",
          ),
        stems: z
          .array(z.string().max(40))
          .max(16)
          .optional()
          .describe(
            'Which stems to keep, e.g. ["vocals"]. Omit for all of them. A ' +
              "name nothing answers to is reported back, not silently dropped.",
          ),
        rest: z
          .enum(["discard", "merge"])
          .default("discard")
          .describe(
            "What happens to the stems not named: thrown away, or summed " +
              'into one "rest" sound — the original minus what was taken out. ' +
              "Ignored when `stems` is omitted, since nothing is left over.",
          ),
      },
    },
    async ({ sound_id, model, stems, rest }, extra) =>
      await track(extra, "mirli.separate", { sound_id, model, stems, rest }, async (rec) => {
        const svc = getService();
        // Blocking like generate and speak: separation is a queued job, but a
        // job id is not an answer to "give me the vocal" — the stems are.
        const modelId = model ?? (await defaultSeparator(svc));
        rec.setModel(modelId);
        const started = performance.now();
        const progress = new ProgressReporter(extra);
        const job = await awaitJob(
          svc,
          svc.submitSeparate({
            model: modelId,
            source_sound_id: sound_id,
            stems: stems?.length ? { keep: stems, rest } : null,
          }).id,
          (j) => progress.job(j),
        );
        if (job.status === "error") throw new Error(job.error || "Separation failed");
        if (job.status === "cancelled") throw new Error("Separation was cancelled");

        const ids = ((job.result ?? {}).sounds as string[] | undefined) ?? [];
        rec.setSounds(ids);
        const separators = await separatorIds(svc);
        const sounds = ids
          .map((i) => svc.getSound(i))
          .filter((x): x is Sound => x !== null)
          .map((x) => toResult(svc, x, separators));
        const result: GenerateResult = {
          sounds,
          model: modelId,
          elapsed_s: Math.round((performance.now() - started) / 10) / 100,
        };
        return json(result);
      }),
  );

  mcp.registerTool(
    "mirli.open_in_studio",
    {
      title: meta["mirli.open_in_studio"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.open_in_studio"],
      description: meta["mirli.open_in_studio"].description,
      inputSchema: {
        sound_id: z.string(),
        separate: z
          .boolean()
          .default(true)
          .describe(
            "Split it into stems first, each on its own track. Ignored for a " +
              "sound that is already a stem or an edit.",
          ),
        stems: z
          .array(z.string().max(40))
          .max(16)
          .optional()
          .describe(
            'Which stems get a track, e.g. ["vocals", "drums"]. Omit for all ' +
              "of them.",
          ),
        rest: z
          .enum(["discard", "merge"])
          .default("discard")
          .describe(
            "What happens to the stems not named: thrown away, or summed " +
              'into one "rest" track — the original minus what was taken out.',
          ),
      },
    },
    async ({ sound_id, separate, stems, rest }, extra) =>
      await track(extra, "mirli.open_in_studio", { sound_id, separate, stems, rest }, async (rec) => {
        const svc = getService();
        // Separation can take a while, and the story only exists once it is
        // done — there is nothing useful to hand back before then.
        const progress = new ProgressReporter(extra);
        const job = await awaitJob(
          svc,
          svc.submitStoryFromSound(sound_id, {
            separate,
            stems: stems?.length ? { keep: stems, rest } : null,
          }).id,
          (j) => progress.job(j),
        );
        if (job.status !== "done") throw new Error(job.error ?? "Opening " + job.status);
        const storyId = job.result?.story_id as string | undefined;
        if (!storyId) throw new Error("Nothing was opened.");
        rec.setSounds((job.result?.sounds as string[]) ?? []);
        return json(storySummary(svc, storyId));
      }),
  );

  mcp.registerTool(
    "mirli.mix_track",
    {
      title: meta["mirli.mix_track"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.mix_track"],
      description: meta["mirli.mix_track"].description,
      inputSchema: {
        story_id: z.string(),
        track_index: z.number().int().min(-16).max(16).describe("Which lane."),
        name: z.string().max(80).nullish(),
        muted: z.boolean().optional(),
        soloed: z
          .boolean()
          .optional()
          .describe("With any track soloed, only soloed tracks are heard."),
        gain_db: z.number().min(-40).max(24).optional(),
        duck: trackDuckSchema
          .nullish()
          .describe(
            "Turn this track down wherever a speech track is heard, for music under a voice. `{}` is 12 dB. " +
              "`hold_ms` keeps it down through pauses. Null turns it off. Not for audiobook chapters.",
          ),
        speech: z
          .boolean()
          .nullish()
          .describe("Whether ducked tracks go down under this one. Null: when its clips are spoken lines or recordings."),
      },
    },
    async ({ story_id, track_index, ...patch }, extra) =>
      await track(
        extra,
        "mirli.mix_track",
        { story_id, track_index, ...patch },
        () => {
          const svc = getService();
          const updated = svc.updateTrack(story_id, track_index, patch);
          if (updated === null) throw new Error("No story with id " + story_id);
          return json({ ...updated, open_in_studio: studioUrl(svc, story_id) });
        },
      ),
  );

  mcp.registerTool(
    "mirli.remove_track",
    {
      title: meta["mirli.remove_track"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.remove_track"],
      description: meta["mirli.remove_track"].description,
      inputSchema: {
        story_id: z.string(),
        track_index: z.number().int().min(-16).max(16),
      },
    },
    async ({ story_id, track_index }, extra) =>
      await track(extra, "mirli.remove_track", { story_id, track_index }, () => {
        const svc = getService();
        const removed = svc.deleteTrack(story_id, track_index);
        if (removed === null) throw new Error("No story with id " + story_id);
        return json({ removed_clips: removed, ...storySummary(svc, story_id) });
      }),
  );

  /* ------------------------------------------------------------ devices */

  /** A lane's chain as stored. A track with no row has no devices. */
  function chainOf(svc: MirliService, storyId: string, trackIndex: number): DeviceSpec[] {
    return svc.listTracks(storyId).find((t) => t.track_index === trackIndex)?.devices ?? [];
  }

  /**
   * The device an agent means: an id, or a kind when there is only one.
   *
   * Two EQs on a track is a real chain (a cut early, a lift late), and "the
   * eq" is then ambiguous. Guessing would turn the wrong one, so the error
   * lists the ids instead.
   */
  function findDevice(chain: DeviceSpec[], ref: string, trackIndex: number): number {
    const byId = chain.findIndex((d) => d.id === ref);
    if (byId >= 0) return byId;
    const kind = ref.trim().toLowerCase();
    const matches = chain.flatMap((d, i) => (d.kind === kind ? [i] : []));
    if (matches.length === 1) return matches[0];
    const listing = chain.length
      ? chain.map((d) => `${d.id} (${d.kind})`).join(", ")
      : "nothing";
    if (matches.length > 1) {
      throw new Error(
        `Track ${trackIndex} has ${matches.length} ${kind} devices; pass one id: ${listing}.`,
      );
    }
    throw new Error(`Track ${trackIndex} has no device "${ref}". On it: ${listing}.`);
  }

  /** What every device tool answers with: the whole chain, because the next
   *  call usually needs an id from it, plus anything that did not land as
   *  asked. */
  function chainResult(
    svc: MirliService,
    storyId: string,
    trackIndex: number,
    extra: Record<string, unknown>,
  ) {
    return json({
      story_id: storyId,
      track_index: trackIndex,
      ...extra,
      devices: chainOf(svc, storyId, trackIndex),
      note: "Heard in the studio's playback and in mirli.export_story's mixdown.",
      open_in_studio: studioUrl(svc, storyId),
    });
  }

  function saveChain(
    svc: MirliService,
    storyId: string,
    trackIndex: number,
    chain: DeviceSpec[],
  ): void {
    if (svc.updateTrack(storyId, trackIndex, { devices: chain }) === null) {
      throw new Error("No story with id " + storyId);
    }
  }

  /** Knob values as the agent sent them, checked against the device. Unknown
   *  keys are an error rather than dropped: a misspelt knob that silently does
   *  nothing is the one failure an agent cannot see. */
  function knobs(kind: DeviceSpec["kind"], params: Record<string, number> | undefined) {
    const result = clampParams(kind, params ?? {});
    if (result.unknown.length) {
      const keys = DEVICE_TABLE[kind].params.map((p) => p.key).join(", ");
      throw new Error(
        `${kind} has no knob ${result.unknown.map((k) => `"${k}"`).join(", ")}. ` +
          `Its knobs: ${keys}.`,
      );
    }
    return result;
  }

  const DEVICE_PARAMS = z
    .record(z.string(), z.number())
    .describe(
      "Knob values in the device's stored units (seconds, not ms; mixes 0-1). " +
        "Ranges and defaults:\n" +
        describeDevices(),
    );

  mcp.registerTool(
    "mirli.add_device",
    {
      title: meta["mirli.add_device"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.add_device"],
      description: meta["mirli.add_device"].description,
      inputSchema: {
        story_id: z.string(),
        track_index: z.number().int().min(-16).max(16).describe("Which lane."),
        kind: z.enum(DEVICE_KINDS),
        params: DEVICE_PARAMS.optional(),
        bypassed: z.boolean().optional(),
        position: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe("Where in the chain, from 0. Omit to add it last."),
      },
    },
    async ({ story_id, track_index, kind, params, bypassed, position }, extra) =>
      await track(
        extra,
        "mirli.add_device",
        { story_id, track_index, kind, params, bypassed, position },
        () => {
          const svc = getService();
          if (svc.getStory(story_id) === null) throw new Error("No story with id " + story_id);
          const set = knobs(kind, params);
          const device: DeviceSpec = {
            id: newDeviceId(kind),
            kind,
            bypassed: bypassed ?? false,
            params: { ...defaultParams(kind), ...set.params },
          };
          const chain = [...chainOf(svc, story_id, track_index)];
          chain.splice(Math.min(position ?? chain.length, chain.length), 0, device);
          saveChain(svc, story_id, track_index, chain);
          return chainResult(svc, story_id, track_index, {
            device: device.id,
            ...(set.clamped.length ? { clamped: set.clamped } : {}),
          });
        },
      ),
  );

  mcp.registerTool(
    "mirli.set_device",
    {
      title: meta["mirli.set_device"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.set_device"],
      description: meta["mirli.set_device"].description,
      inputSchema: {
        story_id: z.string(),
        track_index: z.number().int().min(-16).max(16),
        device: z.string().describe("The device's id, or its kind when the track has one."),
        params: DEVICE_PARAMS.optional(),
        bypassed: z
          .boolean()
          .optional()
          .describe("true takes it out of the signal path and keeps its settings."),
      },
    },
    async ({ story_id, track_index, device, params, bypassed }, extra) =>
      await track(
        extra,
        "mirli.set_device",
        { story_id, track_index, device, params, bypassed },
        () => {
          const svc = getService();
          if (svc.getStory(story_id) === null) throw new Error("No story with id " + story_id);
          if (params === undefined && bypassed === undefined) {
            throw new Error("Nothing to change: pass params, bypassed, or both.");
          }
          const chain = [...chainOf(svc, story_id, track_index)];
          const at = findDevice(chain, device, track_index);
          const current = chain[at];
          const set = knobs(current.kind, params);
          chain[at] = {
            ...current,
            bypassed: bypassed ?? current.bypassed,
            params: { ...current.params, ...set.params },
          };
          saveChain(svc, story_id, track_index, chain);
          return chainResult(svc, story_id, track_index, {
            device: current.id,
            ...(set.clamped.length ? { clamped: set.clamped } : {}),
          });
        },
      ),
  );

  mcp.registerTool(
    "mirli.remove_device",
    {
      title: meta["mirli.remove_device"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.remove_device"],
      description: meta["mirli.remove_device"].description,
      inputSchema: {
        story_id: z.string(),
        track_index: z.number().int().min(-16).max(16),
        device: z.string().describe("The device's id, or its kind when the track has one."),
      },
    },
    async ({ story_id, track_index, device }, extra) =>
      await track(extra, "mirli.remove_device", { story_id, track_index, device }, () => {
        const svc = getService();
        if (svc.getStory(story_id) === null) throw new Error("No story with id " + story_id);
        const chain = [...chainOf(svc, story_id, track_index)];
        const at = findDevice(chain, device, track_index);
        const [gone] = chain.splice(at, 1);
        saveChain(svc, story_id, track_index, chain);
        return chainResult(svc, story_id, track_index, { removed: gone.id });
      }),
  );

  mcp.registerTool(
    "mirli.delete_line",
    {
      title: meta["mirli.delete_line"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.delete_line"],
      description: meta["mirli.delete_line"].description,
      inputSchema: { line_id: z.string() },
    },
    async ({ line_id }, extra) =>
      await track(extra, "mirli.delete_line", { line_id }, () => {
        const svc = getService();
        // Read the parent before the row goes, so the summary still has a
        // story to describe.
        const storyId = svc.getSegment(line_id)?.story_id ?? null;
        if (!svc.deleteSegment(line_id)) throw new Error("No line with id " + line_id);
        return json(storyId ? storySummary(svc, storyId) : { deleted: line_id });
      }),
  );

  mcp.registerTool(
    "mirli.split_line",
    {
      title: meta["mirli.split_line"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.split_line"],
      description: meta["mirli.split_line"].description,
      inputSchema: {
        line_id: z.string(),
        at_s: z
          .number()
          .gt(0)
          .describe("Seconds into the line as it plays on the timeline, after any trim."),
      },
    },
    async ({ line_id, at_s }, extra) =>
      await track(extra, "mirli.split_line", { line_id, at_s }, () => {
        const svc = getService();
        const halves = svc.splitSegment(line_id, at_s);
        if (halves === null) throw new Error("No line with id " + line_id);
        return json({
          halves: halves.map(lineView),
          ...storySummary(svc, halves[0].story_id),
        });
      }),
  );

  // [audiobooks:soundscape] audiobook tools. Each one calls the audiobook
  // HTTP API in-process; see ./audiobook.ts.
  const BOOK_SETTINGS_INPUT = {
    model_id: z.string().optional().describe("Default text-to-speech model for the book (mirli.list_models)."),
    narrator_voice_id: z.string().optional().describe("Narrator voice (mirli.list_voices)."),
    cast_mode: z
      .enum(["single", "multi"])
      .optional()
      .describe("single: the narrator reads everything. multi: characters get their own voices."),
  };

  mcp.registerTool(
    "mirli.create_audiobook",
    {
      title: meta["mirli.create_audiobook"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.create_audiobook"],
      description: meta["mirli.create_audiobook"].description,
      inputSchema: {
        title: z.string().min(1).max(300),
        author: z.string().max(300).optional(),
        narrator: z.string().max(300).optional().describe("Credited narrator name, for credits and metadata."),
        language: z.string().max(35).optional().describe("BCP-47, e.g. en. Default en."),
        ...BOOK_SETTINGS_INPUT,
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.create_audiobook", { ...args }, async () =>
        json(await audiobook.createAudiobook(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.import_manuscript",
    {
      title: meta["mirli.import_manuscript"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.import_manuscript"],
      description: meta["mirli.import_manuscript"].description,
      inputSchema: {
        path: z.string().optional().describe("Absolute path to an .epub, .pdf, .docx, .txt, .md or .html file."),
        text: z.string().max(5_000_000).optional().describe("The manuscript itself, instead of a file."),
        url: z.string().url().optional().describe("A web page to import instead of a file."),
        format: z
          .enum(["txt", "md", "html"])
          .optional()
          .describe("How to read `text`. Default plain text; Markdown headings become chapters."),
        title: z.string().max(300).optional().describe("Overrides the title found in the file."),
        author: z.string().max(300).optional().describe("Overrides the author found in the file."),
        ...BOOK_SETTINGS_INPUT,
      },
    },
    async (args, extra) =>
      await track(
        extra,
        "mirli.import_manuscript",
        { ...args, text: args.text ? `${args.text.length} chars` : undefined },
        async () => json(await audiobook.importManuscript(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.list_audiobooks",
    {
      title: meta["mirli.list_audiobooks"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.list_audiobooks"],
      description: meta["mirli.list_audiobooks"].description,
      inputSchema: {},
    },
    async (_args, extra) =>
      await track(extra, "mirli.list_audiobooks", {}, async () => json(await audiobook.listAudiobooks(getService()))),
  );

  mcp.registerTool(
    "mirli.get_audiobook",
    {
      title: meta["mirli.get_audiobook"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.get_audiobook"],
      description: meta["mirli.get_audiobook"].description,
      inputSchema: {
        book_id: z.string(),
        chapter_id: z.string().optional().describe("Include this chapter's paragraphs."),
        offset: z.number().int().min(0).default(0).describe("First paragraph to return."),
        limit: z.number().int().min(1).max(500).default(100).describe("How many paragraphs to return."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.get_audiobook", { ...args }, async () =>
        json(await audiobook.getAudiobook(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.set_character_voice",
    {
      title: meta["mirli.set_character_voice"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.set_character_voice"],
      description: meta["mirli.set_character_voice"].description,
      inputSchema: {
        book_id: z.string(),
        character: z.string().describe("A character's name, alias or id, or narrator."),
        voice_id: z.string().nullable().describe("A voice from mirli.list_voices, or null to clear it."),
        model_id: z
          .string()
          .nullable()
          .optional()
          .describe("Read this character on a model other than the book's. Usually leave it off: a voice has its own."),
        create: z.boolean().default(false).describe("Add the character if the book has none by that name."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.set_character_voice", { ...args }, async () =>
        json(await audiobook.setCharacterVoice(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.add_pronunciation",
    {
      title: meta["mirli.add_pronunciation"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.add_pronunciation"],
      description: meta["mirli.add_pronunciation"].description,
      inputSchema: {
        book_id: z.string().optional().describe("Omit for a rule all speech uses."),
        term: z.string().min(1).max(200).describe("The word or phrase as written."),
        replacement: z.string().min(1).max(500).describe("The respelling, or the phoneme string for ipa/cmu."),
        kind: z.enum(["alias", "ipa", "cmu"]).default("alias"),
        case_sensitive: z.boolean().default(false),
        whole_word: z.boolean().default(true),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.add_pronunciation", { ...args }, async () =>
        json(await audiobook.addPronunciation(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.render_audiobook",
    {
      title: meta["mirli.render_audiobook"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.render_audiobook"],
      description: meta["mirli.render_audiobook"].description,
      inputSchema: {
        book_id: z.string(),
        chapter_id: z.string().optional().describe("Voice only this chapter."),
        paragraph_ids: z.array(z.string()).optional().describe("Voice only these paragraphs."),
        overwrite: z
          .boolean()
          .default(false)
          .describe("Re-voice paragraphs that already have audio (never locked ones)."),
        wait: z.boolean().default(true).describe("Block until the run finishes. False returns the run at once."),
        timeout_s: z
          .number()
          .int()
          .min(10)
          .max(86400)
          .default(3600)
          .describe("Stop waiting after this long; the run goes on."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.render_audiobook", { ...args }, async () => {
        const progress = new ProgressReporter(extra);
        return json(await audiobook.renderAudiobook(getService(), args, (f, m) => progress.update(f, m)));
      }),
  );

  mcp.registerTool(
    "mirli.master_and_export_audiobook",
    {
      title: meta["mirli.master_and_export_audiobook"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.master_and_export_audiobook"],
      description: meta["mirli.master_and_export_audiobook"].description,
      inputSchema: {
        book_id: z.string(),
        format: z.enum(["mp3", "wav", "flac", "m4b"]).default("mp3"),
        layout: z
          .enum(["files", "single"])
          .optional()
          .describe("files: one file per chapter, zipped, ACX naming. single: one file. M4B is always single."),
        mastering: z.enum(["acx", "podcast", "none"]).default("acx"),
        bitrate_kbps: z.number().int().min(32).max(320).optional().describe("MP3 only. ACX wants 192."),
        chapter_ids: z.array(z.string()).optional().describe("Default: every included chapter."),
        include_cover: z.boolean().default(true),
        include_transcripts: z.boolean().default(false).describe("Also write SRT/VTT captions and read-along JSON."),
        include_beds: z
          .boolean()
          .optional()
          .describe("Mix music and SFX beds in. Default on, off when a retail sample is exported."),
        timeout_s: z.number().int().min(10).max(86400).default(3600),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.master_and_export_audiobook", { ...args }, async () => {
        const progress = new ProgressReporter(extra);
        return json(await audiobook.masterAndExport(getService(), args, (f, m) => progress.update(f, m)));
      }),
  );

  mcp.registerTool(
    "mirli.add_bed",
    {
      title: meta["mirli.add_bed"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.add_bed"],
      description: meta["mirli.add_bed"].description,
      inputSchema: {
        book_id: z.string(),
        chapter_id: z.string(),
        kind: z.enum(["music", "ambience", "sfx"]).default("music"),
        sound_id: z.string().optional().describe("A library sound. Give this or `prompt`."),
        prompt: z.string().max(2000).optional().describe("Generate the bed from this description instead."),
        model: z
          .string()
          .optional()
          .describe("Generation model for `prompt`. Default: an installed music or SFX model."),
        duration_s: z.number().gt(0).max(300).optional().describe("Length to generate; looping covers the rest."),
        gain_db: z
          .number()
          .min(-40)
          .max(24)
          .optional()
          .describe("Bed level. Default -18 music, -24 ambience, -6 sfx."),
        mode: z
          .enum(["full", "intro", "outro", "intro_outro"])
          .optional()
          .describe("Where a music or ambience bed plays. Default the whole chapter."),
        intro_s: z.number().min(0.5).max(600).optional().describe("Length of the intro and outro pieces."),
        loop: z.boolean().optional().describe("Repeat to fill. Default on for music and ambience."),
        fade_in_s: z.number().min(0).max(60).optional(),
        fade_out_s: z.number().min(0).max(60).optional(),
        paragraph_id: z.string().optional().describe("SFX: the paragraph it plays at (mirli.get_audiobook)."),
        offset_s: z.number().min(-600).max(600).optional().describe("SFX: seconds after the paragraph starts."),
        duck_db: z
          .number()
          .min(0)
          .max(40)
          .optional()
          .describe("How far the bed dips under narration; 0 turns ducking off."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.add_bed", { ...args }, async () => {
        const progress = new ProgressReporter(extra);
        return json(await audiobook.addBed(getService(), args, (f, m) => progress.update(f, m)));
      }),
  );

  /* ---------------------------------------------- paragraphs and chapters */

  mcp.registerTool(
    "mirli.edit_paragraph",
    {
      title: meta["mirli.edit_paragraph"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.edit_paragraph"],
      description: meta["mirli.edit_paragraph"].description,
      inputSchema: {
        book_id: z.string(),
        paragraph_id: z.string().describe("From mirli.get_audiobook with a chapter_id."),
        text: z.string().max(20000).optional().describe("The whole new text of the paragraph."),
        character: z
          .string()
          .nullable()
          .optional()
          .describe("Who reads it: a character's name, alias or id, or narrator."),
        locked: z.boolean().optional(),
        is_heading: z.boolean().optional(),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.edit_paragraph", { ...args }, async () =>
        json(await audiobook.editParagraph(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.cast_paragraphs",
    {
      title: meta["mirli.cast_paragraphs"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.cast_paragraphs"],
      description: meta["mirli.cast_paragraphs"].description,
      inputSchema: {
        book_id: z.string(),
        paragraph_ids: z.array(z.string()).min(1).max(5000),
        character: z.string().nullable().describe("A character's name, alias or id, or narrator."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.cast_paragraphs", { ...args }, async () =>
        json(await audiobook.castParagraphs(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.lock_paragraphs",
    {
      title: meta["mirli.lock_paragraphs"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.lock_paragraphs"],
      description: meta["mirli.lock_paragraphs"].description,
      inputSchema: {
        book_id: z.string(),
        paragraph_ids: z.array(z.string()).min(1).max(5000),
        locked: z.boolean().default(true).describe("False unlocks."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.lock_paragraphs", { ...args }, async () =>
        json(await audiobook.lockParagraphs(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.split_paragraph",
    {
      title: meta["mirli.split_paragraph"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.split_paragraph"],
      description: meta["mirli.split_paragraph"].description,
      inputSchema: {
        book_id: z.string(),
        paragraph_id: z.string(),
        before: z.string().min(1).max(2000).optional().describe("Text that starts the new, second paragraph."),
        at: z.number().int().min(1).optional().describe("Or: the character offset to split at."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.split_paragraph", { ...args }, async () =>
        json(await audiobook.splitParagraph(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.merge_paragraphs",
    {
      title: meta["mirli.merge_paragraphs"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.merge_paragraphs"],
      description: meta["mirli.merge_paragraphs"].description,
      inputSchema: {
        book_id: z.string(),
        paragraph_id: z.string().describe("The first of the two; the next one joins it."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.merge_paragraphs", { ...args }, async () =>
        json(await audiobook.mergeParagraphs(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.find_replace",
    {
      title: meta["mirli.find_replace"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.find_replace"],
      description: meta["mirli.find_replace"].description,
      inputSchema: {
        book_id: z.string(),
        find: z.string().min(1).max(1000),
        replace: z.string().max(1000).describe("What to put in its place; empty removes it."),
        chapter_ids: z.array(z.string()).optional().describe("Only these chapters. Default: the whole book."),
        case_sensitive: z.boolean().optional(),
        whole_word: z.boolean().optional(),
        dry_run: z.boolean().optional().describe("Count the matches without changing anything."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.find_replace", { ...args }, async () =>
        json(await audiobook.findReplace(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.add_chapter",
    {
      title: meta["mirli.add_chapter"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.add_chapter"],
      description: meta["mirli.add_chapter"].description,
      inputSchema: {
        book_id: z.string(),
        title: z.string().min(1).max(300),
        text: z.string().max(2_000_000).optional().describe("Its text; split into paragraphs."),
        position: z.number().int().min(0).optional().describe("Where it goes, 0 first. Default: the end."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.add_chapter", { title: args.title, position: args.position }, async () =>
        json(await audiobook.addChapter(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.edit_chapter",
    {
      title: meta["mirli.edit_chapter"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.edit_chapter"],
      description: meta["mirli.edit_chapter"].description,
      inputSchema: {
        book_id: z.string(),
        chapter_id: z.string(),
        title: z.string().trim().min(1).max(300).optional(),
        kind: z
          .enum(CHAPTER_KINDS as [ChapterKind, ...ChapterKind[]])
          .optional()
          .describe("What it is: a chapter, front or back matter, credits, or the retail sample."),
        included: z.boolean().optional().describe("False leaves it out of render and export."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.edit_chapter", { ...args }, async () =>
        json(await audiobook.editChapter(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.move_chapter",
    {
      title: meta["mirli.move_chapter"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.move_chapter"],
      description: meta["mirli.move_chapter"].description,
      inputSchema: {
        book_id: z.string(),
        chapter_id: z.string(),
        position: z.number().int().min(0).describe("0 is first."),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.move_chapter", { ...args }, async () =>
        json(await audiobook.moveChapter(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.delete_audiobook",
    {
      title: meta["mirli.delete_audiobook"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.delete_audiobook"],
      description: meta["mirli.delete_audiobook"].description,
      inputSchema: { book_id: z.string() },
    },
    async ({ book_id }, extra) =>
      await track(extra, "mirli.delete_audiobook", { book_id }, async () => {
        const svc = getService();
        const title = (await audiobook.getAudiobook(svc, { book_id })).title;
        if (!(await trashItem(svc, "book", book_id))) throw new Error(`No audiobook with id ${book_id}`);
        return json({
          trashed: book_id,
          title,
          note: "In the trash for 30 days. mirli.restore_from_trash with kind book brings it back.",
        });
      }),
  );

  mcp.registerTool(
    "mirli.list_trash",
    {
      title: meta["mirli.list_trash"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.list_trash"],
      description: meta["mirli.list_trash"].description,
      inputSchema: {},
    },
    async (_args, extra) =>
      await track(extra, "mirli.list_trash", {}, async () => json({ days: TRASH_DAYS, items: listTrash(getService()) })),
  );

  mcp.registerTool(
    "mirli.restore_from_trash",
    {
      title: meta["mirli.restore_from_trash"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.restore_from_trash"],
      description: meta["mirli.restore_from_trash"].description,
      inputSchema: {
        kind: z.enum(["sound", "session", "book"]),
        id: z.string().describe("From mirli.list_trash, or the id that was deleted."),
      },
    },
    async ({ kind, id }, extra) =>
      await track(extra, "mirli.restore_from_trash", { kind, id }, async () => {
        if (!restoreItem(getService(), kind, id)) throw new Error(`No ${kind} ${id} in the trash.`);
        return json({ restored: id, kind });
      }),
  );

  mcp.registerTool(
    "mirli.delete_chapter",
    {
      title: meta["mirli.delete_chapter"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.delete_chapter"],
      description: meta["mirli.delete_chapter"].description,
      inputSchema: {
        book_id: z.string(),
        chapter_id: z.string(),
      },
    },
    async (args, extra) =>
      await track(extra, "mirli.delete_chapter", { ...args }, async () =>
        json(await audiobook.deleteChapter(getService(), args)),
      ),
  );

  mcp.registerTool(
    "mirli.studio_context",
    {
      title: meta["mirli.studio_context"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.studio_context"],
      description: meta["mirli.studio_context"].description,
      inputSchema: {
        story_id: z
          .string()
          .optional()
          .describe("Which studio. Omit when only one is open."),
      },
    },
    async ({ story_id }, extra) =>
      await track(extra, "mirli.studio_context", { story_id }, async () => {
        const svc = getService();
        const id = resolveStudio(svc, story_id);
        const ctx = await liveContext(svc, id);
        return json({
          story_id: id,
          title: svc.getStory(id)?.title ?? null,
          ...ctx,
          ...pictureView(svc, id),
          open_in_studio: studioUrl(svc, id),
        });
      }),
  );

  mcp.registerTool(
    "mirli.studio_apply",
    {
      title: meta["mirli.studio_apply"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.studio_apply"],
      description: meta["mirli.studio_apply"].description,
      inputSchema: {
        story_id: z
          .string()
          .optional()
          .describe("Which studio. Omit when only one is open."),
        actions: z
          .array(z.record(z.string(), z.unknown()))
          .min(1)
          .max(50)
          .describe("The edits, in order. See the description for each action's shape."),
        summary: z
          .string()
          .max(200)
          .optional()
          .describe("One line for the studio's toast and history, in the user's terms."),
        allow_delete: z
          .boolean()
          .default(false)
          .describe("Let delete_clip actions run. Ask the user first."),
      },
    },
    async ({ story_id, actions, summary, allow_delete }, extra) =>
      await track(
        extra,
        "mirli.studio_apply",
        { story_id, actions: actions.length, allow_delete },
        async () => {
          const svc = getService();
          const id = resolveStudio(svc, story_id);
          const outcome = await applyToStudio(svc, id, actions, {
            summary,
            allowDelete: allow_delete,
          });
          const notes: string[] = [];
          if (outcome.dropped) {
            notes.push(
              `${outcome.dropped} action(s) referred to nothing in the studio or were ` +
                "malformed, and were dropped. Read mirli.studio_context for the real ids.",
            );
          }
          if (outcome.held_deletes) {
            notes.push(
              `${outcome.held_deletes} delete(s) were held. Confirm with the user, then ` +
                "send them again with allow_delete: true.",
            );
          }
          if (outcome.applied.some((a) => a.type === "generate_clip" || a.type === "speak_lines")) {
            notes.push(
              "Generating and reading run in the background in the studio; the clips " +
                "fill in as they finish. Read mirli.studio_context again to see them.",
            );
          }
          return json({
            story_id: id,
            applied: outcome.applied.length,
            actions: outcome.applied,
            dropped: outcome.dropped,
            held_deletes: outcome.held_deletes,
            notes,
            open_in_studio: studioUrl(svc, id),
          });
        },
      ),
  );

  mcp.registerTool(
    "mirli.search_docs",
    {
      title: meta["mirli.search_docs"].title ?? undefined,
      annotations: TOOL_ANNOTATIONS["mirli.search_docs"],
      description: meta["mirli.search_docs"].description,
      inputSchema: {
        query: z.string().min(1).max(500).describe("The question, in plain words."),
        limit: z.number().int().min(1).max(8).default(4),
      },
    },
    async ({ query, limit }, extra) =>
      await track(extra, "mirli.search_docs", { query, limit }, () => {
        const sections = findSections(query, limit);
        return json({
          sections: sections.map((s) => ({
            source: s.source,
            heading: s.heading,
            text: s.body.length > 4000 ? `${s.body.slice(0, 4000)}…` : s.body,
          })),
          ...(sections.length
            ? {}
            : { note: "Nothing in the documentation matched. Try other words." }),
        });
      }),
  );

  aliasLegacyToolNames(mcp);
  return mcp;
}

/** Kept for callers/tests that want the configured exception list on its own:
 *  MIRLI_ALLOWED_HOSTS, parsed the same way as everywhere else (origins.ts). */
export function allowedHosts(): string[] {
  return allowedHostEntries();
}

/**
 * Is this `Host` header a loopback address (any port), or listed in
 * MIRLI_ALLOWED_HOSTS (a bare `host` on any port, `host:port` on that port)?
 *
 * The SDK's own `allowedHosts` option only does exact-string `.includes()`
 * matching — there is no wildcard port support — so "127.0.0.1:*" silently
 * never matches a real "127.0.0.1:17494" header and every request gets
 * rejected. Loopback-with-any-port is exactly what a local server needs to
 * accept, so that check is done here instead and the SDK's own
 * allowedHosts/allowedOrigins/enableDnsRebindingProtection options are left
 * off (this replaces them, it does not add to them).
 */
function isHostAllowed(hostHeader: string | undefined): boolean {
  if (!hostHeader) return false;
  if (/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(hostHeader)) return true;
  return isListedHost(hostHeader);
}

/**
 * Same idea for `Origin`, which carries a scheme the Host header doesn't —
 * but stricter than "any loopback port": the same trusted set CORS uses (see
 * `origins.ts`), compared on the parsed host rather than a string suffix, so
 * `http://evil-example.com` no longer passes for an allowed `example.com`.
 */
export function isOriginAllowed(
  originHeader: string | undefined,
  hostHeader?: string,
): boolean {
  if (!originHeader) return true; // no Origin header: not a browser request
  return isTrustedOrigin(originHeader, hostHeader);
}

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function rejectInsecureRequest(
  res: ServerResponse,
  kind: "Host" | "Origin",
  value: string | undefined,
): void {
  res.writeHead(403, { "content-type": "application/json" });
  res.end(
    JSON.stringify({
      jsonrpc: "2.0",
      error: { code: -32000, message: `Invalid ${kind} header: ${value}` },
      id: null,
    }),
  );
}

/** A session with no request in flight for this long is closed. */
export const MCP_SESSION_IDLE_MS = 30 * 60 * 1000;
const MCP_SWEEP_INTERVAL_MS = 60 * 1000;

interface McpSession {
  server: McpServer;
  transport: StreamableHTTPServerTransport;
  /** When a request for this session last started or finished. */
  lastSeen: number;
  /** Requests still open, including a long-lived GET event stream. */
  inFlight: number;
}

/**
 * One streamable-HTTP endpoint: a session map plus the three verbs the spec
 * uses. Each MCP session gets its own `McpServer` because the SDK binds a
 * server to exactly one transport.
 *
 * Sessions end with a DELETE when the client is polite. Plenty aren't — an
 * agent that crashes, a window closed mid-task — and each abandoned session
 * holds a server, a transport and its listeners for the life of the process.
 * So a periodic sweep closes any session that has had nothing in flight for
 * `MCP_SESSION_IDLE_MS`. A client that comes back after that gets the
 * spec's "no valid session" answer and re-initializes, which every client
 * already handles for a server restart.
 */
export class McpEndpoint {
  private readonly sessions = new Map<string, McpSession>();
  private readonly getService: () => MirliService;
  private readonly idleMs: number;
  private readonly sweeper: NodeJS.Timeout;

  constructor(getService: () => MirliService, idleMs: number = MCP_SESSION_IDLE_MS) {
    this.getService = getService;
    this.idleMs = idleMs;
    this.sweeper = setInterval(
      () => void this.sweep(),
      Math.min(MCP_SWEEP_INTERVAL_MS, idleMs),
    );
    this.sweeper.unref();
  }

  /** Close every session idle past the TTL. Public for tests. */
  async sweep(now: number = Date.now()): Promise<number> {
    const stale = [...this.sessions.entries()].filter(
      ([, s]) => s.inFlight === 0 && now - s.lastSeen >= this.idleMs,
    );
    for (const [id, session] of stale) {
      this.sessions.delete(id);
      await session.transport.close().catch(() => undefined);
    }
    return stale.length;
  }

  /** Number of open sessions, for tests and diagnostics. */
  get sessionCount(): number {
    return this.sessions.size;
  }

  /** Count a request against its session until the response closes, so a
   *  session streaming a long generation is never swept mid-call. */
  private touch(session: McpSession, res: ServerResponse): void {
    session.lastSeen = Date.now();
    session.inFlight += 1;
    res.once("close", () => {
      session.inFlight = Math.max(0, session.inFlight - 1);
      session.lastSeen = Date.now();
    });
  }

  /** Handle POST/GET/DELETE on /mcp with Node's raw req/res. */
  async handle(req: IncomingMessage, res: ServerResponse, body?: unknown): Promise<void> {
    // Applies to every request, session or not — an established session is
    // exactly what DNS rebinding targets, so re-checking only on init would
    // defeat the point.
    const hostHeader = firstHeader(req.headers.host);
    if (!isHostAllowed(hostHeader)) {
      rejectInsecureRequest(res, "Host", hostHeader);
      return;
    }
    const originHeader = firstHeader(req.headers.origin);
    if (!isOriginAllowed(originHeader, hostHeader)) {
      rejectInsecureRequest(res, "Origin", originHeader);
      return;
    }

    const header = req.headers["mcp-session-id"];
    const sessionId = Array.isArray(header) ? header[0] : header;
    const existing = sessionId ? this.sessions.get(sessionId) : undefined;

    if (existing) {
      this.touch(existing, res);
      await existing.transport.handleRequest(req, res, body);
      return;
    }
    if (req.method !== "POST" || !isInitializeRequest(body)) {
      res.writeHead(400, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          jsonrpc: "2.0",
          error: { code: -32000, message: "Bad Request: no valid session ID provided" },
          id: null,
        }),
      );
      return;
    }

    // Host/Origin are already validated above, so the SDK's own (broken —
    // see isHostAllowed's doc comment) allowedHosts/allowedOrigins/
    // enableDnsRebindingProtection options are deliberately left unset here.
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      onsessioninitialized: (id: string) => {
        const session: McpSession = { server, transport, lastSeen: Date.now(), inFlight: 0 };
        this.sessions.set(id, session);
        this.touch(session, res);
      },
    });
    const server = buildMcp(this.getService);
    transport.onclose = () => {
      if (transport.sessionId) this.sessions.delete(transport.sessionId);
    };
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  }

  async close(): Promise<void> {
    clearInterval(this.sweeper);
    for (const { transport } of this.sessions.values()) {
      await transport.close().catch(() => undefined);
    }
    this.sessions.clear();
  }
}

/**
 * Mount the MCP endpoint at exactly "/mcp".
 *
 * Registered on both "/mcp" and "/mcp/" so neither form redirects: a 307 on a
 * POST is exactly the case some clients get wrong. `reply.hijack()` hands the
 * raw socket to the transport, which streams SSE itself.
 */
export function mountMcp(
  app: {
    route(opts: {
      method: string[];
      url: string;
      handler: (req: FastifyLikeRequest, reply: FastifyLikeReply) => Promise<void>;
    }): unknown;
  },
  getService: () => MirliService,
): McpEndpoint {
  const endpoint = new McpEndpoint(getService);
  for (const url of ["/mcp", "/mcp/"]) {
    app.route({
      method: ["POST", "GET", "DELETE"],
      url,
      handler: async (req, reply) => {
        reply.hijack();
        await endpoint.handle(req.raw, reply.raw, req.body);
      },
    });
  }
  return endpoint;
}

/** The slice of Fastify's request/reply this module uses, kept structural so
 *  the HTTP layer isn't forced to hand over a full FastifyInstance type. */
interface FastifyLikeRequest {
  raw: IncomingMessage;
  body?: unknown;
}
interface FastifyLikeReply {
  hijack(): void;
  raw: ServerResponse;
}
