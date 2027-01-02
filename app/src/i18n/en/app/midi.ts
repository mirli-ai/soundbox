import type { Plural } from "../../format";
import { area } from "../../messages";

/** Playing notes in the studio: the MIDI panel, the piano roll, controller mapping and sampled instruments. */
export const midiText = area("midi", {
  /** The MIDI panel. A "take" is one recorded performance. */
  panel: {
    /** Shown in the empty take while recording. */
    listening: "Listening — play something",
    noNotes: "No notes yet",
    /** Tooltip on a note: {note} is its pitch ("C4"), {seconds} its length. */
    noteLength: "{note} · {seconds}s",
    /** After opening a MIDI file: musical notes, how long they last, and the file's name. */
    imported: {
      one: "{count} note, {length} — {file}",
      other: "{count} notes, {length} — {file}",
    } as Plural,
    importFailed: "That file could not be read",
    /** Label of a menu of time steps (0.25s…) that notes are moved onto. */
    quantiseTo: "Quantise to",
    /** Buttons. Quantise moves every note onto the nearest time step. */
    quantise: "Quantise",
    record: "Record",
    /** The Record button while recording; {seconds} counts up. */
    stopRecording: "Stop · {seconds}s",
    preview: "Preview",
    /** The Preview button while the take is playing. */
    stop: "Stop",
    /** Button: throw the take away. */
    clear: "Clear",
    import: "Import",
    export: "Export",
    octaveDown: "Octave down",
    octaveUp: "Octave up",
    /** Web MIDI is the browser feature that reads MIDI keyboards. */
    unsupported: "No Web MIDI here — play on screen",
    allInputs: "All MIDI inputs",
    noDevices: "Connected — no MIDI devices found",
    blocked:
      "Blocked for this site — allow MIDI devices in the padlock menu in the address bar, then reload.",
    connecting: "Connecting…",
    retry: "Retry MIDI",
    connect: "Connect MIDI",
    /** Button: shows what each knob and pad does. */
    mapping: "Mapping",
    keyboard: "On-screen keyboard — click a key, or focus this and use your computer keyboard",
    /** <action> is the button of that name (sound.take.generateInstrument);
     *  Reverb is a studio effect. Dry: the synth's own sound, with no model
     *  involved. Covered: played again by a model as another instrument. */
    about:
      "The take is rendered dry and then covered, so the model is only ever asked for the timbre — the notes are already right. <action>Generate instrument</action> places both the dry take and the cover of it, on two lanes, so you can solo between them. For the room, reach for the Reverb device rather than the prompt.",
  },
  /** After saving the take as a file. take.mid is the file's name; the count is musical notes. */
  saved: {
    one: "Saved take.mid — {count} note",
    other: "Saved take.mid — {count} notes",
  } as Plural,
  /** Stands for a connected MIDI device that gives no name. */
  unnamedInput: "MIDI input",
  connection: {
    blocked: "This site is blocked from using MIDI devices.",
    refused: "This browser would not give access to MIDI devices.",
  },
  /** The piano roll, where the take's notes are drawn and edited. */
  roll: {
    title: "Piano roll",
    /** In the title, when the take has no notes. */
    empty: "empty",
    /** Musical notes. */
    notes: { one: "{count} note", other: "{count} notes" } as Plural,
    exportTake: "Export take as .mid",
    /** Label of a menu of note lengths (1/4, 1/8…) that edits snap to. */
    snap: "Snap",
    /** Choice in the Snap menu. */
    snapOff: "Off",
    zoomOut: "Zoom out",
    zoomIn: "Zoom in",
    deleteNote: "Delete note",
    /** <key> is the Alt key. */
    hint: "Drag to draw · drag a note's right edge to lengthen · <key>Alt</key> defeats snapping",
    /** A note, for screen readers: {note} is its pitch ("C4"), {seconds} a decimal ("0.50"). */
    noteLabel: "{note}, {seconds} seconds",
  },
  /** What each knob, pad and pedal of a MIDI controller does. */
  mapping: {
    /** Shown in place of the last message received. */
    notConnected: "Not connected — the monitor starts once MIDI is allowed.",
    waitingForInput: "Waiting — press a key, turn a knob, hit a pad.",
    /** What was moved. CC is the MIDI term for a knob or slider message; the numbers are MIDI's own. */
    cc: "CC {number}",
    note: "Note {number}",
    pitchBend: "Pitch bend",
    other: "Other ({number})",
    /** ch: MIDI channel, 1 to 16. */
    channel: "ch{channel}",
    ccOnChannel: "CC {number} ch{channel}",
    noteOnChannel: "Note {number} ch{channel}",
    /** The type of the last message received: a key pressed, a key released, a
     *  knob (MIDI's "CC"), the pitch wheel. */
    kinds: {
      "note-on": "note-on",
      "note-off": "note-off",
      cc: "cc",
      bend: "bend",
      other: "other",
    },
    controllerLayout: "Controller layout",
    /** Button: drop your own changes to the chosen layout. */
    reset: "Reset to layout",
    /** {target} is one of the names in `targets`. */
    learning:
      "Move the control you want for <name>{target}</name>. Notes are not sounded while this is armed.",
    /** Button: wait for a knob or pad to be moved, and bind it. */
    learn: "Learn",
    /** The Learn button while it waits. */
    waiting: "Waiting…",
    clearBinding: "Clear the binding for {target}",
  },
  /** What a control can do, each with a line under it. */
  targets: {
    sustain: {
      label: "Sustain",
      hint: "Hold notes after the key is released, like a piano pedal",
    },
    record: { label: "Record", hint: "Start or stop the take" },
    preview: { label: "Preview", hint: "Play the take back" },
    clear: { label: "Clear", hint: "Throw the take away" },
    quantise: { label: "Quantise", hint: "Snap the take to the grid" },
    octaveDown: { label: "Octave −", hint: "Shift the on-screen keyboard down" },
    octaveUp: { label: "Octave +", hint: "Shift the on-screen keyboard up" },
    placeDry: { label: "Place dry", hint: "Put the take on a lane as it is" },
    generate: { label: "Generate instrument", hint: "Place the take and cover it with the model" },
    strength: { label: "Cover strength", hint: "How closely the cover follows the take" },
    bpm: { label: "Roll tempo", hint: "The piano roll's grid, 20-240 BPM" },
  },
  /** Ready-made mappings. "Learn" is the button `mapping.learn`. */
  layouts: {
    generalNote:
      "Only the three controllers the MIDI spec actually fixes: mod wheel, volume and the damper pedal. Works on any board; leaves the pads and the rest of the knobs for Learn.",
    /** M-Vave is a maker of MIDI keyboards. */
    mvave25Note:
      "Pedal and mod wheel are spec. The pads assume the usual 8-pad default of notes 36-43 from the bottom left, and the knobs assume the common CC 21-24 bank — both are re-assignable in M-Vave's own editor, so check the monitor below and hit Learn on anything that does not light up.",
    pedal: "Sustain pedal only",
    pedalNote: "Nothing but the damper pedal, for a board whose knobs you would rather leave alone.",
    none: "Nothing mapped",
    noneNote: "Keys and wheels only. Start here and Learn what you want.",
  },
  /** The built-in synth sounds, by how the instrument is played. */
  instruments: {
    bowed: "Bowed",
    plucked: "Plucked",
    /** Keyboard instruments, such as piano. */
    keys: "Keys",
    /** Wind instruments with a reed. */
    reed: "Reed",
  },
  /** The dialog that downloads recordings of real instruments. {instrument} is e.g. "Solo violin". */
  samples: {
    title: "Sampled instruments",
    description:
      "Real orchestral recordings for the dry take, from VSCO 2 Community Edition by Versilian Studios (CC0, free for any use). The cover pass keeps the notes better from a real instrument than from the synth. Each one is a separate download.",
    downloadFailed: "{instrument} did not download",
    installed: "{instrument} samples installed",
    starting: "Starting…",
    remove: "Remove",
    removeNamed: "Remove {instrument}",
    download: "Download",
    downloading: "Downloading…",
    /** Groups of instruments, shown with a capital letter. */
    families: {
      strings: "strings",
      woodwinds: "woodwinds",
      brass: "brass",
    },
    /** These two have no full stop: another sentence may follow (sound.take.renderedOnSynth). */
    notInstalled: "The {id} samples are not installed",
    /** {file} is a file name. */
    loadFailed: "Could not load {file}",
  },
  errors: {
    noNotes: "There are no notes to render.",
    notMidi: "That does not look like a MIDI file.",
    /** SMPTE: timing in film frames. */
    smpte: "SMPTE-timed MIDI files aren't supported. Export with ticks-per-beat timing.",
    emptyFile: "That MIDI file has no notes in it.",
  },
});
