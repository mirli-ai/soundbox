/**
 * Which markdown files are pages, and in what order.
 *
 * Listed rather than globbed: the order *is* the reading order, and a
 * directory listing would put "API" first because of the alphabet. A new doc
 * is a line here, which is also where you decide whether it belongs in the
 * "Start here" half or the reference half.
 */

import * as getStarted from "../../../docs/GET-STARTED.md?doc";
import * as models from "../../../docs/MODELS.md?doc";
import * as troubleshooting from "../../../docs/TROUBLESHOOTING.md?doc";
import * as privacy from "../../../docs/PRIVACY.md?doc";
import * as appLanguage from "../../../docs/APP-LANGUAGE.md?doc";
import * as requirements from "../../../docs/REQUIREMENTS.md?doc";
import * as modelsByTask from "../../../docs/MODELS-BY-TASK.md?doc";
import * as modelsLicences from "../../../docs/MODELS-LICENCES.md?doc";
import * as generating from "../../../docs/GENERATING.md?doc";
import * as generatingSfx from "../../../docs/GENERATING-SFX.md?doc";
import * as generatingMusic from "../../../docs/GENERATING-MUSIC.md?doc";
import * as generatingSpeech from "../../../docs/GENERATING-SPEECH.md?doc";
import * as generatingExtend from "../../../docs/GENERATING-EXTEND.md?doc";
import * as generatingPrompts from "../../../docs/GENERATING-PROMPTS.md?doc";
import * as voiceLab from "../../../docs/VOICE-LAB.md?doc";
import * as voiceLabDescribe from "../../../docs/VOICE-LAB-DESCRIBE.md?doc";
import * as voiceLabClone from "../../../docs/VOICE-LAB-CLONE.md?doc";
import * as voiceLabSample from "../../../docs/VOICE-LAB-SAMPLE.md?doc";
import * as voiceLabConsent from "../../../docs/VOICE-LAB-CONSENT.md?doc";
import * as voiceLabDelivery from "../../../docs/VOICE-LAB-DELIVERY.md?doc";
import * as performanceTags from "../../../docs/PERFORMANCE-TAGS.md?doc";
import * as pronunciation from "../../../docs/PRONUNCIATION.md?doc";
import * as studio from "../../../docs/STUDIO.md?doc";
import * as studioPanels from "../../../docs/STUDIO-PANELS.md?doc";
import * as studioVideo from "../../../docs/STUDIO-VIDEO.md?doc";
import * as studioTimeline from "../../../docs/STUDIO-TIMELINE.md?doc";
import * as studioClipMenu from "../../../docs/STUDIO-CLIP-MENU.md?doc";
import * as studioAdding from "../../../docs/STUDIO-ADDING.md?doc";
import * as studioMixing from "../../../docs/STUDIO-MIXING.md?doc";
import * as studioDevices from "../../../docs/STUDIO-DEVICES.md?doc";
import * as studioMidi from "../../../docs/STUDIO-MIDI.md?doc";
import * as studioPianoRoll from "../../../docs/STUDIO-PIANO-ROLL.md?doc";
import * as studioInstruments from "../../../docs/STUDIO-INSTRUMENTS.md?doc";
import * as studioChat from "../../../docs/STUDIO-CHAT.md?doc";
import * as studioExport from "../../../docs/STUDIO-EXPORT.md?doc";
import * as studioShortcuts from "../../../docs/STUDIO-SHORTCUTS.md?doc";
import * as studioScript from "../../../docs/STUDIO-SCRIPT.md?doc";
import * as studioStems from "../../../docs/STUDIO-STEMS.md?doc";
import * as studioEffects from "../../../docs/STUDIO-EFFECTS.md?doc";
import * as audiobooks from "../../../docs/AUDIOBOOKS.md?doc"; // [audiobooks:soundscape]
import * as library from "../../../docs/LIBRARY.md?doc";
import * as libraryEditing from "../../../docs/LIBRARY-EDITING.md?doc";
import * as libraryCleanUp from "../../../docs/LIBRARY-CLEAN-UP.md?doc";
import * as libraryMaster from "../../../docs/LIBRARY-MASTER.md?doc";
import * as exportPresets from "../../../docs/EXPORT-PRESETS.md?doc";
import * as batch from "../../../docs/BATCH.md?doc";
import * as variationSets from "../../../docs/VARIATION-SETS.md?doc";
import * as artwork from "../../../docs/ARTWORK.md?doc";
import * as api from "../../../docs/API.md?doc";
import * as apiQuickstart from "../../../docs/API-QUICKSTART.md?doc";
import * as apiErrors from "../../../docs/API-ERRORS.md?doc";
import * as apiGenerate from "../../../docs/API-GENERATE.md?doc";
import * as apiJobs from "../../../docs/API-JOBS.md?doc";
import * as apiSpeech from "../../../docs/API-SPEECH.md?doc";
import * as apiVoices from "../../../docs/API-VOICES.md?doc";
import * as apiSounds from "../../../docs/API-SOUNDS.md?doc";
import * as apiSessions from "../../../docs/API-SESSIONS.md?doc";
import * as apiTrash from "../../../docs/API-TRASH.md?doc";
import * as apiStoryVideo from "../../../docs/API-STORY-VIDEO.md?doc";
import * as apiStories from "../../../docs/API-STORIES.md?doc";
import * as apiSegments from "../../../docs/API-SEGMENTS.md?doc";
import * as apiTracks from "../../../docs/API-TRACKS.md?doc";
import * as apiAudiobooks from "../../../docs/API-AUDIOBOOKS.md?doc";
import * as apiModels from "../../../docs/API-MODELS.md?doc";
import * as apiAudiocpp from "../../../docs/API-AUDIOCPP.md?doc";
import * as apiArtwork from "../../../docs/API-ARTWORK.md?doc";
import * as apiInstruments from "../../../docs/API-INSTRUMENTS.md?doc";
import * as apiServer from "../../../docs/API-SERVER.md?doc";
import * as apiSettings from "../../../docs/API-SETTINGS.md?doc";
import * as apiAgents from "../../../docs/API-AGENTS.md?doc";
import * as apiAssistant from "../../../docs/API-ASSISTANT.md?doc";
import * as apiConversations from "../../../docs/API-CONVERSATIONS.md?doc";
import * as apiOpenai from "../../../docs/API-OPENAI.md?doc";
import * as apiElevenlabs from "../../../docs/API-ELEVENLABS.md?doc";
import * as mcp from "../../../docs/MCP.md?doc";
import * as install from "../../../docs/INSTALL.md?doc";
import * as installModels from "../../../docs/INSTALL-MODELS.md?doc";
import * as installCli from "../../../docs/INSTALL-CLI.md?doc";
import * as installEngines from "../../../docs/INSTALL-ENGINES.md?doc";
import * as installConfig from "../../../docs/INSTALL-CONFIG.md?doc";
import * as installEnv from "../../../docs/INSTALL-ENV.md?doc";
import * as installDocker from "../../../docs/INSTALL-DOCKER.md?doc";
import * as installDockerImage from "../../../docs/INSTALL-DOCKER-IMAGE.md?doc";
import * as installRemote from "../../../docs/INSTALL-REMOTE.md?doc";
import * as installAccess from "../../../docs/INSTALL-ACCESS.md?doc";
import * as homeAssistant from "../../../docs/HOME-ASSISTANT.md?doc";
import * as installTroubleshooting from "../../../docs/INSTALL-TROUBLESHOOTING.md?doc";
import * as desktop from "../../../docs/DESKTOP.md?doc";
import * as desktopBuild from "../../../docs/DESKTOP-BUILD.md?doc";
import * as desktopShell from "../../../docs/DESKTOP-SHELL.md?doc";
import * as audiocpp from "../../../docs/AUDIOCPP.md?doc";
import * as audiocppBinary from "../../../docs/AUDIOCPP-BINARY.md?doc";
import * as audiocppModels from "../../../docs/AUDIOCPP-MODELS.md?doc";
import * as audiocppCatalog from "../../../docs/AUDIOCPP-CATALOG.md?doc";
import * as endpoints from "../../../docs/ENDPOINTS.md?doc";
import * as endpointsReference from "../../../docs/ENDPOINTS-REFERENCE.md?doc";
import * as architecture from "../../../docs/ARCHITECTURE.md?doc";
import * as architectureReference from "../../../docs/ARCHITECTURE-REFERENCE.md?doc";
import * as mcpConnect from "../../../docs/MCP-CONNECT.md?doc";
import * as mcpSounds from "../../../docs/MCP-SOUNDS.md?doc";
import * as mcpStories from "../../../docs/MCP-STORIES.md?doc";
import * as mcpStudio from "../../../docs/MCP-STUDIO.md?doc";
import * as mcpAudiobooks from "../../../docs/MCP-AUDIOBOOKS.md?doc";
import * as mcpSkills from "../../../docs/MCP-SKILLS.md?doc";
import * as connectAgent from "../../../docs/CONNECT-AGENT.md?doc";
import * as agents from "../../../docs/AGENTS.md?doc";
import * as agentsSoundPass from "../../../docs/AGENTS-SOUND-PASS.md?doc";
import * as agentsVoiceScene from "../../../docs/AGENTS-VOICE-SCENE.md?doc";
import * as agentsStoryCalls from "../../../docs/AGENTS-STORY-CALLS.md?doc";
import * as agentsTroubleshooting from "../../../docs/AGENTS-TROUBLESHOOTING.md?doc";
import * as agentsStudioActions from "../../../docs/AGENTS-STUDIO-ACTIONS.md?doc";
import * as agentsAbout from "../../../docs/AGENTS-ABOUT.md?doc";
import * as installAgent from "../../../docs/INSTALL-AGENT.md?doc";
import type { DocHeading } from "../../plugins/markdown";
import { MCP_TOOLS } from "@/content/mcp/tools";

