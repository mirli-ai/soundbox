import type { Plural } from "../../format";
import { area } from "../../messages";

/** The assistant's chat, and the cards on which it proposes changes. */
export const assistantText = area("assistant", {
  /** Between the names in a list: "Add a bed, Add a chapter". */
  listSeparator: ", ",

  chat: {
    title: "Talk it through first",
    about:
      "The assistant knows which models you have, what each is for, what its licence allows and how it likes to be prompted. Say what you need; it asks what it has to, writes the prompt, and hands it to the composer or straight onto a timeline.",
    /** In the audiobook editor. */
    bookTitle: "Work on this book",
    bookAbout:
      "Ask about the book, or say what to change. The assistant can do what Mirli's agent tools do: set voices, add pronunciations and beds, edit, voice and export. Nothing changes until you accept it.",
    /** For screen readers: the buttons that start a conversation. */
    openers: "Openers",
    openerLabels: {
      model: "Which model?",
      door: "Horror door",
      lofi: "Lo-fi loop",
      theme: "Theme song",
    },
    bookOpenerLabels: {
      /** Which chapters have no audio yet. */
      unvoiced: "What's left to voice?",
      narrator: "Narrator voice",
      pronunciation: "Pronunciation",
      /** Read this chapter aloud into audio. */
      voiceChapter: "Voice this chapter",
    },
    conversation: "Assistant conversation",
    message: "Message the studio assistant",
    placeholder: "What do you need? A sound, a track, or a question about your models.",
    bookPlaceholder: "Ask, or say what to change…",
    studioPlaceholder: "Say what to change — name the tracks, mute 1 and 3, add reverb to the vocal…",
    replyPlaceholder: "Reply, or say what to change…",
    startNew: "Start a new conversation",
    newConversation: "New conversation",
    send: "Send",
    keys: "<key>Enter</key> to send · <key>Shift</key> + <key>Enter</key> for a new line",

    /** The assistant's reply when its plan came without words of its own. */
    wouldDo: "Here's what I'd do.",
    wouldDelete: "This would delete something — confirm below.",
    ready: "Ready when you are.",
    done: "Done.",
    /** Which documentation an answer came from. */
    sources: "From {sources}",
  },

  /** In place of the chat while the prompt assistant is off. */
  off: {
    title: "The assistant is off",
    about:
      "It runs on a small language model, on your machine, and the prompt assistant is switched off — so there is nothing here to answer you. Turn it on and it can pick a model for your sound, write the prompt for it, and take instructions about a timeline you have open.",
    turnOn: "Turn on the prompt assistant",
  },

  /** How the assistant understood a request, folded under its reply. */
  thinking: {
    title: "Thinking",
    readAs: {
      edit: "Read it as an edit to the timeline.",
      script: "Read it as words to be spoken.",
      generate_clip: "Read it as a new sound to make.",
      compose: "Read it as a whole piece to compose.",
      panel: "Read it as a change to the interface.",
    },
    /** {kind} is the server's own word for a kind of request this list lacks. */
    readAsOther: "Read it as {kind}.",
    planned: { one: "Planned {count} change.", other: "Planned {count} changes." } as Plural,
    /** {number} changes were left out. */
    dropped: "Dropped {number} that named something not on this timeline.",
  },

  /** A card of changes to the studio's timeline. */
  edits: {
    receipt: "Applied to the studio. Ctrl+Z there undoes it",
    apply: { one: "Apply {count} edit", other: "Apply {count} edits" } as Plural,
    closed: "The studio is closed; open it again to apply.",
    openPanel: "Open the {panel} panel",
    clickToOpen: "Click to open the {panel} panel.",
    /** The studio's panels, as {panel} above. `insert` is the Prompt panel. */
    panels: {
      chat: "chat",
      script: "script",
      insert: "insert",
      library: "library",
      history: "history",
      sample: "sample",
      devices: "devices",
      midi: "midi",
      roll: "roll",
      logs: "logs",
      timeline: "timeline",
    },
  },

  /** A card of proposed changes: accept, reject or tweak. */
  proposal: {
    /** The state of one change. */
    status: {
      proposed: "Proposed",
      applying: "Running",
      applied: "Done",
      rejected: "Rejected",
      failed: "Failed",
      undone: "Undone",
    },
    /** A change's state before its name, for screen readers. */
    statusPrefix: "{status}:",
    /** The card's heading line. */
    done: "Done",
    working: "Working…",
    rejected: "Rejected, nothing was changed",
    undone: "Undone",
    failed: "Something didn't go through",
    waiting: "Waiting for you",
    waitingCostly: "Waiting for you: this makes audio",
    waitingDestructive: "Waiting for you: this deletes something",
    /** Buttons. Tweak puts the request back in the text box to change it. */
    accept: "Accept",
    acceptAll: "Accept all",
    acceptAllCount: "Accept all {number}",
    acceptOne: "Accept this one",
    reject: "Reject",
    rejectOne: "Reject this one",
    tweak: "Tweak",
  },

  /** A card of the agent's steps in an audiobook. */
  agent: {
    receipt: "Done. Your book is updated",
    closed: "Open the book again to run these.",
    leftOut: {
      one: "Left out {count} step it couldn't check",
      other: "Left out {count} steps it couldn't check",
    } as Plural,
    undoFailed: "Couldn't undo: {error}",
    /** {steps} is a list of step names from `tools` below. */
    cannotUndo: "{steps} can't be undone from here.",
    /** Tags on a step. */
    makesAudio: "makes audio",
    deletes: "deletes",
    /** One argument of a step: "voice: Ada". */
    argument: "{name}: {value}",
    /** {list} is the first few of a longer list. */
    andMore: "{list} and {number} more",
    /** The value of an argument that is empty, on or off. */
    none: "none",
    yes: "true",
    no: "false",
    /** What a step does. To voice text is to read it aloud into audio; a bed
     *  is music or ambience under a chapter; a lane is a track of the timeline. */
    tools: {
      set_character_voice: "Set a character's voice",
      add_pronunciation: "Add a pronunciation",
      render_audiobook: "Voice the text",
      master_and_export_audiobook: "Master and export the book",
      add_bed: "Add a bed",
      edit_paragraph: "Change a paragraph",
      cast_paragraphs: "Change who reads paragraphs",
      lock_paragraphs: "Lock paragraphs",
      split_paragraph: "Split a paragraph",
      merge_paragraphs: "Merge two paragraphs",
      find_replace: "Find and replace",
      add_chapter: "Add a chapter",
      edit_chapter: "Change a chapter",
      move_chapter: "Move a chapter",
      delete_chapter: "Delete a chapter",
      update_line: "Change a line",
      delete_line: "Delete a paragraph",
      split_line: "Split a paragraph",
      add_lines: "Add lines",
      mix_track: "Change a lane's mix",
      remove_track: "Remove a lane",
      add_device: "Add an effect",
      set_device: "Change an effect",
      remove_device: "Remove an effect",
      generate: "Make a sound",
      speak: "Speak lines",
      speak_story: "Voice a story",
      create_audiobook: "Create an audiobook",
      import_manuscript: "Import a manuscript",
      get_audiobook: "Read the book",
      list_voices: "List your voices",
      design_voice: "Design a voice",
      list_audiobooks: "List your audiobooks",
      delete_sound: "Delete a sound",
    },
    /** Names of a step's arguments, as {name} above. */
    args: {
      character: "character",
      voice: "voice",
      model: "model",
      create: "create",
      term: "term",
      replacement: "replacement",
      kind: "kind",
      case_sensitive: "case sensitive",
      whole_word: "whole word",
      chapter: "chapter",
      chapters: "chapters",
      paragraph: "paragraph",
      paragraphs: "paragraphs",
      overwrite: "overwrite",
      format: "format",
      layout: "layout",
      mastering: "mastering",
      prompt: "prompt",
      sound: "sound",
      loop: "loop",
      text: "text",
      locked: "locked",
      is_heading: "is heading",
      before: "before",
      find: "find",
      replace: "replace",
      title: "title",
      author: "author",
      narrator: "narrator",
      language: "language",
      position: "position",
      included: "included",
    },
  },
});
