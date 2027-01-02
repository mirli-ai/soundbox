/**
 * Strings for the track lists and players shared by /sfx and /music
 * (components/site/site-tracks.tsx, components/sfx/sample-list.tsx).
 * Sample titles, prompts and model names stay as they are.
 */
export default {
  player: {
    /** The timeline slider. */
    position: "Position",
    /** The slider's spoken value: `1:05 of 3:20`. */
    positionValue: "{time} of {duration}",
    play: "Play {title}",
    pause: "Pause {title}",
    nowPlaying: "Now playing",
    closePlayer: "Close player",
    previous: "Previous",
    next: "Next",
  },
  rail: {
    label: "On this page",
  },
  shelf: {
    back: "Scroll back",
    forward: "Scroll forward",
    backNamed: "Scroll {title} back",
    forwardNamed: "Scroll {title} forward",
  },
  /** The search and filters on /voices/languages. */
  voices: {
    search: "Search voices",
    filters: "Filters",
    count: "{shown} of {total} voices",
    none: "No matching voices",
    clear: "Clear filters",
  },
  samples: {
    /** Shown in place of a model name on a sample that is not a model render yet. */
    placeholder: "Placeholder",
    /** The same, in the lower-case log line under a sample's title. */
    placeholderLog: "placeholder",
    placeholderNote: "Not a model render.",
    otherModel: "Hear {title} on another model",
    copyPrompt: "Copy prompt",
    download: "Download {title}",
    filter: "Filter {count} samples",
    filterLabel: "Filter samples",
    byModel: "By model",
    allModels: "All models",
    comparedOne:
      "One prompt here is rendered on more than one model. Switch under the prompt to hear the same words on another model.",
    comparedMany:
      "{count} prompts here are rendered on more than one model. Switch under the prompt to hear the same words on another model.",
    showMore: "Show {count} more",
    none: "No sample in this collection matches that. Every prompt on the page is a starting point — change a word and generate the one you actually need.",
  },
};