export interface DocPage {
  slug: string;
  /** Sidebar label. Usually shorter than the document's own `# Title`. */
  label: string;
  section: string;
  /** The page this one sits under in the sidebar, by slug. */
  parent?: string;
  /** The Diátaxis type: decides how the page is written. */
  kind?: "tutorial" | "how-to" | "reference" | "explanation";
  title: string;
  html: string;
  headings: DocHeading[];
  /** One line under the title, and the page's meta description unless `description` is set. */
  blurb: string;
  /** `<title>` when the document's own `# Title` is not what anyone searches for. */
  metaTitle?: string;
  /** Meta description, when the on-page blurb is too short to be one. */
  description?: string;
}

export const DOC_PAGES: DocPage[] = [
  {
    slug: "get-started",
    label: "Make your first sound",
    section: "Get started",
    kind: "tutorial",
    blurb: "Install the desktop app, download one model and turn a sentence into a sound effect.",
    metaTitle: "Get started with Mirli: install the app and make your first sound",
    description:
      "Install the Mirli desktop app on Windows, macOS or Linux, download a 1.6 GB sound-effects model and generate your first sound in about ten minutes.",
    ...getStarted,
  },
  {
    slug: "requirements",
    label: "System requirements",
    section: "Get started",
    kind: "reference",
    blurb: "Will it run on my computer? Systems, graphics cards, and the memory and download size of each model.",
    ...requirements,
  },
  {
    slug: "app-language",
    label: "App language",
    section: "Get started",
    kind: "how-to",
    blurb: "Use Mirli in English or Simplified Chinese.",
    ...appLanguage,
  },
  {
    slug: "models",
    label: "Install a model",
    section: "Models",
    kind: "how-to",
    blurb: "Download a model from the Models page, finish an interrupted download, and remove one you no longer need.",
    ...models,
  },
  {
    slug: "models-by-task",
    label: "Models by task",
    section: "Models",
    parent: "models",
    kind: "reference",
    blurb: "Every model grouped by what it makes, with its memory, licence label and test status.",
    ...modelsByTask,
  },
  {
    slug: "models-licences",
    label: "About model licences",
    section: "Models",
    parent: "models",
    kind: "explanation",
    blurb: "Can I sell what I make? What each licence label means, and why the models differ.",
    ...modelsLicences,
  },
  {
    slug: "troubleshooting",
    label: "Troubleshoot Mirli",
    section: "Help",
    kind: "how-to",
    blurb: "Quick fixes by symptom, the app's error messages, where the logs are, and what to put in a bug report.",
    ...troubleshooting,
  },
  {
    slug: "privacy",
    label: "Privacy",
    section: "Help",
    kind: "reference",
    blurb: "Every request the app makes on its own, what it sends, and how to turn each one off.",
    ...privacy,
  },
  {
    slug: "generating",
    label: "Make a sound",
    section: "Making sound",
    kind: "how-to",
    blurb: "Sound effects, music and speech all start in the Create panel. Make one, and find the guide for each kind.",
    ...generating,
  },
  {
    slug: "generating-sfx",
    label: "Sound effects",
    section: "Making sound",
    parent: "generating",
    kind: "how-to",
    blurb: "Write a prompt that works, make several takes, refine one with a locked seed, and keep the best.",
    ...generatingSfx,
  },
  {
    slug: "generating-music",
    label: "Music and lyrics",
    section: "Making sound",
    parent: "generating",
    kind: "how-to",
    blurb: "Describe a style, add lyrics, adjust the settings and make a track.",
    ...generatingMusic,
  },
  {
    slug: "generating-extend",
    label: "Extend and cover",
    section: "Making sound",
    parent: "generating",
    kind: "how-to",
    blurb: "Make a track longer, or render it again in another style, without touching the original.",
    ...generatingExtend,
  },
  {
    slug: "generating-speech",
    label: "Speech and narration",
    section: "Making sound",
    parent: "generating",
    kind: "how-to",
    blurb: "Pick a voice and read a line aloud, or paste a longer text into a studio script.",
    ...generatingSpeech,
  },
  {
    slug: "performance-tags",
    label: "Add pauses and sounds to a line",
    section: "Making sound",
    parent: "generating",
    kind: "how-to",
    blurb: "Put a pause, a laugh or a sigh inside a line, and see which ones each speech model can do.",
    ...performanceTags,
  },
  {
    slug: "pronunciation",
    label: "Numbers and pronunciation",
    section: "Making sound",
    parent: "generating",
    kind: "how-to",
    blurb: "Teach Mirli how to say a name, and choose how numbers, dates and units are read.",
    ...pronunciation,
  },
  {
    slug: "generating-prompts",
    label: "Write prompts that work",
    section: "Making sound",
    parent: "generating",
    kind: "how-to",
    blurb: "What to write for sound effects, music styles and speech, and how the prompt assistant can rewrite it.",
    ...generatingPrompts,
  },
  {
    // GENERATING.md and API.md both link here; without a page those links
    // were dead on the site.
    slug: "artwork",
    label: "Cover art and avatars",
    section: "Making sound",
    kind: "how-to",
    blurb: "Turn on artwork, then draw a cover for a track or an avatar for a voice.",
    ...artwork,
  },
  {
    slug: "voice-lab",
    label: "Use the Voice Lab",
    section: "Voice Lab",
    kind: "how-to",
    blurb: "Try and compare your voices, save a built-in one, move a voice between computers, or convert one.",
    ...voiceLab,
  },
  {
    slug: "voice-lab-describe",
    label: "Describe a voice",
    section: "Voice Lab",
    parent: "voice-lab",
    kind: "how-to",
    blurb: "Make a voice from a few words: write what it sounds like, hear three takes and keep one.",
    ...voiceLabDescribe,
  },
  {
    slug: "voice-lab-clone",
    label: "Clone a voice",
    section: "Voice Lab",
    parent: "voice-lab",
    kind: "how-to",
    blurb: "Make a voice from one to five clips of a person speaking, and choose the model to clone with.",
    ...voiceLabClone,
  },
  {
    slug: "voice-lab-sample",
    label: "Record a good sample",
    section: "Voice Lab",
    parent: "voice-lab",
    kind: "how-to",
    blurb: "Record clean, consistent clips at the right level, so the clone sounds like the person and not the room.",
    ...voiceLabSample,
  },
  {
    slug: "voice-lab-consent",
    label: "Consent and permitted use",
    section: "Voice Lab",
    parent: "voice-lab",
    kind: "explanation",
    blurb: "Whose voice you may clone, and what each model's licence lets you do with the result.",
    ...voiceLabConsent,
  },
  {
    slug: "voice-lab-delivery",
    label: "Delivery controls",
    section: "Voice Lab",
    parent: "voice-lab",
    kind: "how-to",
    blurb: "Make a line more expressive, faster or angrier with the settings a model offers, in a studio script.",
    ...voiceLabDelivery,
  },
  {
    slug: "studio",
    label: "About the studio",
    section: "The studio",
    kind: "explanation",
    blurb: "What the studio is, its two builders, and what each panel is for.",
    ...studio,
  },
  {
    slug: "studio-script",
    label: "Turn a script into a scene",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Write or paste a script, cast each line to a voice, and read it onto the timeline.",
    ...studioScript,
  },
  {
    slug: "studio-stems",
    label: "Split a song into stems",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Separate a song into vocals, drums, bass and the rest, each on its own lane.",
    ...studioStems,
  },
  {
    slug: "studio-adding",
    label: "Add sound to the timeline",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Generate, drag in, import or record audio into a story, or add a spoken line.",
    ...studioAdding,
  },
  {
    slug: "studio-timeline",
    label: "Arrange clips on the timeline",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Select, move, trim, split, fade, loop and zoom clips on the timeline.",
    ...studioTimeline,
  },
  {
    slug: "studio-video",
    label: "Score a video",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Put a video behind a story, mark moments in it, and export it with its new sound.",
    ...studioVideo,
  },
  {
    slug: "studio-clip-menu",
    label: "Regenerate, extend or repaint a clip",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Read a line again, extend or cover music, or repaint one stretch of a clip.",
    ...studioClipMenu,
  },
  {
    slug: "studio-mixing",
    label: "Mix the tracks",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Rename tracks, set their volume, mute or solo them, and add or remove them.",
    ...studioMixing,
  },
  {
    slug: "studio-devices",
    label: "Add effects with the device rack",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Put a compressor, EQ, reverb or other effect on a track with the device rack.",
    ...studioDevices,
  },
  {
    slug: "studio-effects",
    label: "Studio effects",
    section: "The studio",
    parent: "studio",
    kind: "reference",
    blurb: "The eight device rack effects, with every control's range and default.",
    ...studioEffects,
  },
  {
    slug: "studio-midi",
    label: "Record a MIDI take",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Play or import notes in the MIDI panel, tidy the timing, and map a controller.",
    ...studioMidi,
  },
  {
    slug: "studio-piano-roll",
    label: "Edit notes in the piano roll",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Draw, move and delete notes in the piano roll, and re-render a placed take.",
    ...studioPianoRoll,
  },
  {
    slug: "studio-instruments",
    label: "Turn notes into an instrument",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Have a music model play your MIDI take as an instrument, or use sampled instruments.",
    ...studioInstruments,
  },
  {
    slug: "studio-chat",
    label: "Edit the story with the Chat panel",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Change the story by typing what you want in the Chat panel.",
    ...studioChat,
  },
  {
    slug: "studio-export",
    label: "Export the mix",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Mix the story down to one sound in your library, or delete the story.",
    ...studioExport,
  },
  {
    slug: "studio-panels",
    label: "Arrange the studio's panels",
    section: "The studio",
    parent: "studio",
    kind: "how-to",
    blurb: "Open, resize and pop out the studio's panels, or place them freely on a canvas.",
    ...studioPanels,
  },
  {
    slug: "studio-shortcuts",
    label: "Keyboard shortcuts",
    section: "The studio",
    parent: "studio",
    kind: "reference",
    blurb: "Every key and gesture the studio responds to, in one table.",
    ...studioShortcuts,
  },
  {
    // [audiobooks:soundscape]
    slug: "audiobooks",
    label: "Audiobooks",
    section: "Audiobooks",
    kind: "how-to",
    blurb:
      "From manuscript to finished audiobook: import, cast, pronounce, render, beds, master, export and listen.",
    ...audiobooks,
  },
  {
    slug: "library",
    label: "Library",
    section: "Your library",
    kind: "how-to",
    blurb: "Find, play, rename and delete what you made, file it into projects, and find the files on disk.",
    ...library,
  },
  {
    slug: "library-editing",
    label: "Editing and stems",
    section: "Your library",
    parent: "library",
    kind: "how-to",
    blurb: "Trim, reverse, change volume, EQ, pitch or speed, and split a track into stems, without losing the original.",
    ...libraryEditing,
  },
  {
    slug: "library-clean-up",
    label: "Clean up and repair",
    section: "Your library",
    parent: "library",
    kind: "how-to",
    blurb: "Take noise, hum and echo out of a recording of speech, or mend a sound that clips or clicks.",
    ...libraryCleanUp,
  },
  {
    slug: "library-master",
    label: "Master a song",
    section: "Your library",
    parent: "library",
    kind: "how-to",
    blurb: "Pick a character and a loudness, then compare the master with the original at the same level.",
    ...libraryMaster,
  },
  {
    slug: "export-presets",
    label: "Export presets",
    section: "Your library",
    parent: "library",
    kind: "how-to",
    blurb: "Export sounds as WAV, OGG, Opus or MP3 files ready for Godot, Unity, Unreal, the web or mobile.",
    ...exportPresets,
  },
  {
    slug: "batch",
    label: "Change many sounds at once",
    section: "Your library",
    parent: "library",
    kind: "how-to",
    blurb: "Repair, trim, level, convert or split up to 500 sounds, or a folder of files, in one job.",
    ...batch,
  },
  {
    slug: "variation-sets",
    label: "Vary a sound for a game",
    section: "Your library",
    parent: "library",
    kind: "how-to",
    blurb: "Make quick variants of a sound, group takes into a set, and export it for random playback in Godot, Unity or Unreal.",
    ...variationSets,
  },
  {
    slug: "install",
    label: "Run from source",
    section: "Run it yourself",
    kind: "how-to",
    blurb: "Clone, build and start Mirli from source, with the audio.cpp runtime and one model.",
    metaTitle: "Run Mirli from source on Windows, macOS or Linux",
    description:
      "Build Mirli from a clone with Node 22, install the audio.cpp runtime, download a model and start the server, then check which GPU backend it uses.",
    ...install,
  },
  {
    slug: "install-models",
    label: "Download models",
    section: "Run it yourself",
    parent: "install",
    kind: "how-to",
    blurb: "Download, try and remove models with the soundbox command, including gated ones.",
    ...installModels,
  },
  {
    slug: "install-cli",
    label: "Command-line reference",
    section: "Run it yourself",
    parent: "install",
    kind: "reference",
    blurb: "Every soundbox command and flag, the npm scripts, and how downloads resume.",
    ...installCli,
  },
  {
    slug: "install-engines",
    label: "Engines and GPU backends",
    section: "Run it yourself",
    parent: "install",
    kind: "reference",
    blurb: "The three native engines Mirli fetches, how they are verified and found, and backend detection.",
    ...installEngines,
  },
  {
    slug: "install-config",
    label: "Configuration",
    section: "Run it yourself",
    parent: "install",
    kind: "reference",
    blurb: "The data folder, and loudness and MP3 export.",
    ...installConfig,
  },
  {
    slug: "install-env",
    label: "Environment variables",
    section: "Run it yourself",
    parent: "install",
    kind: "reference",
    blurb: "Every environment variable the server, the CLI, the dev servers and the desktop shell read.",
    ...installEnv,
  },
  {
    slug: "install-docker",
    label: "Run in Docker",
    section: "Run it yourself",
    parent: "install",
    kind: "how-to",
    blurb: "Run the server and web UI in a container, with or without an NVIDIA GPU.",
    ...installDocker,
  },
  {
    slug: "install-docker-image",
    label: "Docker image reference",
    section: "Run it yourself",
    parent: "install",
    kind: "reference",
    blurb: "Image tags, Compose files, volumes, build arguments and what the image sets.",
    ...installDockerImage,
  },
  {
    slug: "install-remote",
    label: "Remote access",
    section: "Run it yourself",
    parent: "install",
    kind: "how-to",
    blurb: "Open Mirli to other machines with an access token, behind a proxy, or for other people.",
    ...installRemote,
  },
  {
    slug: "install-access",
    label: "Access control",
    section: "Run it yourself",
    parent: "install",
    kind: "reference",
    blurb: "The access token, host checks, sandboxed mode and capability switches.",
    ...installAccess,
  },
  {
    slug: "home-assistant",
    label: "Home Assistant",
    section: "Run it yourself",
    parent: "install",
    kind: "how-to",
    blurb: "Use your voices and local speech recognition in Home Assistant, over the Wyoming protocol.",
    ...homeAssistant,
  },
  {
    slug: "install-troubleshooting",
    label: "Troubleshooting",
    section: "Run it yourself",
    parent: "install",
    kind: "how-to",
    blurb: "Find the server log, and fix the problems people run into most when running from source.",
    ...installTroubleshooting,
  },
  {
    slug: "desktop",
    label: "Desktop app",
    section: "Run it yourself",
    kind: "reference",
    blurb: "The installers, first launch on unsigned builds, checking a download, and updates.",
    ...desktop,
  },
  {
    slug: "desktop-build",
    label: "Build the desktop app",
    section: "Run it yourself",
    parent: "desktop",
    kind: "how-to",
    blurb: "Run the Tauri shell from a checkout, build an installer, and set up code signing.",
    ...desktopBuild,
  },
  {
    slug: "desktop-shell",
    label: "About the desktop shell",
    section: "Run it yourself",
    parent: "desktop",
    kind: "explanation",
    blurb: "Why the desktop app is a thin shell around the server, and what the shell is responsible for.",
    ...desktopShell,
  },
  {
    slug: "audiocpp",
    label: "About audio.cpp",
    section: "Run it yourself",
    kind: "explanation",
    blurb: "The inference engine behind every local model: why one native runtime, and how Mirli drives it.",
    ...audiocpp,
  },
  {
    slug: "audiocpp-binary",
    label: "Use your own build",
    section: "Run it yourself",
    parent: "audiocpp",
    kind: "how-to",
    blurb: "Point Mirli at an audio.cpp binary you built or downloaded, and force a backend.",
    ...audiocppBinary,
  },
  {
    slug: "audiocpp-models",
    label: "Add your own model",
    section: "Run it yourself",
    parent: "audiocpp",
    kind: "how-to",
    blurb: "Add a model in custom.json, replace a shipped one, or turn on a hidden extra.",
    ...audiocppModels,
  },
  {
    slug: "audiocpp-catalog",
    label: "Model catalogue reference",
    section: "Run it yourself",
    parent: "audiocpp",
    kind: "reference",
    blurb: "Catalogue tiers, weights and request fields, component filenames and capabilities.",
    ...audiocppCatalog,
  },
  {
    slug: "endpoints",
    label: "Custom endpoints",
    section: "Run it yourself",
    kind: "how-to",
    blurb: "Send generation to a server you already run, a hosted provider, or another Mirli.",
    ...endpoints,
  },
  {
    slug: "endpoints-reference",
    label: "Endpoint reference",
    section: "Run it yourself",
    parent: "endpoints",
    kind: "reference",
    blurb: "Presets, body templates and variables, how responses are read, and the HTTP routes.",
    ...endpointsReference,
  },
  {
    slug: "architecture",
    label: "Architecture",
    section: "Run it yourself",
    kind: "explanation",
    blurb: "Why Mirli is one process on one port, why slow work runs as jobs, and the rules to keep.",
    ...architecture,
  },
  {
    slug: "architecture-reference",
    label: "Internals reference",
    section: "Run it yourself",
    parent: "architecture",
    kind: "reference",
    blurb: "Server paths, repository layout, database tables, job kinds and app routes.",
    ...architectureReference,
  },
  {
    slug: "api",
    label: "Overview",
    section: "HTTP API",
    kind: "reference",
    blurb: "Base URL, request rules, access tokens and conventions, with an index of every endpoint group.",
    ...api,
  },
  {
    slug: "api-quickstart",
    label: "Quickstart",
    section: "HTTP API",
    parent: "api",
    kind: "how-to",
    blurb: "Send one request and save the sound it returns, with curl, Python or JavaScript.",
    ...apiQuickstart,
  },
  {
    slug: "api-errors",
    label: "Errors",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Status codes, error bodies, the failure object, and the errors every endpoint can return.",
    ...apiErrors,
  },
  {
    slug: "api-generate",
    label: "Generation",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Render and wait, generate, split into stems and repaint.",
    ...apiGenerate,
  },
  {
    slug: "api-jobs",
    label: "Jobs",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "The job object, and listing, following and cancelling jobs.",
    ...apiJobs,
  },
  {
    slug: "api-speech",
    label: "Speech",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Speech from a script, streaming speech, voice conversion and transcription.",
    ...apiSpeech,
  },
  {
    slug: "api-voices",
    label: "Voices",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Saved voices, their reference clips and transcripts, export and import.",
    ...apiVoices,
  },
  {
    slug: "api-sounds",
    label: "Sounds",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "The sound object, library search, uploads, edits and audio files.",
    ...apiSounds,
  },
  {
    slug: "api-sessions",
    label: "Sessions and projects",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "The two ways sounds are grouped: sessions and projects.",
    ...apiSessions,
  },
  {
    slug: "api-trash",
    label: "Trash",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Deleted sounds, sessions and audiobooks: list, restore, delete for good and empty.",
    ...apiTrash,
  },
  {
    slug: "api-stories",
    label: "Stories",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Scripts and studio timelines: create, read, update, export and live events.",
    ...apiStories,
  },
  {
    slug: "api-story-video",
    label: "Story video",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "A story's video, its markers, and the video export.",
    ...apiStoryVideo,
  },
  {
    slug: "api-segments",
    label: "Story segments",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Lines, pauses, placed clips and MIDI takes on a story's timeline.",
    ...apiSegments,
  },
  {
    slug: "api-tracks",
    label: "Story tracks",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "A story's lanes: name, mute, solo, gain and the device chain.",
    ...apiTracks,
  },
  {
    slug: "api-audiobooks",
    label: "Audiobooks",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Books, chapters and paragraphs, import, cast, rendering, beds, export and listening.",
    ...apiAudiobooks,
  },
  {
    slug: "api-models",
    label: "Models",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "The model object, downloads, self-tests, loading and deleting weights.",
    ...apiModels,
  },
  {
    slug: "api-audiocpp",
    label: "audio.cpp runtime",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "The audio.cpp model catalogue, the resolved runtime and installing the engine.",
    ...apiAudiocpp,
  },
  {
    slug: "api-artwork",
    label: "Artwork",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Cover art, voice avatars, the image engine and image models.",
    ...apiArtwork,
  },
  {
    slug: "api-instruments",
    label: "Instruments",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "The sampled instruments the studio's MIDI render plays.",
    ...apiInstruments,
  },
  {
    slug: "api-server",
    label: "Server",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Health, capabilities, signing in with an access token, updates and logs.",
    ...apiServer,
  },
  {
    slug: "api-settings",
    label: "Settings and profiles",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "The settings object, folder browsing, and profiles as separate libraries.",
    ...apiSettings,
  },
  {
    slug: "api-agents",
    label: "MCP activity",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Connection status, recorded tool calls and installing the bundled skills.",
    ...apiAgents,
  },
  {
    slug: "api-assistant",
    label: "Prompt assistant",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Prompt rewriting, lyrics, the assistant chat, studio and audiobook commands, and the language model.",
    ...apiAssistant,
  },
  {
    slug: "api-conversations",
    label: "Chat history",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Saved assistant conversations and their entries.",
    ...apiConversations,
  },
  {
    slug: "api-openai",
    label: "OpenAI-compatible",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Speech and transcription in OpenAI's request shapes, with a supported-fields table.",
    ...apiOpenai,
  },
  {
    slug: "api-elevenlabs",
    label: "ElevenLabs-compatible",
    section: "HTTP API",
    parent: "api",
    kind: "reference",
    blurb: "Speech, sound effects, transcription and voices in ElevenLabs' request shapes, with a supported-fields table.",
    ...apiElevenlabs,
  },
  {
    slug: "agents",
    label: "AI agents in Mirli",
    section: "Agents",
    kind: "explanation",
    blurb: "What an AI assistant can do with Mirli, and when to use MCP, the HTTP API or the Chat panel.",
    ...agents,
  },
  {
    slug: "connect-agent",
    label: "Connect an AI agent",
    section: "Agents",
    kind: "how-to",
    blurb: "Let Claude Code, Cursor, Codex or another assistant make sound with Mirli.",
    metaTitle: "Connect Claude Code, Cursor or Codex to Mirli",
    description:
      "Set up Claude Code, Codex, Cursor, VS Code, Claude Desktop and other AI assistants to generate sound effects, music and speech with Mirli on your own computer.",
    ...connectAgent,
  },
  {
    slug: "mcp",
    label: "Tool reference",
    section: "MCP tools",
    kind: "reference",
    blurb: "The tools an agent gets when it connects to Mirli over MCP.",
    metaTitle: "MCP server reference: tools and connecting a client",
    description: `The ${MCP_TOOLS.length} tools an agent gets over MCP, and how to connect Claude Code or any HTTP or stdio MCP client to Mirli running on your own machine.`,
    ...mcp,
  },
  {
    slug: "mcp-connect",
    label: "Transports",
    section: "MCP tools",
    parent: "mcp",
    kind: "reference",
    blurb: "Streamable HTTP, the stdio bridge, access tokens, allowed hosts and progress notifications.",
    ...mcpConnect,
  },
  {
    slug: "mcp-sounds",
    label: "Sound tools",
    section: "MCP tools",
    parent: "mcp",
    kind: "reference",
    blurb: "generate, separate, enhance_prompt, list_models, the library and trash tools, and search_docs.",
    ...mcpSounds,
  },
  {
    slug: "mcp-stories",
    label: "Voice and story tools",
    section: "MCP tools",
    parent: "mcp",
    kind: "reference",
    blurb: "list_voices, speak, model selection, delivery, and the nine story tools.",
    ...mcpStories,
  },
  {
    slug: "mcp-studio",
    label: "Studio tools",
    section: "MCP tools",
    parent: "mcp",
    kind: "reference",
    blurb: "Lanes, the device rack, and reading and editing the studio the user has open.",
    ...mcpStudio,
  },
  {
    slug: "mcp-audiobooks",
    label: "Audiobook tools",
    section: "MCP tools",
    parent: "mcp",
    kind: "reference",
    blurb: "Import, cast, edit, voice, add beds to, and master and export an audiobook.",
    ...mcpAudiobooks,
  },
  {
    slug: "mcp-skills",
    label: "Skills and call logs",
    section: "MCP tools",
    parent: "mcp",
    kind: "reference",
    blurb: "The bundled agent skills, call attribution, the call log and OpenTelemetry export.",
    ...mcpSkills,
  },
  {
    slug: "agents-sound-pass",
    label: "Sound pass for a game",
    section: "Recipes",
    kind: "how-to",
    blurb: "An agent lists every event a game needs a sound for, makes each one with Mirli, and wires them in.",
    ...agentsSoundPass,
  },
  {
    slug: "agents-voice-scene",
    label: "Voice a scene",
    section: "Recipes",
    kind: "how-to",
    blurb: "Every call for a two-character scene: cast, write, read, check, and hand over in the studio.",
    ...agentsVoiceScene,
  },
  {
    slug: "agents-story-calls",
    label: "Sequence story calls",
    section: "Recipes",
    kind: "how-to",
    blurb: "The order of the story tools, the add_lines stacking trap, reworking lines, mixing and the open studio.",
    ...agentsStoryCalls,
  },
  {
    slug: "agents-studio-actions",
    label: "Studio action vocabulary",
    section: "Recipes",
    kind: "reference",
    blurb: "Every action studio_apply and the Chat panel use, the selectors, and how actions are checked.",
    ...agentsStudioActions,
  },
  {
    slug: "agents-troubleshooting",
    label: "Troubleshoot agent calls",
    section: "Recipes",
    kind: "reference",
    blurb: "Errors an agent meets over MCP, their causes, and what to do about each.",
    ...agentsTroubleshooting,
  },
  {
    slug: "agents-about",
    label: "About Mirli for agents",
    section: "Recipes",
    kind: "explanation",
    blurb: "Why the MCP server queues, returns paths, keeps delivery out of the text and exports dry.",
    ...agentsAbout,
  },
  {
    slug: "install-agent",
    label: "Install Mirli with a coding agent",
    section: "Recipes",
    kind: "how-to",
    blurb: "One prompt to paste into Claude Code, Cursor or Codex, and the steps the agent follows to install Mirli and check it works.",
    ...installAgent,
  },
];

