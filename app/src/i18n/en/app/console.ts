import { area } from "../../messages";
import type { Plural } from "../../format";

/**
 * The Console page: sound generation drawn as the front panel of a piece of
 * studio hardware. Most of these are engraved labels in tight boxes, so keep
 * them as short as the English.
 */
export const consoleText = area("console", {
  /** The page's name, for screen readers. */
  title: "Console",
  /** The needle dial, for screen readers. */
  meter: "Progress: {percent}%",
  /** Under the Mirli nameplate. "Mk I" is a hardware version: leave it. */
  tagline: "Console · Mk I · text-to-sfx rack",

  /** Small lamps with a word beside each. */
  lamps: {
    power: "Power",
    ready: "Ready",
    busy: "Busy",
    /** Short for error. */
    error: "Err",
  },

  /** What the machine is doing, on a seven-character display. */
  phases: {
    queued: "QUEUED",
    installing: "INSTALL",
    loading: "LOADING",
    /** Fetching the model. */
    downloading: "FETCH",
    generating: "RENDER",
    encoding: "ENCODE",
    done: "DONE",
    busy: "BUSY",
    error: "ERROR",
    ready: "READY",
    starting: "STARTING",
  },

  /** {id} is the start of the session's id. */
  session: "session {id}",
  newSession: "new session",
  switchToChat: "Switch to the conversation view",
  chatHint: "Conversation view (same session)",

  model: {
    title: "Model",
    mono: "mono",
    stereo: "stereo",
    scanning: "Scanning…",
    none: "No models reported",
    /** Tooltip on a model's button. {status} is one of `statuses`. */
    tooltip: "{name} · {status} · max {seconds}s · {licence}",
    statuses: {
      not_installed: "not installed",
      needs_runtime: "needs runtime",
      installed: "installed",
      downloading: "downloading",
      loaded: "loaded",
      incomplete: "incomplete",
      error: "error",
    },
    /** Link to the Models page. */
    install: "install on Models →",
  },

  /** The panel the prompt is typed into. */
  program: {
    title: "Program",
    /** What a good prompt names. */
    hint: "material · action · space",
    /** Button: rewrite the prompt with the prompt assistant. */
    enhance: "enhance",
    enhancing: "enhancing…",
    /** Button: put the prompt back as it was before "enhance". */
    undo: "undo",
    placeholder: "heavy wooden crate dropping onto a concrete floor, close mic, dry room",
    prompt: "Prompt",
    /** Switch for the negative prompt. */
    reject: "Reject",
    rejectHint: "Negative prompt — what to steer away from",
    rejectUnsupported: "This model has no negative conditioning",
    negativePlaceholder: "reverb, music, voices",
    /** In the negative prompt's field when the model does not take one. */
    notWired: "— not wired on this model —",
    negativePrompt: "Negative prompt",
  },

  /** The panel with the big generate button. */
  transport: {
    title: "Transport",
    /** On the big button. Short for generate. */
    gen: "Gen",
    generate: "Generate",
    queueAnother: "Queue another generation",
    /** Button. */
    stop: "Stop",
    stopLabel: "Stop the running job",
    /** Label: estimated time. */
    estimate: "Est.",
    /** Label: how many versions one press makes. */
    takes: "Takes",
    /** Label: length of the output. */
    out: "Out",
    queuePosition: "#{position} in queue",
  },

  parameters: {
    title: "Parameters",
    /** {model} is the model's name. */
    hint: "{model} · double-click a control to reset",
    length: "Length",
    /** How many versions one press makes. */
    takes: "Takes",
    steps: "Steps",
    /** How closely the model follows the prompt (CFG). */
    guidance: "Guidance",
    seed: "Seed",
    /** On the seed display when no seed is set. */
    random: "RANDOM",
    roll: "Roll a new seed",
    rollHint: "Roll a new seed and lock it",
    /** Switch: keep the same seed. */
    lock: "Lock",
    lockHint: "Locked: the same seed every take. Unlocked: a fresh seed per generation.",
  },

  /** Tooltips on the knobs and the fader. */
  controls: {
    drag: "Drag",
    dragReset: "Drag · double-click to reset",
    turn: "Drag up/down · Shift for fine",
    turnReset: "Drag up/down · Shift for fine · double-click to reset",
  },

  /** Eight memory slots, each holding every control on the panel. */
  patches: {
    title: "Patch memory",
    /** Button: the next slot pressed is overwritten. */
    store: "Store",
    storeHint: "Arm, then press a slot to overwrite it with the current panel",
    /** Button, short for clear: the next slot pressed is emptied. */
    clear: "Clr",
    clearHint: "Arm, then press a slot to empty it",
    pressToOverwrite: "Press to overwrite",
    pressToClear: "Press to clear",
    pressToRecall: "Press to recall",
    emptyHint: "Empty — press to store the current panel",
    /** On an empty slot. */
    empty: "— empty —",
    /** Name of a slot stored with no prompt and no model. */
    unnamed: "empty",
    /** Store and Clr are the buttons above, named as they read. */
    about:
      "A slot holds every control, prompt included. Empty slot: press to store. Full slot: press to recall; arm Store or Clr first to overwrite or empty it. Stored in this browser only.",
  },

  /** The panel the finished sounds land in. */
  monitor: {
    title: "Monitor",
    takes: { one: "{count} take", other: "{count} takes" } as Plural,
    /** In place of the count when there are none. */
    none: "empty",
    empty: "Output appears here. Everything you render is also in the Library.",
    lostContact: "Lost contact with the job stream: {error}",
    /** Button: put this take's settings back on the panel. */
    recall: "Recall to panel",
    recallLabel: "Recall these settings to the panel",
    failed: "The job failed.",
    cancelled: "Cancelled",
  },

  /** A take's settings on one line, e.g. "3.0s · seed 42 · 50 st · no “music”". */
  summary: {
    seed: "seed {seed}",
    /** Short for steps. */
    steps: "{steps} st",
    /** {prompt} is the negative prompt. */
    without: "no “{prompt}”",
  },

  /** The instrument in a stem, as the name of its icon. */
  instruments: {
    drums: "Drums",
    vocals: "Vocals",
    bass: "Bass",
    guitar: "Guitar",
    keys: "Keys",
    /** Everything that is not one of the named parts. */
    other: "Other",
  },
});
