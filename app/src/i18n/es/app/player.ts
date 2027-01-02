import type { playerText } from "../../en/app/player";
import type { TranslationOf } from "../../messages";

const player: TranslationOf<typeof playerText> = {
  play: "Reproducir {name}",
  pause: "Pausar {name}",
  spaceToPlay: "{name}: pulsa espacio para reproducir",
  spaceToPause: "{name}: pulsa espacio para pausar",
  unavailable: "Audio no disponible",
  silentOutput: "Tu salida de audio no suena",
  silentOutputWhy:
    "La reproducción empezó pero la posición no avanzó, así que la salida elegida acepta audio y no produce nada: suelen ser unos auriculares apagados o desconectados. Elige otro dispositivo en Ajustes.",
  settings: "Ajustes",
};

export default player;
