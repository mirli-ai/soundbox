import type { playerText } from "../../en/app/player";
import type { TranslationOf } from "../../messages";

const player: TranslationOf<typeof playerText> = {
  play: "播放 {name}",
  pause: "暂停 {name}",
  spaceToPlay: "{name}，按空格键播放",
  spaceToPause: "{name}，按空格键暂停",
  unavailable: "音频不可用",
  silentOutput: "音频输出没有声音",
  silentOutputWhy:
    "播放已开始，但播放位置一直没有前进，说明所选的输出设备接收了音频却没有发声，通常是耳机已关闭或已断开。请在设置中选择其他设备。",
  settings: "设置",
};

export default player;
