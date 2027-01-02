import { area } from "../../messages";
import type { Plural } from "../../format";

/** Calls: live voice calls with characters, and the page that makes one. */
export const callsText = area("calls", {
  backToCalls: "Back to calls",
  /** Link and heading: make a character of your own. */
  newCharacter: "New character",
  /** Button on a character: start a call with them. */
  callName: "Call {name}",
  /** A character's place in the list, like an entry in a logbook: No. 03 */
  number: "No. {number}",

  home: {
    /** Small label over the heading. */
    eyebrow: "calls",
    title: "Calls",
    intro:
      "Real-time voice calls with characters, on your own GPU. You talk, they answer out loud in their own voice, and you can talk over them any time.",
    unreachable: "Can't reach the Mirli server: {error}",
    /** Small labels on the two cards. */
    voiceTag: "voice",
    characterTag: "character",
    talkToMirli: "Talk to Mirli",
    talkToMirliHint: "A voice call with Mirli herself, with live captions.",
    newCharacterHint: "Write who they are and pick a voice. A portrait is optional: upload one or have Mirli draw it.",
    characters: "Characters",
    loading: "Loading…",
    charactersFailed: "Couldn't load characters: {error}",
    voiceCall: "Voice call {name}",
    edit: "Edit {name}",
    recent: "Recent calls",
    free: "Calls on this machine are free and unlimited.",
    /** `time` is a clock: 12:04 */
    freeAndTalked: "Calls on this machine are free and unlimited. {time} talked since Mirli started.",
    /** Column headings of the recent calls: date, character, how long. */
    when: "when",
    with: "with",
    length: "length",
    /** The program on this computer that runs the calls, and its state. */
    worker: {
      loading: "voice worker …",
      unknown: "voice worker unknown",
      running: "voice worker running",
      ready: "voice worker ready",
      down: "voice worker not running",
    },
  },

  /** What to do when calls can't run yet. */
  setup: {
    unsupported: "Calls need Windows and an NVIDIA GPU.",
    notRunning: "Voice worker not running. Needs Windows, an NVIDIA GPU and a <guide>separate setup</guide>.",
    /** Button: download what calls need. */
    begin: "Set up calls",
    running: "Setting up calls",
    progress: "Calls setup",
    /** Beside the button; `size` is like 4.2 GB. */
    size: "{size} download",
    sizeUnknown: "Download",
  },

  voicePicker: {
    label: "Voice",
    default: "Default voice",
    /** A voice that is picked, but whose name isn't known right now. */
    saved: "Saved voice",
  },

  editor: {
    characterTag: "character",
    newCharacterTag: "new character",
    loadFailed: "Couldn't load this character: {error}",
    nameMissing: "Give them a name.",
    promptMissing: "Describe the portrait to draw, or pick No portrait.",
    confirmDelete: "Delete {name}? Their persona and portrait go too.",
    drawnOnSave: "Drawn when you save",
    portrait: "Portrait",
    portraitOptional: "Portrait <optional>(optional)</optional>",
    /** Where the portrait comes from. "Keep" leaves the one they have. */
    sources: {
      keep: "Keep",
      none: "None",
      upload: "Upload",
      draw: "Draw",
    },
    pickAnother: "Pick another",
    replacePortrait: "Replace portrait",
    uploadPortrait: "Upload a portrait",
    clearUpload: "Clear the upload",
    portraitPrompt: "Portrait description",
    portraitPromptPlaceholder:
      "Photo of a friendly woman in her forties, curly grey hair, green apron, facing the camera, warm light",
    portraitHint: "Shown on their card and during the call. Without one, their card shows their initial.",
    name: "Name",
    /** An example of a character's name. */
    namePlaceholder: "Rosa",
    persona: "Persona",
    personaPlaceholder: "Leave empty for a friendly default",
    personaHint:
      "Who they are, how they talk, what they ask about. Everything they say is spoken aloud, so ask for plain spoken sentences: no lists, no emoji, nothing in brackets.",
    voice: "Voice",
    voiceHint: "Calls use your saved voices. With none picked, a saved voice with their name is used if there is one.",
    drawAndSave: "Draw and save",
    drawAndCreate: "Draw and create",
    create: "Create character",
    saved: "Saved.",
  },

  /** The dialog that turns a model's ready-made voice into one for calls. */
  makeVoice: {
    open: "Make a call voice from a preset",
    title: "Make a call voice",
    intro:
      "A preset voice reads your script, and that clip becomes the voice on calls. It copies the delivery too, so write it the way {name} would talk.",
    introNoName:
      "A preset voice reads your script, and that clip becomes the voice on calls. It copies the delivery too, so write it the way they would talk.",
    /** "Add a voice" is the page in Voices that saves one. */
    empty: "No preset voices yet. Save one in Voices (New voice, then Built-in), then come back.",
    preset: "Preset voice",
    script: "Script",
    /** `seconds`: how long the script takes to say. `max`: the most a call uses. */
    length:
      "About {seconds} s. Calls use the first {max} s, so aim for 8 to {max}: one or two lines in their own words, with a question.",
    saveAs: "Save as",
    /** The name offered for the new voice; people can change it. */
    voiceName: "{name} voice",
    voiceNameDefault: "Call voice",
    noSound: "The read finished without a sound.",
    notFinished: "The read didn't finish.",
    readAgain: "Read it again",
    use: "Use this voice",
    reading: "Reading {percent}%",
    read: "Read it",
  },

  call: {
    /** Top line of a call, like a logbook: call No. 0012 · Rosa */
    header: "call No. {number} · {name}",
    /** What the call is doing, in a corner of the screen. */
    states: {
      off: "ready to call",
      starting: "connecting",
      idle: "your turn",
      listening: "listening",
      thinking: "thinking",
      speaking: "speaking",
      error: "error",
      closed: "call ended",
    },
    saySomething: "Say something.",
    onNow: "{name} is on the call now.",
    switchFailed: "Couldn't switch: {error}",
    switchTitle: "put someone else on the call",
    /** Big headings before a call starts. */
    callSomeone: "Call {name}.",
    justTalk: "Just talk.",
    aboutSomeone: "A voice call with {name}: live captions, and you can talk over them any time.",
    aboutMirli: "A voice call with Mirli: live captions, and you can talk over it any time.",
    connecting: "Connecting…",
    start: "Start voice call",
    mute: "Mute",
    muted: "Muted",
    /** Button: write a message with the keyboard. */
    type: "Type",
    /** Button: put another character on the call. */
    switch: "Switch",
    smallerText: "Smaller text",
    biggerText: "Bigger text",
    /** Button: hang up. */
    end: "End",
    message: "Message",
    messagePlaceholder: "Type instead of talking",
    send: "Send",
  },

  ended: {
    label: "Call ended",
    title: "Call ended.",
    /** `time` is a clock: 12:04 */
    summary: "call with {name} · {time}",
    /** How many times the character answered. */
    replies: { one: "{count} reply", other: "{count} replies" } as Plural,
    reasons: {
      dropped: "The connection dropped.",
      lapsed: "The call timed out.",
      ended: "The call was ended by the server.",
      replaced: "This call continued in another tab.",
      error: "The call stopped with an error.",
    },
    again: "Call {name} again",
    back: "Back to start",
  },

  /** What can go wrong during a call, shown on the call's screen. */
  problems: {
    serverUnreachable: "Can't reach the Mirli server.",
    workerUnreachable: "Couldn't reach the live voice worker.",
    workerRefused: "The live voice worker refused the call.",
    notTold: {
      other: "The call ended here, but Mirli couldn't be told ({error}). The line frees itself in about {count} seconds.",
    } as Plural,
    newVoice: "Voice: {name}. The first reply in a new voice can take a few seconds.",
    micRefusedTyped: "Microphone access was refused, so this is a typed call. Allow the mic and call again to talk.",
    noMic: "No microphone found, so this is a typed call.",
    micRefused: "Microphone access was refused. Allow it for this page and try again.",
  },
});