/**
 * The docs are three tabs, one per reader, the way the docs people praise are
 * laid out (Ollama, ComfyUI, ElevenLabs, Stripe; see the research notes in the
 * pull request that introduced this). Guides are for someone using the app:
 * steps, screenshots, the app's own labels, no code. Developers is for someone
 * running it from source or calling the HTTP API. AI agents is for someone
 * connecting an agent over MCP, and for the agent itself. The sidebar shows one
 * tab at a time so no reader wades through another's pages.
 */
export type Audience = "guides" | "developers" | "agents";

export const AUDIENCES: { id: Audience; label: string; sections: string[] }[] = [
  {
    id: "guides",
    label: "Guides",
    sections: [
      "Get started",
      "Making sound",
      "Voice Lab",
      "The studio",
      "Audiobooks",
      "Your library",
      "Models",
      "Help",
      // Names the pages carried before the split, kept until every page has moved.
      "Start here",
      "Using Mirli",
    ],
  },
  {
    id: "developers",
    label: "Developers",
    sections: ["Run it yourself", "HTTP API", "Internals", "Reference"],
  },
  {
    id: "agents",
    label: "AI agents",
    sections: ["Agents", "MCP tools", "Recipes"],
  },
];

export function audienceOf(page: Pick<DocPage, "section" | "slug">): Audience {
  // Until the MCP pages carry their new section, the MCP reference is still
  // filed under "Reference" with the HTTP API; it belongs with the agents.
  if (page.slug === "mcp") return "agents";
  return AUDIENCES.find((a) => a.sections.includes(page.section))?.id ?? "guides";
}

