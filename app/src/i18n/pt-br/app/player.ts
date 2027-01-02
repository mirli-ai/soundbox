import type { playerText } from "../../en/app/player";
import type { TranslationOf } from "../../messages";

const player: TranslationOf<typeof playerText> = {
  play: "Tocar {name}",
  pause: "Pausar {name}",
  spaceToPlay: "{name}: pressione espaço para tocar",
  spaceToPause: "{name}: pressione espaço para pausar",
  unavailable: "Áudio indisponível",
  silentOutput: "Sua saída de áudio não está tocando",
  silentOutputWhy:
    "A reprodução começou, mas a posição não avançou: a saída selecionada aceita o áudio e não produz nada. Em geral é um fone desligado ou desconectado. Escolha outro dispositivo em Configurações.",
  settings: "Configurações",
};

export default player;
