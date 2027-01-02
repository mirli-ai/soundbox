/**
 * Content model for the MCP tool surface: one entry per tool an agent sees
 * once it connects, grouped the way a person meets them.
 *
 * Derived from `server/src/mcp/server.ts` — its exported `MCP_TOOLS` table for
 * names and titles, and the zod `inputSchema` on each `registerTool` call for
 * argument names, types and required-ness. **The server is ground truth.** If
 * this file and that one disagree, this file is wrong.
 *
 * That is not hypothetical. This documentation described five tools long after
 * the server had grown to twenty, and cited `backend/src/soundbox/mcp_server.py`
 * — a Python module that no longer exists. Anyone reading it concluded Mirli
 * could generate sounds and nothing else: no speech, no stories, no timeline.
 * The whole voice and arrangement half of the product was invisible. Hence the
 * split into a content module: the reference page and the marketing page now
 * read the same list, so a tool can only go missing from both at once.
 *
 * `blurb` is written for a reader deciding whether to reach for a tool, not
 * copied from the server's `description` — that one is written for the model
 * choosing at call time and is longer and more cautionary than a docs page
 * wants. `args` is a chosen subset: the arguments a caller actually has to
 * think about, not every optional field.
 */

export type McpToolGroup = "sounds" | "voices" | "stories" | "arrangement" | "studio" | "audiobooks";

export interface McpToolArg {
  name: string;
  type: string;
  required?: boolean;
  note?: string;
}

export interface McpToolDoc {
  /** Wire name, e.g. "mirli.generate". */
  name: string;
  /** Title from the server's MCP_TOOLS table. */
  title: string;
  /** One sentence: what an agent reaches for it for. Written, not copied. */
  blurb: string;
  group: McpToolGroup;
  args: McpToolArg[];
  /** Blocks for a long time (actually renders audio). */
  slow?: boolean;
  /** Deletes something: to the trash, or for good. */
  destructive?: boolean;
}

export const MCP_TOOL_GROUPS: { id: McpToolGroup; title: string; intro: string }[] = [
  {
    id: "sounds",
    title: "Sounds",
    intro:
      "Make a sound effect and find it again. Every sound-shaped result carries an absolute path to a WAV on this machine, so the agent can use its ordinary file tools from there.",
  },
  {
    id: "voices",
    title: "Voices",
    intro:
      "Spoken words take a separate path: mirli.generate will not say them. speak is the one-off read. Put anything you want to keep and rework in a story.",
  },
  {
    id: "stories",
    title: "Stories",
    intro:
      "A story is a script that persists. Each line has a position in time, can be re-read on its own, and persists after the conversation that made it.",
  },
  {
    id: "arrangement",
    title: "Arrangement",
    intro:
      "The timeline underneath a story: which lane a clip is on, how loud it is, and what the studio shows when you open it.",
  },
  {
    id: "studio",
    title: "The open studio",
    intro:
      "The studio as the person sees it right now: the playhead, the selection, the panels. Edits go through the studio's own controls, so each one is on their undo stack. Needs a studio open in the app.",
  },
  {
    id: "audiobooks",
    title: "Audiobooks",
    intro:
      "A book is chapters, and each chapter is a story. Import a manuscript, tidy its text and chapters, cast it, fix pronunciations, voice it, lay music under it, then master and export it, all from an agent. A deleted book goes to the trash.",
  },
];

