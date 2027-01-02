import { area } from "../../messages";

/** The waveform player on a sound's row and page. {name} is the sound. */
export const playerText = area("player", {
  play: "Play {name}",
  pause: "Pause {name}",
  spaceToPlay: "{name} — press space to play",
  spaceToPause: "{name} — press space to pause",
  unavailable: "Audio unavailable",
  silentOutput: "Your audio output isn't playing",
  silentOutputWhy:
    "Playback started but the position never advanced, so the selected output is accepting audio and producing nothing — usually a headset that is off or disconnected. Pick a different device in Settings.",
  settings: "Settings",
});