/** The sections in the order they should appear, each with its top-level
 *  pages. A page with a `parent` is listed under that page, not here. */
export const DOC_SECTIONS: { name: string; audience: Audience; pages: DocPage[] }[] = (() => {
  const order = AUDIENCES.flatMap((a) => a.sections);
  const sections: { name: string; audience: Audience; pages: DocPage[] }[] = [];
  for (const page of DOC_PAGES) {
    if (page.parent && DOC_PAGES.some((p) => p.slug === page.parent)) continue;
    const audience = audienceOf(page);
    // The MCP page may still say "Reference" while it sits in the agents tab,
    // so a section is one name within one tab.
    const name = audience === "agents" && page.section === "Reference" ? "MCP tools" : page.section;
    const existing = sections.find((s) => s.name === name && s.audience === audience);
    if (existing) existing.pages.push(page);
    else sections.push({ name, audience, pages: [page] });
  }
  const rank = (name: string) => {
    const i = order.indexOf(name);
    return i === -1 ? order.length : i;
  };
  return sections.sort((a, b) => rank(a.name) - rank(b.name));
})();

/** The pages that sit under `slug`, in registry order. */
export function childrenOf(slug: string): DocPage[] {
  return DOC_PAGES.filter((p) => p.parent === slug);
}

/** The page at the top of `page`'s family: itself, or its parent. */
export function rootOf(page: DocPage): DocPage {
  return (page.parent && DOC_PAGES.find((p) => p.slug === page.parent)) || page;
}

/** Every page of one tab in sidebar order, each parent followed by its
 *  children. Previous and next links walk this, so they never cross into
 *  another reader's tab. */
export function pagesInOrder(audience: Audience): DocPage[] {
  return DOC_SECTIONS.filter((section) => section.audience === audience).flatMap((section) =>
    section.pages.flatMap((page) => [page, ...childrenOf(page.slug)]),
  );
}

export function docBySlug(slug: string): DocPage | null {
  return DOC_PAGES.find((p) => p.slug === slug) ?? null;
}