export const MCP_TOOLS: McpToolDoc[] = [
  /* ------------------------------------------------------------- sounds */
  {
    name: "mirli.generate",
    title: "Generate a sound effect",
    blurb:
      "Renders one or more sounds from a text description and saves them to the library. Blocks until the audio is on disk.",
    group: "sounds",
    slow: true,
    args: [
      {
        name: "prompt",
        type: "string",
        required: true,
        note: "Material, action and space, e.g. “glass bottle shattering on tile, small reverberant room”. For a lyrics-conditioned model this sets genre and instrumentation instead.",
      },
      { name: "duration_s", type: "number", note: "0.5–300, default 5. A value above the model's own maximum is refused, except for an extend, which runs in windowed passes." },
      { name: "model", type: "string", note: "Defaults to whichever model is already loaded." },
      { name: "negative_prompt", type: "string", note: "Ignored by models that lack it." },
      { name: "seed", type: "integer", note: "For reproducibility." },
      { name: "variations", type: "integer", note: "1–4 variations of the same idea, default 1." },
      { name: "loop", type: "boolean", note: "Make a seamless loop: rain, wind, room tone. Needs duration_s of at least 2." },
      { name: "fit", type: '"start" | "end"', note: "Exactly duration_s long, for a known stretch of a video: from the first sound, or with the music's ending at the end." },
      { name: "tags", type: "string[]", note: "Library tags." },
      {
        name: "lyrics",
        type: "string",
        note: "Words for a lyrics-conditioned music model to sing. Ignored elsewhere; check supports.lyrics first.",
      },
      {
        name: "source_sound_id",
        type: "string",
        note: "Edit an existing sound instead of rendering from scratch. Pair with edit.",
      },
      {
        name: "edit",
        type: '"extend" | "cover" | "repaint"',
        note: "What to do with source_sound_id. The model must declare supports.<edit>.",
      },
    ],
  },
  {
    name: "mirli.enhance_prompt",
    title: "Rewrite a prompt for a sound model",
    blurb:
      "Turns a vague prompt (“scary sound”) into a concrete one, optionally several. Requires the local prompt assistant to be enabled; if it is off, the tool says so.",
    group: "sounds",
    args: [
      { name: "prompt", type: "string", required: true, note: "The prompt to rewrite." },
      { name: "n", type: "integer", note: "1–5 distinct variations, default 1." },
      { name: "category", type: '"sfx" | "music"', note: "Which kind of model this is for. Defaults to sfx." },
      {
        name: "lyrics",
        type: "boolean",
        note: "True if the prompt sets genre and instrumentation for a lyrics-conditioned model.",
      },
      {
        name: "model",
        type: "string",
        note: "The id you intend to generate with, so the rewrite follows that model's own prompting conventions.",
      },
    ],
  },
  {
    name: "mirli.list_models",
    title: "List sound models",
    blurb:
      "Available models with status, licence and what each one supports: lyrics, a negative prompt, a seed, and the extend, cover and repaint edits. Also lists each speech model's delivery options. A misspelled option is ignored silently, with no error.",
    group: "sounds",
    args: [],
  },
  {
    name: "mirli.list_sounds",
    title: "Search the sound library",
    blurb: "Search what has already been made. Call it before generating; the sound may already exist.",
    group: "sounds",
    args: [
      { name: "q", type: "string", note: "Text to match in prompt or name." },
      { name: "tag", type: "string" },
      { name: "voice_id", type: "string", note: "Only what this saved voice has said." },
      { name: "limit", type: "integer", note: "1–100, default 20." },
    ],
  },
  {
    name: "mirli.get_sound",
    title: "Get one sound",
    blurb: "Fetch a single sound by id, including its absolute file path.",
    group: "sounds",
    args: [{ name: "sound_id", type: "string", required: true }],
  },
  {
    name: "mirli.find_similar_sounds",
    title: "Find similar sounds",
    blurb: "The sounds in your library most like one of them, nearest first. It compares the audio itself and needs no model.",
    group: "sounds",
    args: [
      { name: "sound_id", type: "string", required: true },
      { name: "limit", type: "number", note: "1 to 100. Default 10." },
      { name: "related", type: "boolean", note: "Also list its own versions. Default false." },
    ],
  },
  {
    name: "mirli.separate",
    title: "Split a sound into stems",
    blurb:
      "Splits a sound into vocals, drums, bass and other, each saved as its own sound with its own path. You can keep some and merge the rest back into one sound: the original minus the stems you kept.",
    group: "sounds",
    slow: true,
    args: [
      { name: "sound_id", type: "string", required: true },
      { name: "model", type: "string", note: 'Separation model id. Omit for whichever `task: "sep"` model is installed.' },
      { name: "stems", type: "string[]", note: 'Which stems to keep, e.g. ["vocals"]. Omit for all.' },
      {
        name: "rest",
        type: '"discard" | "merge"',
        note: 'What happens to the stems not named: thrown away, or summed into one "rest" sound.',
      },
    ],
  },
  {
    name: "mirli.master",
    title: "Master a song",
    blurb:
      "Masters a song or mix from a character and a loudness level, saved as a new sound with its integrated loudness, true peak and loudness range. The true peak never goes above -1 dBTP.",
    group: "sounds",
    slow: true,
    args: [
      { name: "sound_id", type: "string", required: true },
      { name: "character", type: '"warm" | "balanced" | "bright"', note: "Default balanced." },
      { name: "loudness", type: '"low" | "medium" | "high"', note: "−16, −14 or −11 LUFS. Default medium." },
    ],
  },
  {
    name: "mirli.clean_speech",
    title: "Clean up a speech recording",
    blurb:
      "Takes background noise, mains hum and room echo out of a recording of speech, saved as a new sound. The first time noise is removed, an 11 MB model is downloaded.",
    group: "sounds",
    slow: true,
    args: [
      { name: "sound_id", type: "string", required: true },
      { name: "noise", type: "boolean", note: "Background noise. Default true." },
      { name: "hum", type: "boolean", note: "50 or 60 Hz mains hum. Default true." },
      { name: "echo", type: "boolean", note: "The echo of the room. Default false." },
    ],
  },
  {
    name: "mirli.repair_sound",
    title: "Repair clipping and clicks",
    blurb:
      "Rebuilds clipped peaks and removes clicks without generating the sound again. The repaired version is checked and saved as a new sound beside the original.",
    group: "sounds",
    args: [
      { name: "sound_id", type: "string", required: true },
      { name: "op", type: '"repair" | "declip" | "declick"', note: "Which repair to run. Default repair, which is both." },
    ],
  },
  {
    name: "mirli.make_variants",
    title: "Make variations of a sound",
    blurb:
      "Copies of a sound with small random changes of pitch, level and tone, made without a model. Each is a new sound, and they go into a variation set with the original.",
    group: "sounds",
    args: [
      { name: "sound_id", type: "string", required: true, note: "Up to 60 seconds long." },
      { name: "count", type: "number", note: "1 to 16. Default 4." },
      { name: "pitch_semitones", type: "number", note: "The most each may move, up or down. Default 1." },
      { name: "volume_db", type: "number", note: "The most each may move, up or down. Default 2." },
      { name: "tone_db", type: "number", note: "Brighter or darker by up to this much. Default 3." },
      { name: "seed", type: "number", note: "The same seed makes the same variations." },
      { name: "set_id", type: "string", note: "Add them to this set rather than a new one." },
    ],
  },
  {
    name: "mirli.list_variation_sets",
    title: "List variation sets",
    blurb: "Groups of variations that a game plays at random, each with its sounds in order and how it plays.",
    group: "sounds",
    args: [],
  },
  {
    name: "mirli.save_variation_set",
    title: "Save a variation set",
    blurb: "Groups library sounds into a new set, or changes a set you name. Only what you send changes.",
    group: "sounds",
    args: [
      { name: "set_id", type: "string", note: "The set to change. Omit for a new one, which needs a name." },
      { name: "name", type: "string" },
      { name: "sound_ids", type: "string[]", note: "Every sound in the set, in order." },
      { name: "mode", type: '"shuffle" | "random" | "sequence"', note: "shuffle never repeats one twice in a row. The default." },
      { name: "pitch_semitones", type: "number", note: "Random pitch on each play. Default 0." },
      { name: "volume_db", type: "number", note: "Random volume on each play. Default 0." },
    ],
  },
  {
    name: "mirli.delete_sound",
    title: "Delete a sound",
    blurb: "Moves a sound to the trash. It leaves the library and is deleted for good after 30 days unless restored.",
    group: "sounds",
    destructive: true,
    args: [{ name: "sound_id", type: "string", required: true }],
  },
  {
    name: "mirli.list_export_presets",
    title: "List export presets",
    blurb: "The file formats export_sounds can write: Godot, Unity, Unreal, web and mobile, plus your own presets.",
    group: "sounds",
    args: [],
  },
  {
    name: "mirli.batch_sounds",
    title: "Change many sounds at once",
    blurb:
      "Repairs, trims, levels, converts or splits many library sounds, or the audio files in a folder, in one job. Reports each file, and the originals stay as they are.",
    group: "sounds",
    args: [
      { name: "sound_ids", type: "string[]", note: "Required without folder." },
      { name: "folder", type: "string", note: "Absolute path. Folders inside it are not read." },
      { name: "repair", type: "boolean", note: "Clicks and clipped peaks." },
      { name: "trim", type: "boolean", note: "Silence at the start and end." },
      { name: "loudness_lufs", type: "number", note: "-40 to -5." },
      { name: "split", type: "boolean", note: "Into stems. Not with the three above." },
      { name: "stems", type: "string[]", note: "With split: which to keep." },
      { name: "preset", type: "string", note: "Write files with this export preset, rather than new library sounds." },
    ],
  },
  {
    name: "mirli.export_sounds",
    title: "Export sounds with a preset",
    blurb:
      "Converts library sounds to a preset's format and writes them to one folder, with a JSON manifest of names and lengths. OGG, Opus and MP3 need ffmpeg.",
    group: "sounds",
    args: [
      { name: "sound_ids", type: "string[]", note: "Required without set_id." },
      { name: "set_id", type: "string", note: "Export this variation set." },
      { name: "engine", type: '"godot" | "unity" | "unreal"', note: "With set_id: also write a file that plays it at random. Default: the preset's own." },
      { name: "preset", type: "string", required: true, note: "A preset's id, such as godot." },
    ],
  },
  {
    name: "mirli.list_trash",
    title: "List the trash",
    blurb:
      "The sounds, sessions and audiobooks in the trash, newest first, each with when it was deleted and when it will be deleted for good.",
    group: "sounds",
    args: [],
  },
  {
    name: "mirli.restore_from_trash",
    title: "Restore from the trash",
    blurb:
      "Brings a sound, session or audiobook back as it was. A session returns with its sounds, a book with its chapters and audio.",
    group: "sounds",
    args: [
      { name: "kind", type: '"sound" | "session" | "book"', required: true },
      { name: "id", type: "string", required: true, note: "From mirli.list_trash, or the id that was deleted." },
    ],
  },

  /* ------------------------------------------------------------- voices */
  {
    name: "mirli.list_voices",
    title: "List saved voices",
    blurb:
      "The voices a script can be read in. Call it before writing one, so lines can be cast to real voice ids.",
    group: "voices",
    args: [
      { name: "gender", type: "string", note: "female, male or neutral." },
      { name: "age", type: "string", note: "child, teen, young_adult, middle_aged or senior." },
      { name: "accent", type: "string", note: "Such as British. Case is ignored." },
      { name: "language", type: "string", note: "A language code, such as en." },
      { name: "use_case", type: "string", note: "Such as narration, characters or assistant." },
      { name: "tag", type: "string", note: "One free tag." },
    ],
  },
  {
    name: "mirli.design_voice",
    title: "Design a voice from a description",
    blurb:
      "Makes a few takes of one line in a voice that fits the description, then saves the one you pick as a voice any line can be cast to. Unsaved takes are deleted after an hour.",
    group: "voices",
    slow: true,
    args: [
      { name: "description", type: "string", note: "The voice in words: age, gender, pitch, pace, tone. Makes takes." },
      { name: "text", type: "string", note: "What the takes say. Omit for the model's own sample line." },
      { name: "model", type: "string", note: "A model with voice_design in list_models. Omit for a ready one." },
      { name: "count", type: "integer", note: "1–5 takes, default 3." },
      { name: "seed", type: "integer", note: "The first take's seed; the others count up." },
      { name: "take_id", type: "string", note: "Saves this take from an earlier call. Needs name." },
      { name: "name", type: "string", note: "The saved voice's name." },
      { name: "model_id", type: "string", note: "With take_id: the model the voice speaks through." },
    ],
  },
  {
    name: "mirli.speak",
    title: "Speak a line or a dialogue",
    blurb:
      "Reads text aloud in a saved voice and saves it to the library. Pass one line, or several with different voices. Blocks until the audio is on disk.",
    group: "voices",
    slow: true,
    args: [
      {
        name: "lines",
        type: "{ text, voice_id?, speaker? }[]",
        required: true,
        note: "1–200. Several lines with different voice_ids is a dialogue.",
      },
      {
        name: "model",
        type: "string",
        note: "A text-to-speech model id for every line. Omit it and each line is read on its voice's own model, or a ready one when the voice has none.",
      },
      { name: "gap_s", type: "number", note: "Silence between lines, 0–5. Default 0.4." },
      { name: "name", type: "string", note: "What the resulting sound is called in the library." },
      {
        name: "delivery",
        type: "Record<string, string>",
        note: "How to read it, by this model's own option names. A pause or a laugh inside the line is a tag in the text, such as [pause 1s] or [laugh]; list_models says which each model performs.",
      },
    ],
  },

  /* ------------------------------------------------------------ stories */
  {
    name: "mirli.create_story",
    title: "Start a story",
    blurb: "Creates the empty script everything else in this group operates on.",
    group: "stories",
    args: [
      { name: "title", type: "string", note: "What this story is." },
      {
        name: "delivery",
        type: "Record<string, string>",
        note: "How every line is read unless it overrides it. Set delivery here in most cases.",
      },
    ],
  },
  {
    name: "mirli.list_stories",
    title: "List stories",
    blurb: "Existing stories, most recently worked on first.",
    group: "stories",
    args: [{ name: "limit", type: "integer", note: "1–200, default 20." }],
  },
  {
    name: "mirli.get_story",
    title: "Read a story",
    blurb:
      "Returns the whole script line by line: text, voice, timing, and whether each line has been voiced yet. Use it to inspect what the agent built.",
    group: "stories",
    args: [{ name: "story_id", type: "string", required: true }],
  },
  {
    name: "mirli.add_lines",
    title: "Add lines to a story",
    blurb:
      "Appends spoken lines, pauses, or existing library sounds to the script. Add many at once; give a line its own delivery if it should be read differently.",
    group: "stories",
    args: [
      { name: "story_id", type: "string", required: true },
      {
        name: "lines",
        type: "{ text?, speaker?, voice_id?, kind?, duration_s?, sound_id?, track_index?, start_s?, delivery? }[]",
        required: true,
        note: "1–200. kind “pause” is a beat of silence lasting duration_s; sound_id drops a library sound onto the timeline instead of writing words.",
      },
    ],
  },
  {
    name: "mirli.update_line",
    title: "Edit or arrange a line",
    blurb:
      "Changes a line's words, voice, delivery, or where it sits in time. Changing words or delivery means the line has to be re-read before it is heard.",
    group: "stories",
    args: [
      { name: "line_id", type: "string", required: true },
      { name: "text", type: "string" },
      { name: "speaker", type: "string | null" },
      { name: "voice_id", type: "string | null" },
      { name: "track_index", type: "integer", note: "−16 to 16." },
      { name: "start_s", type: "number", note: "Where it sits in time." },
      { name: "muted", type: "boolean" },
      { name: "gain_db", type: "number", note: "−40 to 24." },
      {
        name: "duration_s",
        type: "number",
        note: "How much of the clip plays. Shortens the clip without deleting its audio.",
      },
      { name: "trim_start_s", type: "number", note: "How far into the source sound the clip begins." },
      {
        name: "delivery",
        type: "Record<string, string>",
        note: "Overrides the story's. {} puts the line back on the story's.",
      },
    ],
  },
  {
    name: "mirli.speak_story",
    title: "Voice a story",
    blurb:
      "Reads every line that has no audio yet, in its assigned voice and on that voice's model, one at a time. This is the slowest tool.",
    group: "stories",
    slow: true,
    args: [
      { name: "story_id", type: "string", required: true },
      {
        name: "model",
        type: "string",
        note: "A text-to-speech model id for every line. Omit it and each line is read on its voice's own model, or a ready one when the voice has none.",
      },
      {
        name: "regenerate",
        type: "boolean",
        note: "Also re-read lines that already have audio. Default false.",
      },
    ],
  },
  {
    name: "mirli.delete_line",
    title: "Delete a line",
    blurb: "Removes one line from a story. Its audio stays in the library.",
    group: "stories",
    destructive: true,
    args: [{ name: "line_id", type: "string", required: true }],
  },
  {
    name: "mirli.split_line",
    title: "Split a line in two",
    blurb:
      "Cuts a voiced line at a point in its own audio, giving two clips. The words stay with the first half, because Mirli cannot tell which words fell on either side of the cut.",
    group: "stories",
    args: [
      { name: "line_id", type: "string", required: true },
      { name: "at_s", type: "number", required: true, note: "Seconds into the line's own audio. Must be > 0." },
    ],
  },
  {
    name: "mirli.export_story",
    title: "Mix a story down",
    blurb:
      "Mixes the whole arrangement to one sound, honouring where each clip sits, its trim, its gain, and whether it is muted.",
    group: "stories",
    slow: true,
    args: [
      { name: "story_id", type: "string", required: true },
      { name: "mastering", type: "object", note: "`character` and `loudness`, as in master. Masters the mix too." },
      { name: "stems", type: "boolean", note: "Every heard track as a full-length WAV, and their mix, in one zip." },
      { name: "captions", type: '"srt" | "vtt"', note: "Also returns the spoken lines as captions in this format." },
      { name: "speaker_names", type: "boolean", note: "Speaker names in the captions. Default true." },
    ],
  },

  /* -------------------------------------------------------------- video */
  {
    name: "mirli.attach_video",
    title: "Attach a video",
    blurb:
      "Puts a video from this computer behind a story, so its sound can be made to fit. Story time is video time, and the video's own sound gets its own lane.",
    group: "stories",
    args: [
      { name: "story_id", type: "string", required: true },
      { name: "path", type: "string", required: true, note: "MP4, MOV, WebM or MKV, up to 15 minutes." },
    ],
  },
  {
    name: "mirli.get_video_frames",
    title: "Look at the video",
    blurb:
      "Returns stills from the story's video as images, so an agent can see what happens and when. Uses ffmpeg if it is installed, or the studio if the story is open there.",
    group: "stories",
    args: [
      { name: "story_id", type: "string", required: true },
      { name: "times", type: "number[]", note: "Seconds into the video. Eight spread over all of it by default." },
      { name: "width", type: "number", note: "Pixels wide. Default 640." },
    ],
  },
  {
    name: "mirli.add_markers",
    title: "Add markers",
    blurb: "Names moments on the timeline, such as a cut or a door closing. Clips snap to them in the studio.",
    group: "stories",
    args: [
      { name: "story_id", type: "string", required: true },
      { name: "markers", type: "object[]", note: "`at_s`, and optionally `name`." },
      { name: "at_cuts", type: "boolean", note: "Mark every cut in the story's video." },
      { name: "sensitivity", type: "number", note: "With `at_cuts`, 0 to 100. Default 50." },
    ],
  },
  {
    name: "mirli.remove_marker",
    title: "Remove a marker",
    blurb: "Takes one marker off the timeline.",
    group: "stories",
    destructive: true,
    args: [
      { name: "story_id", type: "string", required: true },
      { name: "marker_id", type: "string", required: true },
    ],
  },
  {
    name: "mirli.export_video",
    title: "Export the video",
    blurb: "Writes the video with the timeline as its sound. The picture is copied untouched.",
    group: "stories",
    slow: true,
    args: [
      { name: "story_id", type: "string", required: true },
      { name: "mastering", type: "object", note: "`character` and `loudness`, as in master." },
      { name: "without_original", type: "boolean", note: "Export although the video's own sound is not on the timeline yet." },
    ],
  },

  /* -------------------------------------------------------- arrangement */
  {
    name: "mirli.open_in_studio",
    title: "Open a sound in the studio",
    blurb:
      "Lays a library sound out on a timeline, split into stems on separate tracks where that is possible. If the sound already has stems, it reuses them.",
    group: "arrangement",
    args: [
      { name: "sound_id", type: "string", required: true },
      {
        name: "separate",
        type: "boolean",
        note: "Split into stems first, default true. Ignored for a sound that is already a stem or an edit.",
      },
      { name: "stems", type: "string[]", note: 'Which stems get a track, e.g. ["vocals", "drums"]. Omit for all.' },
      {
        name: "rest",
        type: '"discard" | "merge"',
        note: 'What happens to the stems not named: thrown away, or summed into one "rest" track. Default discard.',
      },
    ],
  },
  {
    name: "mirli.mix_track",
    title: "Mute, solo or set a track's level",
    blurb: "Controls one lane of a story. These settings belong to the lane; the clips on it keep their own.",
    group: "arrangement",
    args: [
      { name: "story_id", type: "string", required: true },
      { name: "track_index", type: "integer", required: true, note: "Which lane, −16 to 16." },
      { name: "name", type: "string | null" },
      { name: "muted", type: "boolean" },
      { name: "soloed", type: "boolean", note: "With any track soloed, only soloed tracks are heard." },
      { name: "gain_db", type: "number", note: "−40 to 24." },
      { name: "duck", type: "object | null", note: "Turn the lane down under speech. `{}` is 12 dB." },
      { name: "speech", type: "boolean | null", note: "Whether ducked lanes go down under this one." },
    ],
  },
  {
    name: "mirli.add_device",
    title: "Add an effect to a track",
    blurb:
      "Puts a compressor, EQ, reverb, delay, distortion, gate, limiter or autotune on one lane's rack. The studio shows it as it lands, and the export renders it.",
    group: "arrangement",
    args: [
      { name: "story_id", type: "string", required: true },
      { name: "track_index", type: "integer", required: true, note: "Which lane, −16 to 16." },
      { name: "kind", type: "string", required: true, note: "compressor, eq, reverb, delay, distortion, gate, limiter or autotune." },
      { name: "params", type: "object", note: "Knobs to set as it goes on, in stored units (seconds, dB, 0–1 mixes). The rest take defaults." },
      { name: "bypassed", type: "boolean" },
      { name: "position", type: "integer", note: "Where in the chain, from 0. Omit to add it last." },
    ],
  },
  {
    name: "mirli.set_device",
    title: "Turn a device's knobs",
    blurb:
      "Changes a device already on a lane, or bypasses it and keeps its settings. Values past a knob's range land at its end, and the result says which did.",
    group: "arrangement",
    args: [
      { name: "story_id", type: "string", required: true },
      { name: "track_index", type: "integer", required: true },
      { name: "device", type: "string", required: true, note: "Its id, or its kind when the lane has one." },
      { name: "params", type: "object" },
      { name: "bypassed", type: "boolean" },
    ],
  },
  {
    name: "mirli.remove_device",
    title: "Take an effect off a track",
    blurb: "Removes one device from a lane's chain. Bypass it with mirli.set_device to keep its settings instead.",
    group: "arrangement",
    args: [
      { name: "story_id", type: "string", required: true },
      { name: "track_index", type: "integer", required: true },
      { name: "device", type: "string", required: true, note: "Its id, or its kind when the lane has one." },
    ],
  },
  {
    name: "mirli.remove_track",
    title: "Remove a track",
    blurb:
      "Deletes a lane and the clips on it; lanes above slide down. Call mirli.get_story first if you are not certain what is on it.",
    group: "arrangement",
    destructive: true,
    args: [
      { name: "story_id", type: "string", required: true },
      { name: "track_index", type: "integer", required: true, note: "−16 to 16." },
    ],
  },

  /* ------------------------------------------------------------- studio */
  {
    name: "mirli.studio_context",
    title: "Read the open studio",
    blurb:
      "Returns what the open studio shows: lanes with their effects, every clip with its id and label, the playhead, the selection and the voices a line can be cast to. Read it before studio_apply.",
    group: "studio",
    args: [{ name: "story_id", type: "string", note: "Omit when only one studio is open." }],
  },
  {
    name: "mirli.studio_apply",
    title: "Edit the open studio",
    blurb:
      "Applies edits through the studio's own controls: mute, rename, move, fade, recast, write and read lines, effects, a generated take on a lane, panels. One action can cover many clips with select. Invented ids are dropped.",
    group: "studio",
    destructive: true,
    args: [
      { name: "actions", type: "object[]", required: true, note: "The studio's action list; the tool description has every shape." },
      { name: "story_id", type: "string", note: "Omit when only one studio is open." },
      { name: "summary", type: "string", note: "One line for the studio's toast and history." },
      { name: "allow_delete", type: "boolean", note: "delete_clip actions are held unless this is true." },
    ],
  },
  {
    name: "mirli.search_docs",
    title: "Search Mirli's documentation",
    blurb:
      "Finds the sections of Mirli's README and docs that answer a question, with their source file, so an agent quotes the manual instead of guessing.",
    group: "studio",
    args: [
      { name: "query", type: "string", required: true },
      { name: "limit", type: "integer", note: "1–8, default 4." },
    ],
  },

  /* --------------------------------------------------------- audiobooks */
  {
    name: "mirli.create_audiobook",
    title: "Start an audiobook",
    blurb: "Creates an empty book with one chapter. Each chapter is a story, so the story tools work on it as well.",
    group: "audiobooks",
    args: [
      { name: "title", type: "string", required: true },
      { name: "author", type: "string" },
      { name: "narrator_voice_id", type: "string", note: "The voice that reads everything without a character." },
      { name: "cast_mode", type: '"single" | "multi"' },
    ],
  },
  {
    name: "mirli.import_manuscript",
    title: "Import a manuscript as a book",
    blurb:
      "Builds a book from an EPUB, PDF, DOCX, TXT, Markdown or HTML file, from pasted text, or from a web page, with chapters detected and front and back matter marked.",
    group: "audiobooks",
    args: [
      { name: "path", type: "string", note: "Absolute path to the file. Give one of path, text or url." },
      { name: "text", type: "string" },
      { name: "url", type: "string" },
      { name: "title", type: "string", note: "Overrides the title found in the file." },
    ],
  },
  {
    name: "mirli.list_audiobooks",
    title: "List audiobooks",
    blurb: "Every book, with how much of it is voiced.",
    group: "audiobooks",
    args: [],
  },
  {
    name: "mirli.get_audiobook",
    title: "Read an audiobook",
    blurb:
      "A book's chapters, cast and progress. With a chapter id, also that chapter's paragraphs and whether each is voiced, stale or locked.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "chapter_id", type: "string" },
    ],
  },
  {
    name: "mirli.delete_audiobook",
    title: "Delete an audiobook",
    blurb:
      "Moves a book to the trash with its chapters and voiced audio. mirli.restore_from_trash brings it back within 30 days.",
    group: "audiobooks",
    destructive: true,
    args: [{ name: "book_id", type: "string", required: true }],
  },
  {
    name: "mirli.set_character_voice",
    title: "Cast a character",
    blurb: "Gives a character a voice, and every paragraph of theirs follows. The name narrator sets the default voice.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "character", type: "string", required: true, note: "Name, alias or id, or narrator." },
      { name: "voice_id", type: "string | null", required: true },
    ],
  },
  {
    name: "mirli.add_pronunciation",
    title: "Add a pronunciation rule",
    blurb:
      "Says how a word should be read: a respelling, or IPA or CMU phonemes where the model supports them. Paragraphs it changes are marked stale.",
    group: "audiobooks",
    args: [
      { name: "term", type: "string", required: true },
      { name: "replacement", type: "string", required: true },
      { name: "kind", type: '"alias" | "ipa" | "cmu"' },
      { name: "book_id", type: "string", note: "Omit for a rule all speech except calls uses." },
    ],
  },
  {
    name: "mirli.render_audiobook",
    title: "Voice an audiobook",
    blurb: "Voices every unvoiced paragraph of a book, a chapter, or chosen paragraphs. Locked paragraphs are never redone.",
    group: "audiobooks",
    slow: true,
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "chapter_id", type: "string" },
      { name: "overwrite", type: "boolean", note: "Re-voice paragraphs that already have audio." },
      { name: "wait", type: "boolean", note: "Default true. False returns the run at once." },
    ],
  },
  {
    name: "mirli.master_and_export_audiobook",
    title: "Master and export an audiobook",
    blurb:
      "Masters each chapter, checks it against the ACX numbers, and writes MP3, WAV, FLAC or M4B. Returns the path and any failed checks.",
    group: "audiobooks",
    slow: true,
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "format", type: '"mp3" | "wav" | "flac" | "m4b"' },
      { name: "mastering", type: '"acx" | "podcast" | "none"' },
      { name: "include_beds", type: "boolean", note: "Off by default when a retail sample is exported." },
    ],
  },
  {
    name: "mirli.add_bed",
    title: "Put music or ambience under a chapter",
    blurb:
      "Adds a music or ambience bed, or a sound effect at a paragraph, from a library sound or a prompt. Beds loop to the chapter's length and duck under the narration on export.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "chapter_id", type: "string", required: true },
      { name: "kind", type: '"music" | "ambience" | "sfx"' },
      { name: "sound_id", type: "string", note: "Give this or prompt." },
      { name: "prompt", type: "string" },
      { name: "duck_db", type: "number", note: "How far it dips under narration; 0 turns ducking off." },
    ],
  },
  {
    name: "mirli.edit_paragraph",
    title: "Edit a paragraph",
    blurb:
      "Changes one paragraph's text, who reads it, its lock, or whether it is a heading. New text marks a voiced paragraph stale. Use it rather than update_line for a book.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "paragraph_id", type: "string", required: true, note: "From get_audiobook with a chapter_id." },
      { name: "text", type: "string", note: "The whole new text." },
      { name: "character", type: "string | null", note: "Name, alias or id, or narrator." },
      { name: "locked", type: "boolean" },
      { name: "is_heading", type: "boolean" },
    ],
  },
  {
    name: "mirli.cast_paragraphs",
    title: "Give paragraphs to a character",
    blurb:
      "Gives a set of paragraphs to one character, so they take that character's voice. An unknown name is refused with the names the book has.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "paragraph_ids", type: "string[]", required: true },
      { name: "character", type: "string | null", required: true, note: "Name, alias or id, or narrator." },
    ],
  },
  {
    name: "mirli.lock_paragraphs",
    title: "Lock or unlock paragraphs",
    blurb: "Locks paragraphs so rendering and find and replace leave them alone, or unlocks them.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "paragraph_ids", type: "string[]", required: true },
      { name: "locked", type: "boolean", note: "Default true; false unlocks." },
    ],
  },
  {
    name: "mirli.split_paragraph",
    title: "Split a paragraph",
    blurb:
      "Splits a paragraph in two, at the words that start the second half or at a character offset. Works on the text, so the paragraph need not be voiced yet.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "paragraph_id", type: "string", required: true },
      { name: "before", type: "string", note: "Text that starts the second paragraph. Give this or at." },
      { name: "at", type: "integer", note: "Character offset to split at." },
    ],
  },
  {
    name: "mirli.merge_paragraphs",
    title: "Merge a paragraph with the next",
    blurb: "Joins a paragraph with the one after it.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "paragraph_id", type: "string", required: true, note: "The first of the two." },
    ],
  },
  {
    name: "mirli.find_replace",
    title: "Find and replace in a book",
    blurb:
      "Replaces text across a book or chosen chapters, skipping locked paragraphs. A dry run counts the matches without changing anything.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "find", type: "string", required: true },
      { name: "replace", type: "string", required: true, note: "Empty removes the match." },
      { name: "chapter_ids", type: "string[]", note: "Default: the whole book." },
      { name: "case_sensitive", type: "boolean" },
      { name: "whole_word", type: "boolean" },
      { name: "dry_run", type: "boolean" },
    ],
  },
  {
    name: "mirli.add_chapter",
    title: "Add a chapter",
    blurb: "Adds a chapter, optionally with its text, which is split into paragraphs the way an import is.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "title", type: "string", required: true },
      { name: "text", type: "string" },
      { name: "position", type: "integer", note: "0 is first. Default: the end." },
    ],
  },
  {
    name: "mirli.edit_chapter",
    title: "Rename or change a chapter",
    blurb:
      "Renames a chapter, marks it as front or back matter, credits or the retail sample, or leaves it out of render and export.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "chapter_id", type: "string", required: true },
      { name: "title", type: "string" },
      {
        name: "kind",
        type: '"chapter" | "front_matter" | "back_matter" | "opening_credits" | "closing_credits" | "retail_sample"',
      },
      { name: "included", type: "boolean", note: "False leaves it out of render and export." },
    ],
  },
  {
    name: "mirli.move_chapter",
    title: "Move a chapter",
    blurb: "Moves a chapter to another place in the book.",
    group: "audiobooks",
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "chapter_id", type: "string", required: true },
      { name: "position", type: "integer", required: true, note: "0 is first." },
    ],
  },
  {
    name: "mirli.delete_chapter",
    title: "Delete a chapter",
    blurb:
      "Deletes a chapter, its paragraphs and their voiced audio. It does not go to the trash, and a book keeps at least one chapter.",
    group: "audiobooks",
    destructive: true,
    args: [
      { name: "book_id", type: "string", required: true },
      { name: "chapter_id", type: "string", required: true },
    ],
  },
];
