import type { playerText } from "../../en/app/player";
import type { TranslationOf } from "../../messages";

const player: TranslationOf<typeof playerText> = {
  play: "{name} abspielen",
  pause: "{name} pausieren",
  spaceToPlay: "{name}: Leertaste zum Abspielen",
  spaceToPause: "{name}: Leertaste zum Pausieren",
  unavailable: "Audio nicht verfügbar",
  silentOutput: "Deine Audioausgabe gibt nichts wieder",
  silentOutputWhy:
    "Die Wiedergabe wurde gestartet, aber die Position hat sich nie bewegt. Die gewählte Ausgabe nimmt also Audio an und gibt nichts aus, meist ein Headset, das ausgeschaltet oder getrennt ist. Wähl in den Einstellungen ein anderes Gerät.",
  settings: "Einstellungen",
};

export default player;
